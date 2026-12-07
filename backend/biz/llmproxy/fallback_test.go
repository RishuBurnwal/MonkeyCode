package llmproxy

import (
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync"
	"testing"

	"github.com/google/uuid"

	"github.com/chaitin/MonkeyCode/backend/consts"
)

func testProxyLogger() *slog.Logger {
	return slog.New(slog.NewTextHandler(io.Discard, nil))
}

func TestProxyFallsBackToSecondaryModel(t *testing.T) {
	primary := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusServiceUnavailable)
		_, _ = w.Write([]byte(`{"error":"primary down"}`))
	}))
	t.Cleanup(primary.Close)

	var mu sync.Mutex
	var gotAuth, gotBody, gotPath string
	fallback := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		body, _ := io.ReadAll(r.Body)
		mu.Lock()
		gotAuth = r.Header.Get("Authorization")
		gotBody = string(body)
		gotPath = r.URL.Path
		mu.Unlock()
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{"id":"chatcmpl_fallback","choices":[{"message":{"content":"fallback ok"}}]}`))
	}))
	t.Cleanup(fallback.Close)

	client := newProxyTestDB(t)
	runtimeKey, userID, _, primaryModelID := seedProxyModelWithTask(t, client, primary.URL+"/v1")

	fallbackModel, err := client.Model.Create().
		SetID(uuid.New()).
		SetUserID(userID).
		SetProvider("OpenAI").
		SetAPIKey("fallback-key").
		SetBaseURL(fallback.URL + "/v1").
		SetModel("fallback-model").
		SetInterfaceType(string(consts.InterfaceTypeOpenAIChat)).
		Save(t.Context())
	if err != nil {
		t.Fatal(err)
	}
	if _, err := client.User.UpdateOneID(userID).
		SetAgentFallbackEnabled(true).
		SetAgentFallbackModelID(fallbackModel.ID).
		Save(t.Context()); err != nil {
		t.Fatal(err)
	}
	if _, err := client.Model.UpdateOneID(uuid.MustParse(primaryModelID)).
		SetInterfaceType(string(consts.InterfaceTypeOpenAIChat)).
		Save(t.Context()); err != nil {
		t.Fatal(err)
	}

	proxy := NewProxy(client, testProxyLogger())
	req := httptest.NewRequest(http.MethodPost, "/v1/chat/completions", strings.NewReader(`{"model":"gpt-4o","messages":[{"role":"user","content":"hi"}]}`))
	req.Header.Set("Authorization", "Bearer "+runtimeKey)
	rec := httptest.NewRecorder()

	proxy.ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("status = %d, body = %s", rec.Code, rec.Body.String())
	}
	mu.Lock()
	defer mu.Unlock()
	if gotPath != "/v1/chat/completions" {
		t.Fatalf("fallback path = %q", gotPath)
	}
	if gotAuth != "Bearer fallback-key" {
		t.Fatalf("fallback auth = %q", gotAuth)
	}
	if !strings.Contains(gotBody, `"model":"fallback-model"`) {
		t.Fatalf("fallback body model not rewritten: %s", gotBody)
	}
}

func TestProxyDoesNotFallbackWhenDisabled(t *testing.T) {
	primary := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusServiceUnavailable)
	}))
	t.Cleanup(primary.Close)

	var fallbackCalled bool
	fallback := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		fallbackCalled = true
		w.WriteHeader(http.StatusOK)
	}))
	t.Cleanup(fallback.Close)

	client := newProxyTestDB(t)
	runtimeKey, userID, _, _ := seedProxyModelWithTask(t, client, primary.URL+"/v1")
	fallbackModel, err := client.Model.Create().
		SetID(uuid.New()).
		SetUserID(userID).
		SetProvider("OpenAI").
		SetAPIKey("fallback-key").
		SetBaseURL(fallback.URL + "/v1").
		SetModel("fallback-model").
		Save(t.Context())
	if err != nil {
		t.Fatal(err)
	}
	if _, err := client.User.UpdateOneID(userID).
		SetAgentFallbackModelID(fallbackModel.ID).
		Save(t.Context()); err != nil {
		t.Fatal(err)
	}

	proxy := NewProxy(client, testProxyLogger())
	req := httptest.NewRequest(http.MethodPost, "/v1/chat/completions", strings.NewReader(`{"model":"gpt-4o"}`))
	req.Header.Set("Authorization", "Bearer "+runtimeKey)
	rec := httptest.NewRecorder()

	proxy.ServeHTTP(rec, req)

	if rec.Code != http.StatusServiceUnavailable {
		t.Fatalf("status = %d, want 503", rec.Code)
	}
	if fallbackCalled {
		t.Fatal("fallback should not be called when disabled")
	}
}

func TestProxySkipsFallbackOnInterfaceMismatch(t *testing.T) {
	primary := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusServiceUnavailable)
	}))
	t.Cleanup(primary.Close)

	var fallbackCalled bool
	fallback := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		fallbackCalled = true
		w.WriteHeader(http.StatusOK)
	}))
	t.Cleanup(fallback.Close)

	client := newProxyTestDB(t)
	runtimeKey, userID, _, primaryModelID := seedProxyModelWithTask(t, client, primary.URL+"/v1")
	if _, err := client.Model.UpdateOneID(uuid.MustParse(primaryModelID)).
		SetInterfaceType(string(consts.InterfaceTypeOpenAIChat)).
		Save(t.Context()); err != nil {
		t.Fatal(err)
	}
	fallbackModel, err := client.Model.Create().
		SetID(uuid.New()).
		SetUserID(userID).
		SetProvider("Anthropic").
		SetAPIKey("fallback-key").
		SetBaseURL(fallback.URL + "/v1").
		SetModel("claude").
		SetInterfaceType(string(consts.InterfaceTypeAnthropic)).
		Save(t.Context())
	if err != nil {
		t.Fatal(err)
	}
	if _, err := client.User.UpdateOneID(userID).
		SetAgentFallbackEnabled(true).
		SetAgentFallbackModelID(fallbackModel.ID).
		Save(t.Context()); err != nil {
		t.Fatal(err)
	}

	proxy := NewProxy(client, testProxyLogger())
	req := httptest.NewRequest(http.MethodPost, "/v1/chat/completions", strings.NewReader(`{"model":"gpt-4o"}`))
	req.Header.Set("Authorization", "Bearer "+runtimeKey)
	rec := httptest.NewRecorder()

	proxy.ServeHTTP(rec, req)

	if rec.Code != http.StatusServiceUnavailable {
		t.Fatalf("status = %d, want 503", rec.Code)
	}
	if fallbackCalled {
		t.Fatal("fallback must not be used across interface types")
	}
}
