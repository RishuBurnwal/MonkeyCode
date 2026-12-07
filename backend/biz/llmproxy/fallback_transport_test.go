package llmproxy

import (
	"context"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestFallbackTransportSwitchesOn5xx(t *testing.T) {
	primary := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusServiceUnavailable)
	}))
	t.Cleanup(primary.Close)

	var gotAuth, gotBody, gotPath string
	fallback := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		b, _ := io.ReadAll(r.Body)
		gotAuth = r.Header.Get("Authorization")
		gotBody = string(b)
		gotPath = r.URL.Path
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write([]byte(`{"ok":true}`))
	}))
	t.Cleanup(fallback.Close)

	proxy := &Proxy{logger: testProxyLogger(), transport: http.DefaultTransport}
	tr := &fallbackTransport{base: http.DefaultTransport, proxy: proxy}

	body := `{"model":"gpt-4o","messages":[{"role":"user","content":"hi"}],"stream":true}`
	req, err := http.NewRequest(http.MethodPost, primary.URL+"/chat/completions", strings.NewReader(body))
	if err != nil {
		t.Fatal(err)
	}
	req.Header.Set("Authorization", "Bearer primary-key")

	primaryModel := &modelContext{modelName: "gpt-4o", baseURL: primary.URL, apiKey: "primary-key"}
	fallbackModel := &modelContext{modelName: "backup-model", baseURL: fallback.URL, apiKey: "fallback-key"}
	pc := &proxyContext{model: primaryModel, fallback: fallbackModel, body: []byte(body), upstreamPath: "/chat/completions", stream: true}
	req = req.WithContext(context.WithValue(req.Context(), contextKey{}, pc))

	resp, err := tr.RoundTrip(req)
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		b, _ := io.ReadAll(resp.Body)
		t.Fatalf("status = %d, body = %s, fallbackPath = %q, auth = %q", resp.StatusCode, b, gotPath, gotAuth)
	}
	if gotAuth != "Bearer fallback-key" {
		t.Fatalf("fallback auth = %q", gotAuth)
	}
	if gotPath != "/chat/completions" {
		t.Fatalf("fallback path = %q", gotPath)
	}
	if !strings.Contains(gotBody, `"model":"backup-model"`) {
		t.Fatalf("fallback body model not rewritten: %s", gotBody)
	}
	if !strings.Contains(gotBody, `"stream":true`) || !strings.Contains(gotBody, `"messages"`) {
		t.Fatalf("fallback body lost fields: %s", gotBody)
	}
	if !pc.fallbackUsed {
		t.Fatal("fallbackUsed should be true")
	}
	if pc.model != fallbackModel {
		t.Fatal("usage should be attributed to the fallback model")
	}
}

func TestFallbackTransportDoesNotRetryOn400(t *testing.T) {
	primary := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusBadRequest)
	}))
	t.Cleanup(primary.Close)

	fallbackCalled := false
	fallback := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		fallbackCalled = true
		w.WriteHeader(http.StatusOK)
	}))
	t.Cleanup(fallback.Close)

	proxy := &Proxy{logger: testProxyLogger(), transport: http.DefaultTransport}
	tr := &fallbackTransport{base: http.DefaultTransport, proxy: proxy}

	body := `{"model":"gpt-4o"}`
	req, _ := http.NewRequest(http.MethodPost, primary.URL+"/chat/completions", strings.NewReader(body))
	pc := &proxyContext{
		model:        &modelContext{modelName: "gpt-4o", baseURL: primary.URL, apiKey: "k"},
		fallback:     &modelContext{modelName: "backup-model", baseURL: fallback.URL, apiKey: "fk"},
		body:         []byte(body),
		upstreamPath: "/chat/completions",
	}
	req = req.WithContext(context.WithValue(req.Context(), contextKey{}, pc))

	resp, err := tr.RoundTrip(req)
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusBadRequest {
		t.Fatalf("status = %d, want 400", resp.StatusCode)
	}
	if fallbackCalled {
		t.Fatal("a 400 must not trigger fallback")
	}
}

func TestRewriteModelField(t *testing.T) {
	in := `{"model":"gpt-4o","temperature":0.2,"messages":[{"role":"user","content":"hi"}]}`
	out := string(rewriteModelField([]byte(in), "backup"))
	if !strings.Contains(out, `"model":"backup"`) {
		t.Fatalf("model not rewritten: %s", out)
	}
	if !strings.Contains(out, `"temperature":0.2`) || !strings.Contains(out, `"messages"`) {
		t.Fatalf("fields lost: %s", out)
	}
	notJSON := "plain text"
	if got := string(rewriteModelField([]byte(notJSON), "backup")); got != notJSON {
		t.Fatalf("non-JSON body should be unchanged, got %q", got)
	}
	if got := string(rewriteModelField([]byte(`{"messages":[]}`), "backup")); got != `{"messages":[]}` {
		t.Fatalf("body without model should be unchanged, got %q", got)
	}
}
