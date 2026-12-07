# Stream Attach Latest Comments Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let `mode=attach` strictly only return the latest discussion, and automatically close the WebSocket after the discussion ends.

**Architecture:** Complete the "History Window Query" capability on the Loki side, and fix the latest discussion starting point to the latest `user-input`. `TaskHandler.attachStream` performs playback based on a clear historical window, and then splices the `TaskLive` real-time stream on demand to avoid reusing the mixed history/real-time semantics of `loki.Tail()`.

**Tech Stack:** Go, Loki HTTP query_range, coder/websocket, TaskLive WebSocket

---### Task 1: Solidify the attach starting point rules

**Files:**
- Modify: `pkg/loki/client.go`
- Test: `pkg/loki/client_test.go`

- [ ] **Step 1: Write a failure test to cover the two determinations of the latest user-input starting point**```go
func TestFindLatestRoundStart(t *testing.T) {
    // case 1: Return the latest user-input
    // case 2: When there is no user-input, return the task creation time
}
```- [ ] **Step 2: Run test to confirm failure**

Run: `go test ./pkg/loki -run TestFindLatestRoundStart`
Expected: FAIL, prompting that the corresponding implementation is missing- [ ] **Step 3: Implement the attach starting point auxiliary function on the Loki client**```go
func (c *Client) FindLatestRoundStart(ctx context.Context, taskID string, taskCreatedAt, end time.Time) (time.Time, error)
```- [ ] **Step 4: Run the test to confirm it passed**Run: `go test ./pkg/loki -run TestFindLatestRoundStart`
Expected: PASS### Task 2: Solidify the attach history window to play back only the latest comment

**Files:**
- Modify: `pkg/loki/client.go`
- Test: `pkg/loki/client_test.go`

- [ ] **Step 1: Write a failed test, covering the history window query and only returning logs within the interval**```go
func TestQueryWindowByTaskID(t *testing.T) {
    // Construct multi-discussion logs, query the latest discussion window, and only return positive sequence logs in the window
}
```- [ ] **Step 2: Run test to confirm failure**

Run: `go test ./pkg/loki -run TestQueryWindowByTaskID`
Expected: FAIL, prompting that window query implementation is missing- [ ] **Step 3: Implement the query interface of the read-only history window**```go
func (c *Client) QueryWindowByTaskID(ctx context.Context, taskID string, start, end time.Time) ([]LogEntry, error)
```- [ ] **Step 4: Run the test to confirm it passed**Run: `go test ./pkg/loki -run TestQueryWindowByTaskID`
Expected: PASS### Task 3: Correct the history and real-time splicing of attachStream

**Files:**
- Modify: `biz/task/handler/v1/task.go`
- Test: `biz/task/handler/v1/task_attach_test.go`

- [ ] **Step 1: Write a failure test, covering the two semantics of attach ended and running**```go
func TestReplayLatestRoundHistoryStopsWhenEnded(t *testing.T) {}
func TestReplayLatestRoundHistoryKeepsStreamingWhenNotEnded(t *testing.T) {}
```- [ ] **Step 2: Run test to confirm failure**Run: `go test ./biz/task/handler/v1 -run 'TestReplayLatestRoundHistory|TestConsumeLiveStream'`
Expected: FAIL, the old implementation cannot satisfy the latest sub-window semantics

- [ ] **Step 3: Minimal modification attachStream**```go
attachNow := time.Now()
roundStart, err := h.loki.FindLatestRoundStart(...)
ended := h.replayLatestRoundHistory(..., roundStart, attachNow)
if !ended {
    h.consumeLiveStream(...)
}
```- [ ] **Step 4: Run the target test to confirm passing**

Run: `go test ./biz/task/handler/v1 -run 'TestReplayLatestRoundHistory|TestConsumeLiveStream'`
Expected: PASS

### Task 4: Regression verification

**Files:**
- Modify: `docs/superpowers/plans/2026-04-01-stream-attach-latest-round.md`

- [ ] **Step 1: Run relevant tests**

Run: `go test ./pkg/loki ./biz/task/handler/v1`
Expected: PASS

- [ ] **Step 2: Update plan status and implementation results**Add a "Completed" mark and a brief implementation result to this document to indicate that the latest argument determination and attach history/real-time splicing have been fixed.

## Implementation results

- The latest start point semantics have been fixed to the latest `user-input`; if it does not exist, the task creation time will be returned.
- The historical phase of `attach` has been changed to a fixed time window query, and the historical + real-time mixed semantics of `loki.Tail()` will no longer be reused.
- Chunks before the historical window deadline have been skipped in the real-time consumption stage to avoid repeated transmission of historical playback and real-time splicing.
- Regression testing of Loki and handler has been added and verified by `go test ./pkg/loki ./biz/task/handler/v1`.