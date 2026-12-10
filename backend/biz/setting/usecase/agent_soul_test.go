package usecase

import (
	"strings"
	"testing"

	"github.com/chaitin/MonkeyCode/backend/domain"
)

func TestValidateSoul(t *testing.T) {
	tests := []struct {
		name        string
		soulName    string
		content     string
		wantErr     bool
		wantName    string
		wantContent string
	}{
		{name: "trims and keeps valid", soulName: "  My soul  ", content: "hello", wantName: "My soul", wantContent: "hello"},
		{name: "empty name rejected", soulName: "   ", content: "x", wantErr: true},
		{name: "name too long", soulName: strings.Repeat("a", domain.MaxAgentSoulNameLength+1), wantErr: true},
		{name: "name at limit", soulName: strings.Repeat("a", domain.MaxAgentSoulNameLength), wantName: strings.Repeat("a", domain.MaxAgentSoulNameLength)},
		{name: "content too long", soulName: "ok", content: strings.Repeat("x", domain.MaxSystemPromptLength+1), wantErr: true},
		{name: "empty content allowed", soulName: "ok", content: "", wantName: "ok", wantContent: ""},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			gotName, gotContent, err := validateSoul(tt.soulName, tt.content)
			if tt.wantErr {
				if err == nil {
					t.Fatalf("expected error, got nil")
				}
				return
			}
			if err != nil {
				t.Fatalf("unexpected error: %v", err)
			}
			if gotName != tt.wantName {
				t.Fatalf("name = %q, want %q", gotName, tt.wantName)
			}
			if gotContent != tt.wantContent {
				t.Fatalf("content = %q, want %q", gotContent, tt.wantContent)
			}
		})
	}
}
