package loki

import (
	"context"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"net/url"
	"slices"
	"sort"
	"strconv"
	"strings"
	"time"

	"github.com/coder/websocket"
)

type Client struct {
	baseURL     string
	httpClient  *http.Client
	basicUser   string
	basicPass   string
	bearerToken string
	orgID       string
	headers     http.Header
	logger      *slog.Logger
}

func filterEntriesByTimeWindow(entries []LogEntry, start, end time.Time) []LogEntry {
	out := make([]LogEntry, 0, len(entries))
	for _, entry := range entries {
		if !start.IsZero() && entry.Timestamp.Before(start) {
			continue
		}
		if !end.IsZero() && entry.Timestamp.After(end) {
			continue
		}
		out = append(out, entry)
	}
	return out
}

func findLatestRoundStartFromEntries(entries []LogEntry, taskCreatedAt time.Time) time.Time {
	lastInputTS := taskCreatedAt
	for _, entry := range entries {
		var chunk struct {
			Event string `json:"event"`
		}
		if err := json.Unmarshal([]byte(entry.Line), &chunk); err != nil {
			continue
		}
		if chunk.Event == "user-input" {
			lastInputTS = entry.Timestamp
		}
	}
	return lastInputTS
}

type Option func(*Client)

func WithHTTPClient(hc *http.Client) Option {
	return func(c *Client) { c.httpClient = hc }
}

func WithBasicAuth(user, pass string) Option {
	return func(c *Client) { c.basicUser = user; c.basicPass = pass }
}

func WithBearerToken(token string) Option {
	return func(c *Client) { c.bearerToken = token }
}

func WithOrgID(orgID string) Option {
	return func(c *Client) { c.orgID = orgID }
}

func WithLogger(logger *slog.Logger) Option {
	return func(c *Client) { c.logger = logger }
}

func NewClient(baseURL string, opts ...Option) *Client {
	c := &Client{
		baseURL: strings.TrimRight(baseURL, "/"),
		httpClient: &http.Client{
			Timeout: 30 * time.Second,
		},
		headers: make(http.Header),
		logger:  slog.Default(),
	}
	for _, opt := range opts {
		opt(c)
	}
	return c
}

type LogEntry struct {
	Timestamp time.Time
	Line      string
	Labels    map[string]string
}

func (c *Client) QueryByTaskID(ctx context.Context, taskID string, start, end time.Time, limit int, direction string) ([]LogEntry, error) {
	if direction == "" {
		direction = "backward"
	}
	if direction != "forward" && direction != "backward" {
		direction = "backward"
	}
	if limit <= 0 {
		limit = 200
	}
	q := fmt.Sprintf(`{task_id="%s"}`, escapeLabelValue(taskID))

	v := url.Values{}
	v.Set("query", q)
	v.Set("limit", strconv.Itoa(limit))

	if end.IsZero() {
		end = time.Now()
	}
	if start.IsZero() {
		start = time.Unix(0, 0)
	}
	if !start.Before(end) {
		end = start.Add(time.Nanosecond)
	}

	v.Set("start", strconv.FormatInt(start.UnixNano(), 10))
	v.Set("end", strconv.FormatInt(end.UnixNano(), 10))
	v.Set("direction", direction)

	u := c.baseURL + "/loki/api/v1/query_range?" + v.Encode()
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, u, nil)
	if err != nil {
		return nil, err
	}
	c.decorateReq(req)

	resp, err := c.httpClient.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode/100 != 2 {
		body, _ := io.ReadAll(io.LimitReader(resp.Body, 4*1024))
		return nil, fmt.Errorf("loki query_range failed: status=%d body=%s", resp.StatusCode, string(body))
	}

	var qr lokiQueryResponse
	if err := json.NewDecoder(resp.Body).Decode(&qr); err != nil {
		return nil, err
	}
	if qr.Data.ResultType != "" && qr.Data.ResultType != "streams" {
		return nil, fmt.Errorf("unexpected loki resultType: %s", qr.Data.ResultType)
	}

	out := make([]LogEntry, 0, 128)
	for _, r := range qr.Data.Result {
		lbls := r.Stream
		for _, val := range r.Values {
			if len(val) != 2 {
				continue
			}
			ns, err := strconv.ParseInt(val[0], 10, 64)
			if err != nil {
				continue
			}
			out = append(out, LogEntry{
				Timestamp: time.Unix(0, ns).UTC(),
				Line:      val[1],
				Labels:    lbls,
			})
		}
	}
	sort.SliceStable(out, func(i, j int) bool {
		if direction == "backward" {
			return out[i].Timestamp.After(out[j].Timestamp)
		}
		return out[i].Timestamp.Before(out[j].Timestamp)
	})
	return out, nil
}

func (c *Client) History(ctx context.Context, taskID string, start time.Time, fn func([]LogEntry)) (time.Time, error) {
	if start.IsZero() {
		start = time.Now().Add(-24 * time.Hour)
	}
	end := time.Now()
	limit := 200
	var lastTS time.Time
	for {
		logs, err := c.QueryByTaskID(ctx, taskID, start, end, limit, "forward")
		if err != nil {
			return lastTS, err
		}

		fn(logs)
		if len(logs) > 0 {
			lastTS = logs[len(logs)-1].Timestamp
		}
		if len(logs) < limit {
			break
		}
		start = logs[len(logs)-1].Timestamp.Add(time.Nanosecond)
	}
	return lastTS, nil
}

func (c *Client) QueryWindowByTaskID(ctx context.Context, taskID string, start, end time.Time) ([]LogEntry, error) {
	const pageSize = 200

	if end.IsZero() {
		end = time.Now()
	}
	if start.IsZero() {
		start = time.Unix(0, 0)
	}
	if !start.Before(end) && !start.Equal(end) {
		return nil, nil
	}

	out := make([]LogEntry, 0, pageSize)
	queryStart := start
	for {
		entries, err := c.QueryByTaskID(ctx, taskID, queryStart, end, pageSize, "forward")
		if err != nil {
			return nil, err
		}
		if len(entries) == 0 {
			return out, nil
		}

		out = append(out, filterEntriesByTimeWindow(entries, queryStart, end)...)
		if len(entries) < pageSize {
			return out, nil
		}

		queryStart = entries[len(entries)-1].Timestamp.Add(time.Nanosecond)
	}
}

//
func (c *Client) Tail(ctx context.Context, taskID string, start time.Time, limit int, lastTS time.Time, fn func([]LogEntry) error) error {
	if limit <= 0 {
		limit = 200
	}

	const skew = 2 * time.Second

	query := fmt.Sprintf(`{task_id="%s"}`, escapeLabelValue(taskID))

	seenAtLastTS := make(map[string]struct{})
	if lastTS.IsZero() {
		lastTS = time.Time{}
	}

	c.logger.With("task_id", taskID, "start", start).DebugContext(ctx, "Tail: starting historical phase")

	histEnd := time.Now().Add(-skew)
	histStart := start
	historicalFailed := false

	for {
		entries, err := c.QueryByTaskID(ctx, taskID, histStart, histEnd, limit, "forward")
		if err != nil {
			c.logger.With("task_id", taskID, "error", err).WarnContext(ctx, "Tail: historical query failed, continuing to WebSocket phase")
			historicalFailed = true
			break
		}

		for _, e := range entries {
			key := e.Line

			switch {
			case lastTS.IsZero():
				lastTS = e.Timestamp
				seenAtLastTS = make(map[string]struct{})
				seenAtLastTS[key] = struct{}{}
				if err := fn([]LogEntry{e}); err != nil {
					return fmt.Errorf("callback error: %w", err)
				}

			case e.Timestamp.Before(lastTS):
				continue

			case e.Timestamp.Equal(lastTS):
				if _, exists := seenAtLastTS[key]; exists {
					continue
				}
				seenAtLastTS[key] = struct{}{}
				if err := fn([]LogEntry{e}); err != nil {
					return fmt.Errorf("callback error: %w", err)
				}

			default: // e.Timestamp.After(lastTS)
				lastTS = e.Timestamp
				seenAtLastTS = make(map[string]struct{})
				seenAtLastTS[key] = struct{}{}
				if err := fn([]LogEntry{e}); err != nil {
					return fmt.Errorf("callback error: %w", err)
				}
			}
		}

		if len(entries) < limit {
			break
		}

		histStart = lastTS.Add(time.Nanosecond)
	}

	if historicalFailed {
		c.logger.With("task_id", taskID, "last_ts", lastTS).DebugContext(ctx, "Tail: historical phase ended early due to error")
	} else {
		c.logger.With("task_id", taskID, "last_ts", lastTS).DebugContext(ctx, "Tail: historical phase complete")
	}

	c.logger.With("task_id", taskID).DebugContext(ctx, "Tail: starting WebSocket phase")

	header := http.Header{}
	for k, vals := range c.headers {
		for _, v := range vals {
			header.Add(k, v)
		}
	}
	if c.orgID != "" {
		header.Set("X-Scope-OrgID", c.orgID)
	}
	if c.bearerToken != "" {
		header.Set("Authorization", "Bearer "+c.bearerToken)
	} else if c.basicUser != "" || c.basicPass != "" {
		header.Set("Authorization", "Basic "+basicAuth(c.basicUser, c.basicPass))
	}

	const (
		maxReconnectAttempts = 10
		initialBackoff       = 500 * time.Millisecond
		maxBackoff           = 10 * time.Second
		pingInterval         = 30 * time.Second
	)

	reconnectAttempts := 0

	for {
		if ctx.Err() != nil {
			return ctx.Err()
		}

		q := url.Values{}
		q.Set("query", query)
		q.Set("limit", strconv.Itoa(limit))
		wsStart := lastTS
		if wsStart.IsZero() {
			wsStart = histEnd
		}
		wsStart = wsStart.Add(-skew)
		q.Set("start", strconv.FormatInt(wsStart.UnixNano(), 10))

		wsURL, err := c.toWebSocketURL("/loki/api/v1/tail", q)
		if err != nil {
			return fmt.Errorf("failed to build WebSocket URL: %w", err)
		}

		c.logger.With("task_id", taskID, "url", wsURL, "reconnect_attempts", reconnectAttempts).
			DebugContext(ctx, "Tail: connecting to WebSocket")

		conn, _, err := websocket.Dial(ctx, wsURL, &websocket.DialOptions{
			HTTPHeader: header,
		})
		if err != nil {
			reconnectAttempts++
			if reconnectAttempts > maxReconnectAttempts {
				return fmt.Errorf("WebSocket dial failed after %d attempts: %w", maxReconnectAttempts, err)
			}
			backoff := min(initialBackoff*time.Duration(1<<(reconnectAttempts-1)), maxBackoff)
			c.logger.With("error", err, "task_id", taskID, "attempt", reconnectAttempts, "backoff", backoff).
				WarnContext(ctx, "Tail: WebSocket dial failed, retrying")
			select {
			case <-time.After(backoff):
				continue
			case <-ctx.Done():
				return ctx.Err()
			}
		}
		conn.SetReadLimit(-1)

		reconnectAttempts = 0
		c.logger.With("task_id", taskID).DebugContext(ctx, "Tail: WebSocket connected")

		sessionErr := c.tailWebSocketSession(ctx, conn, pingInterval, &lastTS, seenAtLastTS, fn)
		conn.Close(websocket.StatusNormalClosure, "session ended")

		if sessionErr == nil {
			return nil
		}
		if ctx.Err() != nil {
			return ctx.Err()
		}

		reconnectAttempts++
		if reconnectAttempts > maxReconnectAttempts {
			return fmt.Errorf("WebSocket failed after %d reconnect attempts: %w", maxReconnectAttempts, sessionErr)
		}
		backoff := min(initialBackoff*time.Duration(1<<(reconnectAttempts-1)), maxBackoff)
		c.logger.With("error", sessionErr, "task_id", taskID, "attempt", reconnectAttempts, "backoff", backoff).
			WarnContext(ctx, "Tail: WebSocket disconnected, reconnecting")
		select {
		case <-time.After(backoff):
		case <-ctx.Done():
			return ctx.Err()
		}
	}
}

func (c *Client) tailWebSocketSession(
	ctx context.Context,
	conn *websocket.Conn,
	pingInterval time.Duration,
	lastTS *time.Time,
	seenAtLastTS map[string]struct{},
	fn func([]LogEntry) error,
) error {
	pingCtx, pingCancel := context.WithCancel(ctx)
	defer pingCancel()
	go func() {
		ticker := time.NewTicker(pingInterval)
		defer ticker.Stop()
		for {
			select {
			case <-pingCtx.Done():
				return
			case <-ticker.C:
				if err := conn.Ping(pingCtx); err != nil {
					c.logger.With("error", err).DebugContext(pingCtx, "Tail: ping failed")
					return
				}
			}
		}
	}()

	msgCh := make(chan []byte, 32)
	errCh := make(chan error, 1)
	go func() {
		defer close(msgCh)
		defer close(errCh)
		for {
			_, data, err := conn.Read(ctx)
			if err != nil {
				errCh <- err
				return
			}
			select {
			case msgCh <- data:
			case <-ctx.Done():
				return
			}
		}
	}()

	for {
		select {
		case <-ctx.Done():
			return ctx.Err()

		case data, ok := <-msgCh:
			if !ok {
				select {
				case err := <-errCh:
					return err
				default:
					return nil
				}
			}

			var msg lokiTailMessage
			if err := json.Unmarshal(data, &msg); err != nil {
				continue
			}

			for _, s := range msg.Streams {
				lbls := s.Stream
				for _, v := range s.Values {
					if len(v) != 2 {
						continue
					}

					ns, err := strconv.ParseInt(v[0], 10, 64)
					if err != nil {
						continue
					}
					ts := time.Unix(0, ns).UTC()
					key := v[1]

					entry := LogEntry{
						Timestamp: ts,
						Line:      v[1],
						Labels:    lbls,
					}

					switch {
					case lastTS.IsZero():
						*lastTS = ts
						for k := range seenAtLastTS {
							delete(seenAtLastTS, k)
						}
						seenAtLastTS[key] = struct{}{}
						if err := fn([]LogEntry{entry}); err != nil {
							return fmt.Errorf("callback error: %w", err)
						}

					case ts.Before(*lastTS):
						continue

					case ts.Equal(*lastTS):
						if _, exists := seenAtLastTS[key]; exists {
							continue
						}
						seenAtLastTS[key] = struct{}{}
						if err := fn([]LogEntry{entry}); err != nil {
							return fmt.Errorf("callback error: %w", err)
						}

					default: // ts.After(*lastTS)
						*lastTS = ts
						for k := range seenAtLastTS {
							delete(seenAtLastTS, k)
						}
						seenAtLastTS[key] = struct{}{}
						if err := fn([]LogEntry{entry}); err != nil {
							return fmt.Errorf("callback error: %w", err)
						}
					}
				}
			}

		case err := <-errCh:
			return err
		}
	}
}

func (c *Client) FindLastEvent(ctx context.Context, taskID string, event string, start, end time.Time) (time.Time, error) {
	const pageSize = 200

	if end.IsZero() {
		end = time.Now()
	}
	if start.IsZero() {
		start = time.Unix(0, 0)
	}

	for {
		entries, err := c.QueryByTaskID(ctx, taskID, start, end, pageSize, "backward")
		if err != nil {
			return time.Time{}, fmt.Errorf("FindLastEvent query failed: %w", err)
		}

		for _, entry := range entries {
			if ev, ok := entry.Labels["event"]; ok {
				if ev == event {
					return entry.Timestamp, nil
				}
				continue
			}
			var chunk struct {
				Event string `json:"event"`
			}
			if err := json.Unmarshal([]byte(entry.Line), &chunk); err != nil {
				continue
			}
			if chunk.Event == event {
				return entry.Timestamp, nil
			}
		}

		if len(entries) < pageSize {
			return time.Time{}, nil
		}

		end = entries[len(entries)-1].Timestamp
	}
}

func (c *Client) FindLatestRoundStart(ctx context.Context, taskID string, taskCreatedAt, end time.Time) (time.Time, error) {
	entries, err := c.QueryWindowByTaskID(ctx, taskID, taskCreatedAt, end)
	if err != nil {
		return time.Time{}, err
	}
	return findLatestRoundStartFromEntries(entries, taskCreatedAt), nil
}

func (c *Client) toWebSocketURL(path string, q url.Values) (string, error) {
	u, err := url.Parse(c.baseURL)
	if err != nil {
		return "", err
	}
	switch u.Scheme {
	case "http":
		u.Scheme = "ws"
	case "https":
		u.Scheme = "wss"
	default:
		if u.Scheme == "" {
			u.Scheme = "ws"
		}
	}
	u.Path = strings.TrimRight(u.Path, "/") + path
	u.RawQuery = q.Encode()
	return u.String(), nil
}

func (c *Client) decorateReq(req *http.Request) {
	for k, vals := range c.headers {
		for _, v := range vals {
			req.Header.Add(k, v)
		}
	}
	if c.orgID != "" {
		req.Header.Set("X-Scope-OrgID", c.orgID)
	}
	if c.bearerToken != "" {
		req.Header.Set("Authorization", "Bearer "+c.bearerToken)
	} else if c.basicUser != "" || c.basicPass != "" {
		req.SetBasicAuth(c.basicUser, c.basicPass)
	}
}

func escapeLabelValue(v string) string {
	return strings.ReplaceAll(v, `"`, `\"`)
}

func basicAuth(user, pass string) string {
	return base64.StdEncoding.EncodeToString([]byte(user + ":" + pass))
}

type lokiQueryResponse struct {
	Status string `json:"status"`
	Data   struct {
		ResultType string           `json:"resultType"`
		Result     []lokiQueryFrame `json:"result"`
	} `json:"data"`
}

type lokiQueryFrame struct {
	Stream map[string]string `json:"stream"`
	Values [][]string        `json:"values"`
}

type lokiTailMessage struct {
	Streams []lokiQueryFrame `json:"streams"`
}

type RoundChunk struct {
	Data      []byte            `json:"data,omitempty"`
	Event     string            `json:"event"`
	Kind      string            `json:"kind"`
	Timestamp int64             `json:"timestamp"` // Unix Nano
	Labels    map[string]string `json:"labels,omitempty"`
}

type QueryRoundsResp struct {
	Chunks  []*RoundChunk
	HasMore bool
	NextTS  int64
}

func (c *Client) QueryRounds(ctx context.Context, taskID string, start, end time.Time, limit int) (*QueryRoundsResp, error) {
	if limit <= 0 {
		limit = 2
	}
	if limit > 10 {
		limit = 10
	}

	raw, hasMore, err := c.scanRounds(ctx, taskID, start, end, limit)
	if err != nil {
		return nil, err
	}

	slices.Reverse(raw)

	resp := &QueryRoundsResp{
		Chunks:  raw,
		HasMore: hasMore,
	}
	if hasMore && len(raw) > 0 {
		resp.NextTS = raw[0].Timestamp
	}
	return resp, nil
}

func (c *Client) scanRounds(ctx context.Context, taskID string, start, end time.Time, limit int) ([]*RoundChunk, bool, error) {
	const pageSize = 200

	var raw []*RoundChunk
	var buf []*RoundChunk
	roundCount := 0
	scanEnd := end
	seekingInput := false

	for {
		entries, err := c.QueryByTaskID(ctx, taskID, start, scanEnd, pageSize, "backward")
		if err != nil {
			return nil, false, fmt.Errorf("QueryRounds query failed: %w", err)
		}
		if len(entries) == 0 {
			if seekingInput && len(buf) > 0 {
				raw = append(raw, buf...)
				buf = buf[:0]
				roundCount++
				seekingInput = false
			}
			return raw, false, nil
		}

		for _, entry := range entries {
			var chunk struct {
				Event string `json:"event"`
				Data  []byte `json:"data,omitempty"`
				Kind  string `json:"kind"`
			}
			if err := json.Unmarshal([]byte(entry.Line), &chunk); err != nil {
				continue
			}

			rc := &RoundChunk{
				Data:      chunk.Data,
				Event:     chunk.Event,
				Kind:      chunk.Kind,
				Timestamp: entry.Timestamp.UnixNano(),
				Labels:    entry.Labels,
			}

			if seekingInput {
				if chunk.Event == "task-started" {
					raw = append(raw, buf...)
					buf = buf[:0]
					roundCount++
					if roundCount >= limit {
						return raw, true, nil
					}
					buf = append(buf, rc)
				} else if chunk.Event == "user-input" {
					buf = append(buf, rc)
					raw = append(raw, buf...)
					buf = buf[:0]
					roundCount++
					seekingInput = false
					if roundCount >= limit {
						return raw, true, nil
					}
				} else {
					buf = append(buf, rc)
				}
			} else if chunk.Event == "task-started" {
				if roundCount >= limit {
					return raw, true, nil
				}
				buf = append(buf, rc)
				seekingInput = true
			} else if roundCount < limit {
				buf = append(buf, rc)
			}
		}

		if len(entries) < pageSize {
			if seekingInput && len(buf) > 0 {
				raw = append(raw, buf...)
				buf = buf[:0]
				roundCount++
			}
			return raw, false, nil
		}
		scanEnd = entries[len(entries)-1].Timestamp
	}
}
