package llmproxy

import (
	"bytes"
	"encoding/json"
	"io"
	"net/http"
	"net/url"
	"path"
	"strings"
)

// fallbackStatuses are upstream responses that indicate the primary API is
// unusable for this request (outage, rate limit, broken credentials) and a
// different configured model should be tried. A 400/404/422 is a request
// problem and is never retried against another model.
func shouldFallbackStatus(code int) bool {
	switch {
	case code >= 500:
		return true
	case code == http.StatusUnauthorized, code == http.StatusForbidden, code == http.StatusTooManyRequests:
		return true
	default:
		return false
	}
}

type fallbackTransport struct {
	base  http.RoundTripper
	proxy *Proxy
}

func (t *fallbackTransport) RoundTrip(req *http.Request) (*http.Response, error) {
	resp, err := t.base.RoundTrip(req)
	if err == nil && resp != nil && !shouldFallbackStatus(resp.StatusCode) {
		return resp, nil
	}

	pc, _ := req.Context().Value(contextKey{}).(*proxyContext)
	if pc == nil || pc.fallback == nil || pc.fallbackUsed {
		return resp, err
	}
	if resp != nil {
		_, _ = io.Copy(io.Discard, io.LimitReader(resp.Body, 4096))
		_ = resp.Body.Close()
	}
	t.proxy.logger.WarnContext(req.Context(), "primary model failed, switching to fallback",
		"primary", pc.model.modelName,
		"fallback", pc.fallback.modelName,
		"status", statusOf(resp),
		"error", err,
	)

	retry, buildErr := buildFallbackRequest(req, pc)
	if buildErr != nil {
		t.proxy.logger.ErrorContext(req.Context(), "build fallback request failed", "error", buildErr)
		return nil, buildErr
	}
	pc.fallbackUsed = true

	fbResp, fbErr := t.base.RoundTrip(retry)
	if fbErr != nil {
		return nil, fbErr
	}
	// Attribute usage and downstream logging to the model that actually served
	// the request.
	pc.model = pc.fallback
	return fbResp, nil
}

func statusOf(resp *http.Response) int {
	if resp == nil {
		return 0
	}
	return resp.StatusCode
}

func buildFallbackRequest(req *http.Request, pc *proxyContext) (*http.Request, error) {
	ul, err := url.Parse(pc.fallback.baseURL)
	if err != nil {
		return nil, err
	}

	body := rewriteModelField(pc.body, pc.fallback.modelName)

	out := req.Clone(req.Context())
	out.URL.Scheme = ul.Scheme
	out.URL.Host = ul.Host
	out.URL.Path = path.Join(ul.Path, pc.upstreamPath)
	out.Host = ul.Host
	out.Body = io.NopCloser(bytes.NewReader(body))
	out.ContentLength = int64(len(body))
	out.Header.Set("Authorization", "Bearer "+pc.fallback.apiKey)
	out.Header.Set("X-Api-Key", pc.fallback.apiKey)
	if len(body) != len(pc.body) {
		out.Header.Del("Content-Length")
	}
	return out, nil
}

// rewriteModelField replaces the top-level "model" value of a JSON request
// body so the fallback provider is asked for the right model. Unknown or
// non-JSON bodies are returned unchanged.
func rewriteModelField(body []byte, modelName string) []byte {
	if len(body) == 0 {
		return body
	}
	var payload map[string]json.RawMessage
	if err := json.Unmarshal(body, &payload); err != nil {
		return body
	}
	if _, ok := payload["model"]; !ok {
		return body
	}
	encoded, err := json.Marshal(modelName)
	if err != nil {
		return body
	}
	payload["model"] = encoded
	rewritten, err := json.Marshal(payload)
	if err != nil {
		return body
	}
	return rewritten
}

func sameInterface(primary, fallback string) bool {
	if primary == "" || fallback == "" {
		return true
	}
	return strings.EqualFold(primary, fallback)
}
