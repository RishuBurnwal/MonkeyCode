#StreamAttach latest discussion design

## Background

The `mode=attach` target semantics of the current task flow are:

- Only pull the latest news of the discussion
- If the session has ended (`task-ended` has appeared), close WebSocket immediately after complete playback
- If the discussion is not over, the history of the discussion will be played back first, and then the subsequent real-time messages of the discussion will be continuously received.
- Once the `task-ended` of this discussion is received, immediately close the WebSocket

There are two problems with the existing implementation:

1. The history stage of `attach` calls `loki.Tail()`, which will continue to stay in the Loki real-time stage after the history ends, causing the subsequent `TaskLive` splicing logic to not work as expected.
2. `attach` only estimates the starting point based on the "last `user-input`", which cannot accurately express the complete boundary semantics of the "latest argument".

This will cause the data returned by `attach` to be truncated when the page is refreshed while the task is running; if it is refreshed again later, the complete report will be seen again due to the completion of Loki data.

## Target

Change `mode=attach` to strict "latest article subscription" semantics:

- Both the historical stage and the real-time stage only cover the latest discussions
- Refreshing during operation will not lose the beginning of the current article, nor will it string together the previous article.
- The finished discussion can only be played back once and does not enter real-time subscription.

## Discussion definition

A complete argument in the system is defined as:

`user-input -> ... -> task-started -> ... -> task-ended`

Among them:

- `user-input` represents user input in this round
- `task-started` indicates that this round of tasks has officially started
- `task-ended` indicates the end of this round of tasks

The history pagination has been split according to `task-started`, but the content of the discussion still contains the leading `user-input` corresponding to the `task-started`.

## attach semantics

### 1. Judgment of latest argumentation

`attach` needs to locate the starting time of "the latest discussion".

The rules are as follows:

1. Directly take the latest `user-input` as the starting point of the latest discussion
2. If `user-input` does not exist, return to the task creation time

This rule guarantees:

- The starting point semantics of `attach` are simple enough and consistent with the user’s perspective
- When `user-input` has been sent but `task-started` has not yet been logged, the beginning of the new round will not be missed.
- Does not depend on whether `task-started` logs in time

### 2. Historical stage

`attach` is created to record a fixed time point `attachNow`.

In the historical stage, only logs within the interval `[latestRoundStart, attachNow]` are queried and played back in chronological order.

If this history already contains `task-ended`, it means that the latest discussion has ended when attach starts:

- Complete playback directly
- Close WebSocket immediately

### 3. Real-time stage

If `task-ended` is not found in the historical stage, it means that the latest discussion is still in progress:

- Continue to consume `TaskLive` buffering and subsequent live streaming
- In the real-time stage, only the latest follow-up news will be followed
- Close WebSocket immediately after receiving `task-ended`

## Implementation plan

### Loki Client

Add an interface that only queries historical intervals in `pkg/loki/client.go` to avoid reusing `Tail()`:

- Support reading historical logs by time window
- Supports searching for the last specified event in the window
- Supports finding "another recent event before an event" before specifying an upper bound

### TaskHandler

In `biz/task/handler/v1/task.go`:

- Split the `attach` process into "locating the latest starting point -> playback window history -> consuming real-time streams on demand"
- No longer regard `loki.Tail()` as a historical playback interface
- The closing condition is strictly bound to the latest edition of `task-ended`

## Test strategy

The following scenarios need to be covered:

1. The latest discussion has ended: `attach` will only play back this discussion and close it.
2. The latest discussion is running: `attach` continues to wait for the real-time stream after replaying the history, and closes after receiving `task-ended`
3. There are multiple rounds of history: the latest `user-input` should be used as the starting point of the latest discussion
4. There are multiple comment histories: `attach` only returns the latest comment

## Scope of influence

- `mode=new` real-time push semantics remain unchanged
- `/rounds` history paging logic remains unchanged
- Only correct the argument selection and splicing method of `mode=attach`