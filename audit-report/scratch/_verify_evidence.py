import json
import os

ROOT = r"C:\Users\rishu\Desktop\MonkeyCode"
EVID = os.path.join(ROOT, "audit-report", "evidence")
JP = os.path.join(EVID, "soul-wiring.json")
LP = os.path.join(EVID, "soul-wiring.log")
JSONL = os.path.join(EVID, "taskflow-requests.jsonl")

with open(JP, "r", encoding="utf-8") as f:
    ev = json.load(f)
with open(JP, "r", encoding="utf-8") as f:
    ev_text = f.read()
with open(LP, "r", encoding="utf-8") as f:
    log_text = f.read()

recs = []
with open(JSONL, "r", encoding="utf-8") as f:
    for line in f:
        line = line.strip()
        if line:
            recs.append(json.loads(line))

custom = ev["custom_soul_task"]
builtin = ev["builtin_soul_task"]
cbody = custom["internal_task_capture"]["body"]
bbody = builtin["internal_task_capture"]["body"]
ctask_id = custom["task_id"]
btask_id = builtin["task_id"]

# raw keys from the append-only capture for the two evidence tasks
raw_keys = {}
for r in recs:
    if r.get("path") == "/internal/task" and isinstance(r.get("body"), dict):
        tid = r["body"].get("id")
        if tid in (ctask_id, btask_id):
            raw_keys[tid] = (r["body"].get("llm") or {}).get("api_key")

print("overall_pass:", ev["overall_pass"])
print("steps:", len(ev["steps"]), "all_pass:", all(v["pass"] for v in ev["steps"].values()))
print("custom task:", ctask_id, "vm:", custom["vm_id"])
print("custom system_prompt == soul:", cbody.get("system_prompt") == ev["soul"]["content"])
print("custom marker present:", "SOULWIRING-MARKER-7f3c9a" in (cbody.get("system_prompt") or ""))
print("custom text:", json.dumps(cbody.get("text"), ensure_ascii=False))
print("custom llm:", json.dumps(cbody.get("llm"), ensure_ascii=False))
print("custom vm_id in body:", cbody.get("vm_id"))
print("builtin task:", btask_id, "vm:", builtin["vm_id"])
print("builtin marker present:", "SOULWIRING-MARKER-7f3c9a" in (bbody.get("system_prompt") or ""))
print("builtin system_prompt len:", len(bbody.get("system_prompt") or ""))
print("builtin text:", json.dumps(bbody.get("text"), ensure_ascii=False))
print("builtin llm:", json.dumps(bbody.get("llm"), ensure_ascii=False))
print("builtin vm_id in body:", bbody.get("vm_id"))
print("controls:", {k: (v if not isinstance(v, dict) else {
    "path": v.get("path"), "request_id": v.get("request_id"),
    "taskflow_call": (v.get("taskflow_call") or {}).get("path") if v.get("taskflow_call") else None,
    "taskflow_request_id": (v.get("taskflow_call") or {}).get("request_id") if v.get("taskflow_call") else None,
}) for k, v in ev["chat_control"].items() if k in ("continue", "auto_approve", "restart", "stop")})
print("souls remaining:", json.dumps(ev["souls_remaining"], ensure_ascii=False))
print("tasks after:", json.dumps(ev["tasks_after"], ensure_ascii=False))
print("log has OVERALL PASS:", "OVERALL: PASS" in log_text)
print("jsonl records:", len(recs))

leaks = []
for tid, key in raw_keys.items():
    if key and key in ev_text:
        leaks.append(("evidence", tid, key))
    if key and key in log_text:
        leaks.append(("log", tid, key))
    if key:
        print("raw key for %s present by design in raw jsonl: %s, masked in evidence: %s" % (
            tid, any(key in json.dumps(r) for r in recs),
            ("..." + key[-4:]) in ev_text))
if "thk_live" in ev_text or "thk_live" in log_text:
    leaks.append(("thk_live", "present", ""))
print("secret leaks in evidence/log:", leaks if leaks else "NONE")

# assert the captured body is otherwise exact for text/vm/prompt
assert cbody.get("system_prompt") == ev["soul"]["content"]
assert cbody.get("text") == "WIRING PROOF TASK - do not execute."
assert "SOULWIRING-MARKER-7f3c9a" not in (bbody.get("system_prompt") or "")
print("ASSERTIONS: OK")
