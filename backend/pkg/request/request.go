package request

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"log/slog"
	"net/http"
	"net/url"
	"strings"
	"time"

	"github.com/google/uuid"
	"go.opentelemetry.io/contrib/instrumentation/net/http/otelhttp"
)

type Client struct {
	scheme string
	host   string
	client *http.Client
	tr     *http.Transport
	debug  bool
	logger *slog.Logger
}

func (c *Client) SetLogger(logger *slog.Logger) { c.logger = logger }

func (c *Client) SetDebug(debug bool) { c.debug = debug }

func (c *Client) GetScheme() string { return c.scheme }

func (c *Client) GetHost() string { return c.host }

func NewClient(scheme string, host string, timeout time.Duration, opts ...ReqOpt) *Client {
	req := &Client{
		scheme: scheme,
		host:   host,
		client: &http.Client{
			Timeout: timeout,
		},
		debug: false,
	}

	for _, opt := range opts {
		opt(req)
	}

	transport := req.client.Transport
	if req.tr != nil {
		transport = req.tr
	}
	if transport == nil {
		transport = http.DefaultTransport
	}
	req.client.Transport = otelhttp.NewTransport(transport)

	return req
}

func sendRequest[T any](c *Client, method, path string, opts ...Opt) (*T, error) {
	u := url.URL{
		Scheme: c.scheme,
		Host:   c.host,
		Path:   path,
	}
	ctx := &Ctx{}
	rid := uuid.NewString()

	for _, opt := range opts {
		opt(ctx)
	}

	if len(ctx.query) > 0 {
		values := u.Query()
		for k, v := range ctx.query {
			values.Add(k, v)
		}
		u.RawQuery = values.Encode()
	}

	if c.debug {
		log.Printf("[REQ:%s] url: %s", rid, u.String())
	}

	var body io.Reader
	if ctx.body != nil {
		bs, err := json.Marshal(ctx.body)
		if err != nil {
			return nil, err
		}
		body = bytes.NewBuffer(bs)

		if c.debug {
			buf := &bytes.Buffer{}
			json.Indent(buf, bs, "", "  ")
			log.Printf("[REQ:%s] body: %s", rid, buf.String())
		}
	}

	reqCtx := ctx.ctx
	if reqCtx == nil {
		reqCtx = context.Background()
	}
	req, err := http.NewRequestWithContext(reqCtx, method, u.String(), body)
	if err != nil {
		return nil, err
	}
	for k, v := range ctx.header {
		req.Header.Add(k, v)
	}
	req.Header.Set("Content-Type", "application/json")

	if c.debug {
		log.Printf("[REQ:%s] headers: %+v", rid, req.Header)
	}

	resp, err := c.client.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	b, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, err
	}
	if c.debug {
		log.Printf("[REQ:%s] status: %s\n", rid, resp.Status)
		log.Printf("[REQ:%s] resp header: %+v\n", rid, resp.Header)
		buf := &bytes.Buffer{}
		if err := json.Indent(buf, b, "", "  "); err != nil {
			log.Printf("[REQ:%s] resp: %s", rid, string(b))
		} else {
			log.Printf("[REQ:%s] resp: %s", rid, buf.String())
		}
	}

	if ctx.hook != nil {
		ctx.hook(resp.Header)
	}

	// Check HTTP status code
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return nil, &HTTPError{StatusCode: resp.StatusCode, Body: b}
	}

	var rr T
	if err := json.Unmarshal(b, &rr); err != nil {
		return nil, fmt.Errorf("request err: %s body: %s", err.Error(), string(b))
	}
	return &rr, nil
}

func Get[T any](c *Client, ctx context.Context, path string, opts ...Opt) (*T, error) {
	opts = append(opts, WithContext(ctx))
	return sendRequest[T](c, http.MethodGet, path, opts...)
}

func Post[T any](c *Client, ctx context.Context, path string, body any, opts ...Opt) (*T, error) {
	opts = append(opts, WithBody(body), WithContext(ctx))
	return sendRequest[T](c, http.MethodPost, path, opts...)
}

func Put[T any](c *Client, ctx context.Context, path string, body any, opts ...Opt) (*T, error) {
	opts = append(opts, WithBody(body), WithContext(ctx))
	return sendRequest[T](c, http.MethodPut, path, opts...)
}

func Delete[T any](c *Client, ctx context.Context, path string, opts ...Opt) (*T, error) {
	opts = append(opts, WithContext(ctx))
	return sendRequest[T](c, http.MethodDelete, path, opts...)
}

func PostURL[T any](ctx context.Context, rawURL string, body any, opts ...Opt) (*T, error) {
	c := &Ctx{}
	for _, opt := range opts {
		opt(c)
	}

	var reader io.Reader
	if body != nil {
		bs, err := json.Marshal(body)
		if err != nil {
			return nil, err
		}
		reader = bytes.NewBuffer(bs)
	}

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, rawURL, reader)
	if err != nil {
		return nil, err
	}
	req.Header.Set("Content-Type", "application/json")
	for k, v := range c.header {
		req.Header.Set(k, v)
	}

	client := c.client
	if client == nil {
		client = otelhttp.DefaultClient
	} else {
		clientCopy := *client
		client = &clientCopy
		transport := client.Transport
		if transport == nil {
			transport = http.DefaultTransport
		}
		client.Transport = otelhttp.NewTransport(transport)
	}
	resp, err := client.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	b, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, err
	}
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return nil, &HTTPError{StatusCode: resp.StatusCode, Body: b}
	}

	var rr T
	if err := json.Unmarshal(b, &rr); err != nil {
		return nil, fmt.Errorf("request err: %s body: %s", err.Error(), string(b))
	}
	return &rr, nil
}

func GetHeaderMap(header string) map[string]string {
	headerMap := make(map[string]string)
	for h := range strings.SplitSeq(header, "\n") {
		if key, value, ok := strings.Cut(h, "="); ok {
			headerMap[key] = value
		}
	}
	return headerMap
}
