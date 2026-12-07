package llmproxy

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"net"
	"net/http"
	"net/http/httputil"
	"net/url"
	"path"
	"strings"
	"time"

	"github.com/google/uuid"

	"github.com/chaitin/MonkeyCode/backend/db"
	"github.com/chaitin/MonkeyCode/backend/db/modelapikey"
	"github.com/chaitin/MonkeyCode/backend/db/taskvirtualmachine"
	"github.com/chaitin/MonkeyCode/backend/pkg/modelusage"
	"github.com/chaitin/MonkeyCode/backend/pkg/netguard"
)

const upstreamFailureMessage = "Failed to connect to the upstream model. Check the model configuration or try again"

var allowPaths = map[string]string{
	"/v1/chat/completions": "/chat/completions",
	"/v1/responses":        "/responses",
	"/v1/messages":         "/messages",
}

type contextKey struct{}

type modelContext struct {
	modelID   uuid.UUID
	userID    uuid.UUID
	vmID      string
	provider  string
	modelName string
	baseURL   string
	apiKey    string
}

type proxyContext struct {
	model        *modelContext
	fallback     *modelContext
	fallbackUsed bool
	body         []byte
	upstreamPath string
	stream       bool
}

type Proxy struct {
	db                  *db.Client
	logger              *slog.Logger
	recorder            usageRecorder
	transport           http.RoundTripper
	proxy               *httputil.ReverseProxy
	blockPrivateNetwork bool
}

type usageRecorder interface {
	Record(ctx context.Context, event modelusage.Event) error
}

type Option func(*Proxy)

func WithUsageRecorder(recorder usageRecorder) Option {
	return func(p *Proxy) {
		p.recorder = recorder
	}
}

func WithPrivateNetworkBlocked(block bool) Option {
	return func(p *Proxy) {
		p.blockPrivateNetwork = block
	}
}

func NewProxy(db *db.Client, logger *slog.Logger, opts ...Option) *Proxy {
	if logger == nil {
		logger = slog.Default()
	}
	p := &Proxy{
		db:     db,
		logger: logger.With("module", "llmproxy"),
	}
	for _, opt := range opts {
		opt(p)
	}
	transport := &http.Transport{
		MaxIdleConns:        100,
		MaxIdleConnsPerHost: 100,
		MaxConnsPerHost:     100,
		IdleConnTimeout:     90 * time.Second,
		Proxy:               http.ProxyFromEnvironment,
		DialContext: (&net.Dialer{
			Timeout:   5 * time.Second,
			KeepAlive: 30 * time.Second,
		}).DialContext,
		TLSHandshakeTimeout:   5 * time.Second,
		ResponseHeaderTimeout: 300 * time.Second,
	}
	p.transport = netguard.New(p.blockPrivateNetwork).HTTPClient(&http.Client{Transport: transport}).Transport
	p.proxy = &httputil.ReverseProxy{
		Transport:      &fallbackTransport{base: p.transport, proxy: p},
		Rewrite:        p.rewrite,
		ModifyResponse: p.modifyResponse,
		ErrorHandler:   p.errorHandler,
		FlushInterval:  100 * time.Millisecond,
	}
	return p
}

func (p *Proxy) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	upstreamPath, ok := allowPaths[r.URL.Path]
	if !ok {
		http.NotFound(w, r)
		return
	}
	token, ok := extractToken(r)
	if !ok {
		http.Error(w, "Unauthorized", http.StatusUnauthorized)
		return
	}
	body, err := io.ReadAll(r.Body)
	if err != nil {
		http.Error(w, "Bad Request", http.StatusBadRequest)
		return
	}
	r.Body = io.NopCloser(bytes.NewReader(body))
	r.ContentLength = int64(len(body))

	reqMeta, err := readRequestMeta(body)
	if err != nil {
		http.Error(w, "Bad Request", http.StatusBadRequest)
		return
	}
	m, err := p.resolveModel(r.Context(), token)
	if err != nil {
		p.logger.WarnContext(r.Context(), "resolve runtime model failed", "error", err)
		http.Error(w, "Unauthorized", http.StatusUnauthorized)
		return
	}
	if reqMeta.Model != "" && reqMeta.Model != m.modelName {
		p.logger.WarnContext(r.Context(), "model mismatch", "request_model", reqMeta.Model, "expected_model", m.modelName)
		http.Error(w, "Forbidden", http.StatusForbidden)
		return
	}

	ctx := context.WithValue(r.Context(), contextKey{}, &proxyContext{
		model:        m,
		fallback:     p.resolveFallback(r.Context(), m),
		body:         body,
		upstreamPath: upstreamPath,
		stream:       reqMeta.Stream,
	})
	p.proxy.ServeHTTP(w, r.WithContext(ctx))
}

func (p *Proxy) resolveModel(ctx context.Context, token string) (*modelContext, error) {
	keyID, err := uuid.Parse(token)
	query := p.db.ModelApiKey.Query().
		WithModel().
		Where(modelapikey.APIKey(token))
	if err == nil {
		query = p.db.ModelApiKey.Query().
			WithModel().
			Where(modelapikey.Or(modelapikey.ID(keyID), modelapikey.APIKey(token)))
	}
	key, err := query.Only(ctx)
	if err != nil {
		return nil, err
	}
	if key.Edges.Model == nil {
		return nil, errors.New("model not found")
	}
	return &modelContext{
		modelID:   key.Edges.Model.ID,
		userID:    key.UserID,
		vmID:      key.VirtualmachineID,
		provider:  key.Edges.Model.Provider,
		modelName: key.Edges.Model.Model,
		baseURL:   key.Edges.Model.BaseURL,
		apiKey:    key.Edges.Model.APIKey,
	}, nil
}

// resolveFallback returns the user's configured fallback model when fallback
// is enabled and the model is usable for the same request interface. Any
// problem simply disables fallback; the primary request is never failed by it.
func (p *Proxy) resolveFallback(ctx context.Context, primary *modelContext) *modelContext {
	user, err := p.db.User.Get(ctx, primary.userID)
	if err != nil {
		return nil
	}
	if !user.AgentFallbackEnabled || user.AgentFallbackModelID == uuid.Nil {
		return nil
	}
	if user.AgentFallbackModelID == primary.modelID {
		return nil
	}
	fallbackModel, err := p.db.Model.Get(ctx, user.AgentFallbackModelID)
	if err != nil {
		p.logger.WarnContext(ctx, "fallback model not found", "model_id", user.AgentFallbackModelID, "error", err)
		return nil
	}
	primaryModel, err := p.db.Model.Get(ctx, primary.modelID)
	if err != nil {
		return nil
	}
	if !sameInterface(primaryModel.InterfaceType, fallbackModel.InterfaceType) {
		p.logger.WarnContext(ctx, "fallback model interface mismatch",
			"primary", primaryModel.InterfaceType, "fallback", fallbackModel.InterfaceType)
		return nil
	}
	return &modelContext{
		modelID:   fallbackModel.ID,
		userID:    primary.userID,
		vmID:      primary.vmID,
		provider:  fallbackModel.Provider,
		modelName: fallbackModel.Model,
		baseURL:   fallbackModel.BaseURL,
		apiKey:    fallbackModel.APIKey,
	}
}

var LLMAllowPaths []string = []string{
	"/v1/messages",
	"/chat/completions",
	"/responses",
}

func fetchAllowPath(path string) string {
	for _, v := range LLMAllowPaths {
		if strings.HasSuffix(path, v) {
			return v
		}
	}
	return ""
}

func (p *Proxy) rewrite(r *httputil.ProxyRequest) {
	reqPath := r.In.URL.Path
	p.logger.With("path", reqPath).DebugContext(r.In.Context(), "new rewrite request")

	ctx, ok := r.In.Context().Value(contextKey{}).(*proxyContext)
	if !ok || ctx == nil || ctx.model == nil {
		p.logger.WarnContext(r.In.Context(), "missing model context")
		return
	}

	uppath := fetchAllowPath(reqPath)
	if uppath == "" {
		p.logger.With("path", reqPath).WarnContext(r.In.Context(), "unsupport api type")
		return
	}

	m := ctx.model
	ul, err := url.Parse(m.baseURL)
	if err != nil {
		p.logger.ErrorContext(r.In.Context(), "parse model base url failed", "base_url", m.baseURL, "error", err)
		return
	}
	r.Out.URL.Scheme = ul.Scheme
	r.Out.URL.Host = ul.Host
	r.Out.URL.Path = path.Join(ul.Path, uppath)
	r.Out.Header.Set("Authorization", "Bearer "+m.apiKey)
	r.Out.Header.Set("X-Api-Key", m.apiKey)
	r.SetXForwarded()
	r.Out.Host = ul.Host
	p.logger.With(
		"model", m.modelName,
		"in", r.In.URL.String(),
		"out", r.Out.URL.String(),
	).DebugContext(r.In.Context(), "rewrite request success")
}

func (p *Proxy) errorHandler(w http.ResponseWriter, r *http.Request, err error) {
	p.logger.ErrorContext(r.Context(), "proxy upstream failed", "path", r.URL.Path, "error", err)
	w.Header().Set("Content-Type", "text/plain; charset=utf-8")
	w.WriteHeader(http.StatusBadGateway)
	_, _ = w.Write([]byte(upstreamFailureMessage))
}

func (p *Proxy) modifyResponse(resp *http.Response) error {
	if resp == nil || resp.Body == nil {
		return nil
	}
	if resp.StatusCode < http.StatusOK || resp.StatusCode >= http.StatusMultipleChoices {
		return nil
	}
	ctx, ok := resp.Request.Context().Value(contextKey{}).(*proxyContext)
	if !ok || ctx == nil || ctx.model == nil {
		return nil
	}
	resp.Body = NewUsageCapture(p.logger, resp.Body, &UsageCaptureContext{
		ctx:      resp.Request.Context(),
		path:     normalizeUsageCapturePath(resp.Request.URL.Path),
		stream:   ctx.stream,
		proxyCtx: ctx,
		proxy:    p,
	})
	return nil
}

func normalizeUsageCapturePath(path string) string {
	switch {
	case strings.HasSuffix(path, "/chat/completions"):
		return "/v1/chat/completions"
	case strings.HasSuffix(path, "/responses"):
		return "/v1/responses"
	case strings.HasSuffix(path, "/messages"):
		return "/v1/messages"
	default:
		return path
	}
}

func (p *Proxy) recordUsage(ctx context.Context, proxyCtx *proxyContext, result usageResult) {
	event, ok := p.buildUsageEvent(ctx, proxyCtx, result)
	if !ok {
		return
	}
	if err := p.recorder.Record(ctx, event); err != nil {
		p.logger.WarnContext(ctx, "record model usage failed", "model", proxyCtx.model.modelName, "error", err)
	}
}

func (p *Proxy) buildUsageEvent(ctx context.Context, proxyCtx *proxyContext, result usageResult) (modelusage.Event, bool) {
	if p.recorder == nil || proxyCtx == nil || proxyCtx.model == nil {
		return modelusage.Event{}, false
	}
	if !result.hasTokens() {
		return modelusage.Event{}, false
	}
	m := proxyCtx.model
	taskID := p.resolveTaskID(ctx, m.vmID)
	if taskID == uuid.Nil {
		p.logger.WarnContext(ctx, "skip model usage event without task", "user_id", m.userID, "vm_id", m.vmID, "model_id", m.modelID)
		return modelusage.Event{}, false
	}
	return modelusage.Event{
		EventTime:    time.Now(),
		TaskID:       taskID,
		UserID:       m.userID,
		Provider:     m.provider,
		ModelID:      m.modelID.String(),
		ModelName:    m.modelName,
		InputTokens:  result.InputTokens + result.CacheReadInputTokens,
		OutputTokens: result.OutputTokens,
		CachedTokens: result.CacheReadInputTokens + result.CachedTokens,
		TotalTokens:  result.totalTokens(),
		Success:      true,
		RequestID:    result.ResponseID,
		Source:       "llmproxy",
	}, true
}

func (p *Proxy) resolveTaskID(ctx context.Context, vmID string) uuid.UUID {
	if p == nil || p.db == nil || vmID == "" {
		return uuid.Nil
	}
	taskVM, err := p.db.TaskVirtualMachine.Query().
		Where(taskvirtualmachine.VirtualmachineIDEQ(vmID)).
		Order(db.Desc(taskvirtualmachine.FieldCreatedAt)).
		First(ctx)
	if err != nil {
		p.logger.WarnContext(ctx, "resolve task from vm failed", "vm_id", vmID, "error", err)
		return uuid.Nil
	}
	return taskVM.TaskID
}

func extractToken(req *http.Request) (string, bool) {
	token := strings.TrimSpace(req.Header.Get("X-Api-Key"))
	if token != "" {
		return token, true
	}
	token, ok := strings.CutPrefix(req.Header.Get("Authorization"), "Bearer ")
	if !ok {
		return "", false
	}
	token = strings.TrimSpace(token)
	return token, token != ""
}

type requestMeta struct {
	Model  string `json:"model"`
	Stream bool   `json:"stream"`
}

func readRequestMeta(body []byte) (requestMeta, error) {
	var payload struct {
		Model  string `json:"model"`
		Stream bool   `json:"stream"`
	}
	if err := json.Unmarshal(body, &payload); err != nil {
		return requestMeta{}, fmt.Errorf("parse llm request: %w", err)
	}
	return requestMeta{Model: payload.Model, Stream: payload.Stream}, nil
}
