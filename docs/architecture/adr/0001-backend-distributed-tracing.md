# ADR-0001: MonkeyCode Backend distributed tracing

- Status: Accepted
- Date: 2026-07-16
- Decision Maker: MonkeyCode Team

## Background

MonkeyCode Backend is the business entrance after user tasks enter the server, and calls Taskflow through HTTP, WebSocket, etc. Current troubleshooting mainly relies on business logs and fields such as `task_id`, `session_id`, `request_id`, etc., and cannot stably restore the technical causal relationship between MonkeyCode and Taskflow for an operation.

This construction starts from MonkeyCode Backend and does not change Web, Desktop, Mobile, nor VM Agent or Coding Agent. A new Trace is created after the client request enters MonkeyCode; the interaction between Taskflow and Agent is recorded by Taskflow as a black box boundary.

## Decision

Use OpenTelemetry and W3C Trace Context to build distributed tracing from MonkeyCode Backend to Taskflow. A MonkeyCode task is not a Trace that lasts for several hours, but consists of multiple short-lifecycle Traces, aggregated through `monkeycode.task.id`. Synchronous calls use parent-child Span, and asynchronous phases use Span Link.```text
Public network client
    │ Don’t trust external traceparent
    ▼
MonkeyCode Backend ── traceparent ──▶ Taskflow ──▶ Agent black box boundary
    ▲ │
    └──────── traceparent ──────────────┘
                 callbackMonkeyCode / Taskflow ── OTLP ──▶ OpenTelemetry Collector ──▶ Tempo
MonkeyCode / Taskflow ── structured logs ──▶ VictoriaLogs
```### Trace entry and trust boundary- MonkeyCode's public network business interface ignores the `traceparent` and `tracestate` passed in by the client and creates a new root Trace.
- If Trace is created by a controlled gateway in the future, only the context that has been cleaned and re-injected by the gateway can be trusted.
- Taskflow internal callback endpoint allows extraction of authenticated Taskflow Trace Context.
- Do not use OpenTelemetry Baggage to propagate business fields.

### Propagation rules

- MonkeyCode propagates context via W3C `traceparent` and `tracestate` when calling Taskflow.
- HTTP uses standard headers; WebSocket only propagates connection context during the handshake phase.
- Token, log fragment, terminal byte stream and heartbeat do not create Span one by one.
- `task_id`, `session_id`, `request_id`, and `vm_id` continue to be passed through existing parameters and message bodies, and Span attributes and structured logs are written by both ends.
- The asynchronous callback initiated by Taskflow forms a new Trace, and MonkeyCode handles the callback as the downstream Span of the Trace.

### Span granularity

Only cross-boundary calls and key business phases are tracked, and spans are not created for ordinary Go functions.

MonkeyCode’s core spans include:

- Receive task creation, start, stop, restart and model switching requests;
- User, project, model and quota verification;
- Create or update task records;
- Call Taskflow;
- Establish long-term connections such as Task Live, Control, and Terminal;
- Receive Taskflow callback;
- Database, Redis and external service calls.

Health check, heartbeat, polling, and streaming data blocks do not generate business spans by default.

### Attribute specification

OpenTelemetry Semantic Conventions are preferred. Custom properties use the following names:

| Properties | Meaning |
| --- | --- |
| `monkeycode.task.id` | MonkeyCode task ID |
| `monkeycode.agent.session.id` | An Agent execution session ID |
| `monkeycode.request.id` | A business command or interaction ID |
| `monkeycode.project.id` | MonkeyCode Project ID |
| `taskflow.vm.id` | Taskflow virtual machine ID |
| `taskflow.terminal.session.id` | Terminal session ID |
| `task.outcome` | `succeeded`, `failed`, `cancelled` or `rejected` |

Existing business fields, protocol fields, and database fields remain unchanged and are only named uniformly in the telemetry layer.

### Data Security

The Trace attribute takes a strict allow list. Allows collection of service name, version, environment, routing template, method, status code, normalized business ID, operation stage, number of retries and error classification after cleaning.

The following content is prohibited from entering Trace:

- Prompt, model response, code, file content and full file path;
- Request body, response body and URL query parameters;
- Git warehouse address;
- Authorization, Cookies, Tokens and Keys;
- User name, email, mobile phone number and client IP;
- SQL parameters, Redis Key and Value;
- May contain the original error message of the third-party response body.

Database Span only retains the operation type, table name, time consumption and error classification; Redis Span only retains the command name.

### Log correlation

Service running logs continue to be written to VictoriaLogs without introducing Loki as the running log backend. The log processor extracts from `context.Context` and adds:

- `trace_id`;
- `span_id`;
- `monkeycode.task.id`;
- `monkeycode.agent.session.id`;
- `monkeycode.request.id`;
- `service.name`.

Grafana must support opening Tempo Trace from VictoriaLogs logs by `trace_id`, and also support querying VictoriaLogs by `trace_id` and time range from Tempo.

The Loki business capabilities used for task output flow in Taskflow are not within the scope of this migration.

### Error semantics

- System exceptions, network failures, timeouts, database failures, and Taskflow scheduling failures are marked `Error`.
- HTTP 5xx and gRPC `Internal`, `Unavailable`, `DeadlineExceeded` are marked as `Error`.
- The user actively cancels the record `task.outcome=cancelled` and does not mark the system error.
- Parameter verification failure, unauthorized, insufficient quota, and concurrency upper limit records `task.outcome=rejected` and normalized reasons, and do not mark system errors.
- The original error text does not enter Trace.

### Export and fault isolation

- Use asynchronous batch exporter to report to OpenTelemetry Collector via OTLP.
- Noop Provider is used when Collector Endpoint is not configured or tracking is turned off.
- The queue is bounded; Trace is discarded when the queue is full, the network is blocked, or the Collector is unavailable, and the business is not blocked.
- Flush when the application is closed, and continue to exit after timeout.
- Export failure, discarded Span and queue usage are exposed through Prometheus, and error log frequency is limited.

Prefer using OpenTelemetry standard environment variables to configure export address, protocol, service name, environment and resource properties. The application configuration only supplements the start-stop switches and restrictions that cannot be expressed by standard variables.

### Sample and retain

The application sends the candidate span to the Collector, which performs tail sampling:

- 100% retention of development and testing environments;
- 10% reserved for normal production requests;
- 100% retention on errors, timeouts, mission-critical operations, and slow requests;
- Health checks, heartbeats and polling are discarded by default;
- The initial threshold for HTTP slow requests is 2 seconds, and other operations use separate thresholds.

Traces are retained for 7 days for production, 3 days for test environments, and 24 hours for local development. VictoriaLogs continues to use the existing retention policy.

### Performance budget

- HTTP P95 additional delay does not exceed 5 ms;
- The application CPU increase does not exceed 3%;
- Single instance telemetry queue memory limit 64 MiB;
- WebSocket and gRPC long connection throughput drops by no more than 2%;
- Do not add synchronous telemetry network calls in the request path;
- Business interfaces and long connections must not be significantly deteriorated when the Collector fails.

### Online order

1. Deploy Collector, Tempo and Grafana data sources, and configure VictoriaLogs bidirectional jump.
2. When Taskflow goes online, the receiving end buried points are associated with logs, and exporting is turned off by default.
3. MonkeyCode launches server-side embedding and Taskflow context propagation.
4. The test environment is 100% open and accepted.
5. Produce a single instance or enable small traffic, observe performance and export health.
6. After meeting the performance budget, fully enable the production sampling strategy.

### Acceptance criteria

- When creating a task normally, you can see the MonkeyCode access, data operation, Taskflow calling and scheduling phases;
- Taskflow asynchronous results can be associated to the creation phase through Span Link and `task_id`;
- Taskflow unavailability, VM creation failure and Agent timeout are correctly retained and marked as errors;
- User cancellation and business rejection will not be mistakenly reported as system errors;
- WebSocket reconnection forms an independent connection Span and can be aggregated by business ID;
- VictoriaLogs and Tempo can jump in both directions;
- Business functions, delays and long connections remain normal when Collector is stopped;
- There is no data that is prohibited from being collected in Trace;
- Performance testing meets established budget.

## Impact

### Positive impact

- You can restore a synchronous call from `trace_id`, or aggregate multiple traces of long-life cycle tasks from `task_id`.
- Log and Trace form a unified troubleshooting entrance.
- Agent does not need to be modified, reducing protocol and release risks.
- Telemetry faults are isolated from business faults.

### Price- Requires maintenance of Collector, Tempo, sampling rules and Grafana configuration.
- Asynchronous correlation requires Taskflow persistence starting Trace Context.
- The critical asynchronous code must pass `context.Context` correctly so that the logs can be automatically correlated.
- Tail sampling increases the Collector's inlet traffic and short-term memory pressure.

## Not within this scope

- Web, Desktop, Mobile client bureau;
- VM Agent, Coding Agent internal tracking or protocol modification;
- Business task logs are migrated from Loki to VictoriaLogs;
- Maintain production-grade Tempo clusters within the application repository.