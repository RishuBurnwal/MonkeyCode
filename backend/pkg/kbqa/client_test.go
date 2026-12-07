package kbqa

import (
	"context"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestAsk_Success_StripsCitation(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/share/v1/chat/completions" {
			t.Errorf("unexpected path: %s", r.URL.Path)
		}
		if got := r.Header.Get("Authorization"); got != "Bearer test-key" {
			t.Errorf("unexpected auth header: %s", got)
		}
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{"choices":[{"message":{"role":"assistant","content":"MonkeyCode is an open source AI development platform [[1](https://x.com/a)]."}}]}`))
	}))
	defer srv.Close()

	c := NewClient(srv.URL, "test-key", "deepseek-v3.2")
	got, err := c.Ask(context.Background(), "What is MonkeyCode")
	if err != nil {
		t.Fatalf("Ask: %v", err)
	}
	want := "MonkeyCode is an open source AI development platform ."
	if got != want {
		t.Errorf("got %q, want %q (citation should be stripped)", got, want)
	}
}

func TestAsk_NonOK(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusUnauthorized)
		_, _ = w.Write([]byte(`{"error":"unauthorized"}`))
	}))
	defer srv.Close()

	c := NewClient(srv.URL, "bad", "")
	_, err := c.Ask(context.Background(), "q")
	if err == nil {
		t.Fatal("expected error on non-200")
	}
	if !strings.Contains(err.Error(), "401") {
		t.Errorf("error should mention status code: %v", err)
	}
}

func TestAsk_EmptyChoices(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		_, _ = w.Write([]byte(`{"choices":[]}`))
	}))
	defer srv.Close()

	c := NewClient(srv.URL, "k", "")
	if _, err := c.Ask(context.Background(), "q"); err == nil {
		t.Fatal("expected error on empty choices")
	}
}

func TestNewClient_DefaultModel(t *testing.T) {
	if c := NewClient("https://x", "k", ""); c.model != defaultModel {
		t.Errorf("model = %q, want default %q", c.model, defaultModel)
	}
	if c := NewClient("https://x", "k", "custom"); c.model != "custom" {
		t.Errorf("model = %q, want custom", c.model)
	}
}

func TestCleanForWeChat(t *testing.T) {
	cases := []struct {
		name string
		in   string
		want string
	}{
		{"citation stripped", "The answer [[1](https://x/n/abc)].", "The answer ."},
		{"image to bare url", "See the picture below: ![Architecture diagram](https://img.cdn/a.png)", "See the picture below: \nhttps://img.cdn/a.png"},
		{"link to text-colon-url", "For details, see [Document](https://docs/x)", "For details, see Document: https://docs/x"},
		{"bold removed", "This is the **key** content", "This is the key content"},
		{"italic removed", "This is *italicized* content", "This is italicized content"},
		{"heading removed", "## Function list\nContents", "Function list\nContents"},
		{"inline code unwrapped", "Execute `go build` command", "Execute go build command"},
		{"code fence stripped", "Example:\n```go\nfmt.Println(1)\n```\nFinished", "Example:\nfmt.Println(1)\nFinished"},
		{"plain unchanged", "Ordinary text https://a.com can be clicked directly", "Ordinary text https://a.com can be clicked directly"},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			if got := cleanForWeChat(c.in); got != c.want {
				t.Errorf("cleanForWeChat(%q) = %q, want %q", c.in, got, c.want)
			}
		})
	}
}
