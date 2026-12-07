package kbqa

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"regexp"
	"strings"
	"time"
)

type Client struct {
	http    *http.Client
	baseURL string
	apiKey  string
	model   string
}

const defaultModel = "deepseek-v3.2"

const answerCharBudget = 450

const maxTokens = 1024

var systemPrompt = fmt.Sprintf(
	"You are a knowledge base assistant for the official account. Answers are shown in WeChat chat bubbles. Reply in concise plain text, "+
		"within %d characters, and make sure the answer is complete and ends naturally without breaking mid-sentence or mid-link. "+
		"Do not use markdown headings, bold text, tables, or similar formatting.", answerCharBudget)

func NewClient(baseURL, apiKey, model string) *Client {
	if model == "" {
		model = defaultModel
	}
	return &Client{
		http:    &http.Client{Timeout: 30 * time.Second},
		baseURL: strings.TrimRight(baseURL, "/"),
		apiKey:  apiKey,
		model:   model,
	}
}

type chatMessage struct {
	Role    string `json:"role"`
	Content string `json:"content"`
}

type chatReq struct {
	Model     string        `json:"model"`
	Stream    bool          `json:"stream"`
	MaxTokens int           `json:"max_tokens,omitempty"`
	Messages  []chatMessage `json:"messages"`
}

type chatResp struct {
	Choices []struct {
		Message chatMessage `json:"message"`
	} `json:"choices"`
}

var (
	citationRe   = regexp.MustCompile(`\[\[\d+\]\([^)]*\)\]`)
	codeFenceRe  = regexp.MustCompile("(?m)^[ \\t]*```.*\\n?")
	inlineCodeRe = regexp.MustCompile("`([^`]+)`")
	imageRe      = regexp.MustCompile(`!\[[^\]]*\]\(([^)]+)\)`)
	linkRe       = regexp.MustCompile(`\[([^\]]+)\]\(([^)]+)\)`)
	boldRe       = regexp.MustCompile(`\*\*([^*]+)\*\*`)
	italicRe     = regexp.MustCompile(`\*([^*]+)\*`)
	headingRe    = regexp.MustCompile(`(?m)^\s*#{1,6}\s*`)
	blankLinesRe = regexp.MustCompile(`\n{3,}`)
)

func cleanForWeChat(s string) string {
	s = citationRe.ReplaceAllString(s, "")
	s = codeFenceRe.ReplaceAllString(s, "")
	s = inlineCodeRe.ReplaceAllString(s, "$1")
	s = imageRe.ReplaceAllString(s, "\n$1\n")
	s = linkRe.ReplaceAllString(s, "$1: $2")
	s = boldRe.ReplaceAllString(s, "$1")
	s = italicRe.ReplaceAllString(s, "$1")
	s = headingRe.ReplaceAllString(s, "")
	s = blankLinesRe.ReplaceAllString(s, "\n\n")
	return strings.TrimSpace(s)
}

func (c *Client) Ask(ctx context.Context, question string) (string, error) {
	payload, err := json.Marshal(&chatReq{
		Model:     c.model,
		Stream:    false,
		MaxTokens: maxTokens,
		Messages: []chatMessage{
			{Role: "system", Content: systemPrompt},
			{Role: "user", Content: question},
		},
	})
	if err != nil {
		return "", fmt.Errorf("kbqa: marshal request: %w", err)
	}

	req, err := http.NewRequestWithContext(ctx, http.MethodPost,
		c.baseURL+"/share/v1/chat/completions", bytes.NewReader(payload))
	if err != nil {
		return "", fmt.Errorf("kbqa: build request: %w", err)
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer "+c.apiKey)

	resp, err := c.http.Do(req)
	if err != nil {
		return "", fmt.Errorf("kbqa: do request: %w", err)
	}
	defer resp.Body.Close()

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return "", fmt.Errorf("kbqa: read body: %w", err)
	}
	if resp.StatusCode != http.StatusOK {
		return "", fmt.Errorf("kbqa: status %d: %s", resp.StatusCode, string(body))
	}

	var r chatResp
	if err := json.Unmarshal(body, &r); err != nil {
		return "", fmt.Errorf("kbqa: unmarshal body: %w", err)
	}
	if len(r.Choices) == 0 {
		return "", fmt.Errorf("kbqa: empty choices")
	}

	answer := cleanForWeChat(r.Choices[0].Message.Content)
	if answer == "" {
		return "", fmt.Errorf("kbqa: empty answer")
	}
	return answer, nil
}
