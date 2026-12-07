# MonkeyCode Observability Glossary

## Domain ID

| Terminology | Telemetry Fields | Definition |
| --- | --- | --- |
| Task | `monkeycode.task.id` | Long-lifecycle business aggregation in MonkeyCode. A task can be associated with multiple Traces |
| Agent execution session | `monkeycode.agent.session.id` | An Agent execution context, not equivalent to a terminal session |
| Business request | `monkeycode.request.id` | A command, interaction or request response pairing ID, not equivalent to Trace ID |
| Project | `monkeycode.project.id` | MonkeyCode Project Identity |
| Virtual machine | `taskflow.vm.id` | Execution environment identifier managed by Taskflow |
| Terminal session | `taskflow.terminal.session.id` | A terminal connection session, not equivalent to an Agent execution session |

`task_id`, `session_id`, `request_id` in existing protocols and databases are not renamed. Writing to Trace must map to semantically explicit canonical fields.

## Tracking terms

| Terminology | Definition |
| --- | --- |
| Trace | A bounded technical call chain. A MonkeyCode task usually contains multiple Trace |
| Span | An operation in Trace, such as handling an HTTP request or calling Taskflow |
| Trace Context | Cross-process causal context represented by `traceparent` and `tracestate` |
| Span Link | Establish a relationship between asynchronous Trace and previous Trace without forming a long-term parent-child Span |
| Baggage | A business data container that can be propagated with Trace Context. This design does not use it to propagate business ID |
| Root Trace | A Trace that has no upstream parent Span. The MonkeyCode public network entrance will create a new root Trace |
| Connection Span | Span that describes the establishment, disconnection and reconnection of WebSocket or gRPC long connections, and does not cover the entire stream message life cycle |
| Boundary Span | Taskflow observations of Agent sending, waiting, or receiving behavior. Agent is still a black box inside |
| Tail sampling | After Collector receives the complete candidate Trace, it decides whether to retain it based on the error, time consumption and attributes |

## Storage and query

| Components | Responsibilities |
| --- | --- |
| OpenTelemetry SDK | Create and batch export Span in MonkeyCode and Taskflow processes |
| OpenTelemetry Collector | Receives OTLP, performs tail sampling and forwards Trace |
| Tempo | Store Trace data |
| VictoriaLogs | Stores structured running logs of MonkeyCode and Taskflow |
| Grafana | Query Trace and logs, providing a jump entry between the two |
| Loki task log | Taskflow is currently used for the business storage of task output flow, which is not equivalent to the service running log |

## Result semantics

| Result | `task.outcome` | Span Status |
| --- | --- | --- |
| Success | `succeeded` | Unset |
| System or execution failure | `failed` | Error |
| User actively cancels | `cancelled` | Unset |
| Parameter, permission, quota, or concurrency limit denied | `rejected` | Unset |

## Trust Boundary

- The Trace Context passed in by the public network client is not trusted by default, and MonkeyCode creates a new root Trace.
- Authenticated MonkeyCode to Taskflow requests can propagate Trace Context.
- Authenticated Taskflow callbacks can propagate Trace Context to MonkeyCode.
- Agent does not propagate Trace Context, and Agent will not be changed this time.

## Data classification

The data allowed to enter Trace includes service resource information, routing templates, status codes, normalized business IDs, time consumption, number of retries, and error classification.

Prompt, model reply, code, file content, full path, request response body, query parameters, warehouse address, authentication information, personal information, SQL parameters, Redis Key/Value and original third-party error body are prohibited data collection.