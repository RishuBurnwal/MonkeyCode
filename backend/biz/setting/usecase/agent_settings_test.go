package usecase

import (
	"strings"
	"testing"

	"github.com/google/uuid"

	"github.com/chaitin/MonkeyCode/backend/db"
)

func TestAgentSettingsFromUserExposesDefaultsAndCustomPrompt(t *testing.T) {
	modelID := uuid.New()
	user := &db.User{
		SystemPrompt:         "custom prompt",
		AgentFallbackEnabled: true,
		AgentFallbackModelID: modelID,
	}

	settings := agentSettingsFromUser(user)

	if settings.SystemPrompt != "custom prompt" {
		t.Fatalf("system prompt = %q", settings.SystemPrompt)
	}
	if !settings.FallbackEnabled {
		t.Fatal("fallback should be enabled")
	}
	if settings.FallbackModelID != modelID.String() {
		t.Fatalf("fallback model id = %q", settings.FallbackModelID)
	}
	if !strings.Contains(settings.DefaultSystemPrompt, "MonkeyCode") {
		t.Fatalf("default system prompt missing: %q", settings.DefaultSystemPrompt)
	}
}

func TestAgentSettingsFromUserOmitsEmptyFallbackModel(t *testing.T) {
	settings := agentSettingsFromUser(&db.User{})
	if settings.FallbackModelID != "" {
		t.Fatalf("fallback model id = %q, want empty", settings.FallbackModelID)
	}
	if settings.FallbackEnabled {
		t.Fatal("fallback should be disabled by default")
	}
}
