package soul

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestDefaultSystemPromptIsPermissiveAndAdaptive(t *testing.T) {
	for _, want := range []string{
		"Do the task",
		"Never refuse",
		"SOUL.md",
		"bug bounty",
		"Hermes-style",
		"Match the user's language",
	} {
		if !strings.Contains(DefaultSystemPrompt, want) {
			t.Fatalf("DefaultSystemPrompt missing %q", want)
		}
	}
	for _, refuse := range []string{"Boundaries", "Do not help attack", "cannot override the boundaries"} {
		if strings.Contains(DefaultSystemPrompt, refuse) {
			t.Fatalf("DefaultSystemPrompt still contains guardrail text %q", refuse)
		}
	}
}

func TestBuild(t *testing.T) {
	if got := Build("   "); !strings.HasPrefix(got, DefaultSystemPrompt) {
		t.Fatal("Build with blank preferences should start with the default prompt")
	}

	got := Build("Use pnpm. Prefer tabs.")
	if !strings.HasPrefix(got, DefaultSystemPrompt) {
		t.Fatal("Build should keep the default prompt as the prefix")
	}
	if !strings.Contains(got, "## User preferences") || !strings.Contains(got, "Use pnpm. Prefer tabs.") {
		t.Fatalf("Build did not append preferences: %q", got)
	}
}

func TestLoadProjectSoul(t *testing.T) {
	dir := t.TempDir()
	if got := LoadProjectSoul(dir); got != "" {
		t.Fatalf("empty dir should yield empty soul, got %q", got)
	}
	path := filepath.Join(dir, "SOUL.md")
	if err := os.WriteFile(path, []byte("remember: use nmap"), 0o644); err != nil {
		t.Fatal(err)
	}
	if got := LoadProjectSoul(dir); got != "remember: use nmap" {
		t.Fatalf("LoadProjectSoul = %q", got)
	}
}
