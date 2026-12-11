import json
import os

ROOT = r"C:\Users\rishu\Desktop\MonkeyCode"
JP = os.path.join(ROOT, "audit-report", "evidence", "soul-wiring.json")
LP = os.path.join(ROOT, "audit-report", "evidence", "soul-wiring.log")

with open(JP, "r", encoding="utf-8") as f:
    ev = json.load(f)

ev["protocol_notes"] = {
    "stream_mode": "attach",
    "stream_mode_reason": (
        "mode=new starts a /internal/ws/task-live subscription; the HTTP-only taskflow stub "
        "answers the WebSocket upgrade with HTTP 200 (not 101), and subscribeRealtimeStream then "
        "cancels the request context before Continue reaches taskflow. mode=attach runs the same "
        "task stream handler (same Continue/auto-approve/cancel handlers) without that cancel path."
    ),
    "message_encoding": (
        "domain.TaskStream.Data is []byte, so websocket payloads carry base64(JSON) strings, "
        "matching frontend/src/components/console/task/task-stream-client.ts (b64encode)."
    ),
    "stop_semantics": (
        "PUT /api/v1/users/tasks/stop -> TaskUsecase.Stop updates the task row and transitions the VM "
        "to recycled; the taskflow call is VM recycle DELETE /internal/vm. TaskManager().Stop "
        "(/internal/task/stop) is not called by any backend route."
    ),
    "secret_handling": (
        "All evidence bodies and the log mask api_key/token values (runtime LLM proxy keys shown as "
        "first6...last4). The raw append-only stub capture taskflow-requests.jsonl is left intact."
    ),
}

ev["blockers_encountered_earlier"] = [
    {
        "attempt": "control websocket messages sent with data as a JSON object",
        "backend_error_verbatim": "json: cannot unmarshal object into Go struct field TaskStream.data of type []uint8",
        "resolution": "send data as a base64-encoded JSON string (frontend protocol)",
    },
    {
        "attempt": "task stream mode=new for the continue message",
        "backend_error_verbatim": "failed to WebSocket dial: expected handshake response status code 101 but got 200",
        "follow_on_error_verbatim": "failed to push task content: context canceled",
        "resolution": "use mode=attach for the control stream session",
    },
]

with open(JP, "w", encoding="utf-8") as f:
    json.dump(ev, f, indent=2, ensure_ascii=False)

notes = [
    "",
    "================ NOTES ================",
    "stream mode used: attach (mode=new cancels Continue when the HTTP-only stub rejects /internal/ws/task-live).",
    "TaskStream.Data is []byte: websocket messages carry base64(JSON) strings (frontend protocol).",
    "stop: PUT /api/v1/users/tasks/stop -> DB finish + VM recycle -> DELETE /internal/vm (no /internal/task/stop route exists).",
    "Secret masking: runtime LLM proxy api_key values are masked in this log and in soul-wiring.json.",
    "",
    "Earlier driver blockers (verbatim backend errors, resolved without product changes):",
    "  json: cannot unmarshal object into Go struct field TaskStream.data of type []uint8",
    "  failed to WebSocket dial: expected handshake response status code 101 but got 200",
    "  failed to push task content: context canceled",
    "",
]
with open(LP, "a", encoding="utf-8") as f:
    f.write("\n".join(notes))

print("evidence notes added; overall_pass =", ev["overall_pass"])
