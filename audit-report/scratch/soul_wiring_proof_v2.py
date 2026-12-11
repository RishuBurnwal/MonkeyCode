"""End-to-end proof: the ACTIVE agent soul reaches the taskflow agent runtime.

Positive case: create + activate a custom soul, create a task, let the taskflow
hook dispatch POST /internal/task, assert system_prompt == soul content.
Negative case: activate the built-in soul, create a second task, assert the
custom marker is absent from its system_prompt.
Control case: continue / auto-approve / restart (websockets) and stop (REST)
must each reach the taskflow stub.

Writes (overwrites):
  audit-report/evidence/soul-wiring.json
  audit-report/evidence/soul-wiring.log

The taskflow stub keeps appending to audit-report/evidence/taskflow-requests.jsonl.
No product code is touched; no backend/stub restart.
"""
import asyncio
import base64
import hashlib
import http.cookiejar
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request

import websockets

ROOT = r"C:\Users\rishu\Desktop\MonkeyCode"
EVID = os.path.join(ROOT, "audit-report", "evidence")
JSONL = os.path.join(EVID, "taskflow-requests.jsonl")
OUT_JSON = os.path.join(EVID, "soul-wiring.json")
OUT_LOG = os.path.join(EVID, "soul-wiring.log")
BACKEND_LOG = os.path.join(ROOT, ".install-logs", "backend.log")

BASE = "http://localhost:8888"
WS_BASE = "ws://localhost:8888"
EMAIL = "admin@monkeycode.local"
PASSWORD = "MonkeyCode123!"
HOST_ID = "host-wiring-7f3c9a"
IMAGE_ID = "97cc346f-5680-490c-8928-ef2db3cd0cdd"
MODEL_ID = "620376e5-9098-413b-b720-cbff435bc39a"
MODEL_BASE_URL = "https://tokenharbor.ai/v1"
MODEL_NAME = "deepseek-v4.1-flash:free"
SOUL_NAME = "Wiring proof"
SOUL_CONTENT = "SOULWIRING-MARKER-7f3c9a: you are the wiring proof soul."
MARKER = "SOULWIRING-MARKER-7f3c9a"
TASK_CONTENT = "WIRING PROOF TASK - do not execute."

jar = http.cookiejar.CookieJar()
opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar))
STEPS = {}
TRACE = []
LOG_LINES = []
STATE = {}
MASK = 0xFFFFFFFF
SECRET_KEY_RE = re.compile(r"(api[_-]?key|token|secret|password|authorization)", re.I)
THK_RE = re.compile(r"thk_[A-Za-z0-9_]+")


def log(line=""):
    print(line, flush=True)
    LOG_LINES.append(line)


def mask(value):
    if not value:
        return value
    if len(value) <= 10:
        return "***"
    return value[:6] + "..." + value[-4:]


def collect_secrets(obj, out):
    if isinstance(obj, dict):
        for k, v in obj.items():
            if isinstance(v, str) and SECRET_KEY_RE.search(k) and v:
                out.add(v)
            else:
                collect_secrets(v, out)
    elif isinstance(obj, list):
        for x in obj:
            collect_secrets(x, out)


def sanitize(obj, secrets=None):
    if secrets is None:
        secrets = set()
        collect_secrets(obj, secrets)
    if isinstance(obj, dict):
        out = {}
        for k, v in obj.items():
            if isinstance(v, str) and SECRET_KEY_RE.search(k):
                out[k] = mask(v)
            else:
                out[k] = sanitize(v, secrets)
        return out
    if isinstance(obj, list):
        return [sanitize(x, secrets) for x in obj]
    if isinstance(obj, str):
        s = THK_RE.sub(lambda m: mask(m.group(0)), obj)
        for sec in secrets:
            if sec and sec in s:
                s = s.replace(sec, mask(sec))
        return s
    return obj


def b64_text(text):
    return base64.b64encode(text.encode("utf-8")).decode("ascii")


def step(name, ok, detail):
    STEPS[name] = {"pass": bool(ok), "detail": detail}
    log("[%s] %s: %s" % ("PASS" if ok else "FAIL", name,
                         json.dumps(detail, ensure_ascii=False)[:1200]))


def request(method, path, payload=None):
    data = None
    headers = {}
    if payload is not None:
        data = json.dumps(payload).encode()
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(BASE + path, data=data, headers=headers, method=method)
    try:
        with opener.open(req, timeout=60) as resp:
            body = resp.read().decode()
            status = resp.status
    except urllib.error.HTTPError as e:
        body = e.read().decode()
        status = e.code
    try:
        parsed = json.loads(body)
    except Exception:
        parsed = body
    TRACE.append({"method": method, "path": path, "request": payload,
                  "http_status": status, "response": parsed})
    return status, parsed


def code_of(resp):
    return resp.get("code") if isinstance(resp, dict) else None


def data_of(resp):
    if isinstance(resp, dict):
        return resp.get("data") or {}
    return {}


# ---------------- captcha / login ----------------
def prng(seed, length):
    state = 2166136261
    for byte in seed.encode():
        state ^= byte
        state = (state * 16777619) & MASK
    out = []
    while len("".join(out)) < length:
        state ^= (state << 13) & MASK
        state ^= state >> 17
        state ^= (state << 5) & MASK
        state &= MASK
        out.append("%08x" % state)
    return "".join(out)[:length]


def solve_challenge():
    status, data = request("POST", "/api/v1/public/captcha/challenge", {})
    assert status in (200, 201) and isinstance(data, dict) and "token" in data, (status, data)
    token = data["token"]
    count = data["challenge"]["c"]
    size = data["challenge"]["s"]
    diff = data["challenge"]["d"]
    solutions = []
    for i in range(count):
        target = prng("%s%dd" % (token, i + 1), diff)
        salt = prng("%s%d" % (token, i + 1), size)
        n = 0
        while True:
            h = hashlib.sha256(("%s%d" % (salt, n)).encode()).hexdigest()
            if h.startswith(target):
                solutions.append(n)
                break
            n += 1
    status, redeem = request("POST", "/api/v1/public/captcha/redeem",
                             {"token": token, "solutions": solutions})
    assert redeem.get("success"), (status, redeem)
    return redeem["token"]


def login():
    captcha = solve_challenge()
    status, resp = request("POST", "/api/v1/users/password-login",
                           {"email": EMAIL, "password": PASSWORD, "captcha_token": captcha})
    ok = status == 200 and code_of(resp) == 0
    step("login", ok, {"http_status": status, "code": code_of(resp)})
    return ok


def session_cookie():
    for c in jar:
        if c.name == "monkeycode_ai_session":
            return c.value
    return None


# ---------------- jsonl ----------------
def read_jsonl():
    recs = []
    if not os.path.exists(JSONL):
        return recs
    with open(JSONL, "r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line:
                continue
            try:
                recs.append(json.loads(line))
            except Exception:
                pass
    return recs


def jsonl_len():
    return len(read_jsonl())


def rec_header(rec, name):
    return (rec.get("headers") or {}).get(name)


# ---------------- souls ----------------
def list_souls():
    status, resp = request("GET", "/api/v1/users/agent-souls")
    return status, resp, data_of(resp).get("souls") or []


def ensure_custom_soul():
    # remove leftovers from earlier attempts
    status, resp, souls = list_souls()
    for s in souls:
        if s.get("name") == SOUL_NAME and not s.get("is_system"):
            request("DELETE", "/api/v1/users/agent-souls/%s" % s.get("id"), {})
    status, resp = request("POST", "/api/v1/users/agent-souls",
                           {"name": SOUL_NAME, "content": SOUL_CONTENT})
    souls = data_of(resp).get("souls") or []
    soul = next((s for s in souls if s.get("name") == SOUL_NAME), None)
    ok = (status == 200 and code_of(resp) == 0 and soul is not None
          and soul.get("content") == SOUL_CONTENT)
    step("soul.create", ok, {"http_status": status, "code": code_of(resp),
                             "id": soul.get("id") if soul else None,
                             "content": soul.get("content") if soul else None})
    if not soul:
        return None
    sid = soul["id"]
    status, resp = request("POST", "/api/v1/users/agent-souls/%s/activate" % sid, {})
    souls = data_of(resp).get("souls") or []
    active = [s for s in souls if s.get("is_default")]
    ok = (status == 200 and code_of(resp) == 0 and len(active) == 1
          and active[0].get("id") == sid)
    step("soul.activate_custom", ok, {"http_status": status, "code": code_of(resp),
                                      "active_count": len(active),
                                      "active_name": active[0].get("name") if active else None,
                                      "active_id": active[0].get("id") if active else None})
    # confirm via a fresh GET
    status, resp, souls = list_souls()
    active = [s for s in souls if s.get("is_default")]
    ok = (len(active) == 1 and active[0].get("id") == sid
          and active[0].get("name") == SOUL_NAME
          and active[0].get("content") == SOUL_CONTENT)
    step("soul.confirm_only_active_custom", ok, {
        "code": code_of(resp),
        "active": [{"id": s.get("id"), "name": s.get("name"),
                    "is_system": s.get("is_system"), "content": s.get("content")} for s in active],
    })
    return sid


def activate_builtin_soul():
    status, resp, souls = list_souls()
    builtin = next((s for s in souls if s.get("is_system")), None)
    if not builtin:
        step("soul.activate_builtin", False, {"error": "no built-in soul in list"})
        return None
    sid = builtin["id"]
    status, resp = request("POST", "/api/v1/users/agent-souls/%s/activate" % sid, {})
    souls2 = data_of(resp).get("souls") or []
    active = [s for s in souls2 if s.get("is_default")]
    ok = (status == 200 and code_of(resp) == 0 and len(active) == 1
          and active[0].get("id") == sid and active[0].get("is_system"))
    step("soul.activate_builtin", ok, {"http_status": status, "code": code_of(resp),
                                       "builtin_id": sid, "builtin_name": builtin.get("name"),
                                       "active": [{"id": s.get("id"), "name": s.get("name"),
                                                   "is_system": s.get("is_system")} for s in active]})
    return sid


# ---------------- tasks ----------------
def list_tasks():
    status, resp = request("GET", "/api/v1/users/tasks?page=1&size=100")
    tasks = data_of(resp).get("tasks") or []
    return status, resp, tasks


def create_task(label):
    payload = {
        "content": TASK_CONTENT,
        "host_id": HOST_ID,
        "image_id": IMAGE_ID,
        "model_id": MODEL_ID,
        "cli_name": "opencode",
        "repo": {"repo_url": "", "repo_filename": "", "branch": ""},
        "resource": {"core": 1, "memory": 1073741824, "life": 3600},
        "extra": {},
        "task_type": "develop",
        "sub_type": "execute_task",
    }
    status, resp = request("POST", "/api/v1/users/tasks", payload)
    d = data_of(resp)
    task_id = d.get("id")
    vm = d.get("virtualmachine") or {}
    vm_id = vm.get("id")
    ok = status == 200 and code_of(resp) == 0 and bool(task_id)
    detail = {"http_status": status, "code": code_of(resp), "task_id": task_id,
              "vm_id": vm_id, "response": resp if not ok else "ok"}
    step("task.create.%s" % label, ok, detail)
    if not ok and isinstance(resp, dict):
        msg = resp.get("message") or ""
        m = re.search(r"trace_id:\s*([0-9a-fA-F]+)", msg)
        if m:
            detail["trace_id"] = m.group(1)
            detail["backend_log_matches"] = backend_log_matches(m.group(1))
    return {"task_id": task_id, "vm_id": vm_id, "request": payload,
            "response": resp, "ok": ok}


def backend_log_matches(trace_id):
    hits = []
    try:
        with open(BACKEND_LOG, "r", encoding="utf-8", errors="replace") as f:
            for line in f:
                if trace_id in line:
                    hits.append(line.rstrip("\r\n")[:1500])
    except Exception as e:
        hits.append("log read error: %r" % (e,))
    return hits


def resolve_vm_id(task, since):
    if task.get("vm_id"):
        return task["vm_id"]
    tid = task.get("task_id")
    if not tid:
        return None
    for r in reversed(read_jsonl()[since:]):
        b = r.get("body")
        if r.get("method") == "POST" and r.get("path") == "/internal/vm" and isinstance(b, dict):
            if str(b.get("task_id", "")).lower() == tid.lower():
                return b.get("id")
    return None


def trigger_vm_ready(vm_id, label):
    status, resp = request("POST", "/internal/vm-ready", {"id": vm_id})
    ok = status == 200 and code_of(resp) == 0
    step("vm_ready.%s" % label, ok, {"http_status": status, "code": code_of(resp),
                                     "vm_id": vm_id})
    return ok


def find_internal_task(task_id, since):
    recs = read_jsonl()
    for r in reversed(recs[since:]):
        if r.get("method") == "POST" and r.get("path") == "/internal/task":
            b = r.get("body")
            if isinstance(b, dict) and str(b.get("id", "")).lower() == str(task_id).lower():
                return r
    return None


def wait_internal_task(task_id, since, timeout=25):
    deadline = time.time() + timeout
    while time.time() < deadline:
        rec = find_internal_task(task_id, since)
        if rec:
            return rec
        time.sleep(0.5)
    return None


def task_info(task_id):
    status, resp = request("GET", "/api/v1/users/tasks/%s" % task_id)
    d = data_of(resp)
    return status, resp, {"id": d.get("id"), "status": d.get("status"),
                          "content": d.get("content")}


def capture_internal_task(rec):
    if not rec:
        return None
    body = rec.get("body") or {}
    return {
        "ts": rec.get("ts"),
        "method": rec.get("method"),
        "path": rec.get("path"),
        "headers": sanitize(rec.get("headers") or {}),
        "request_id": rec_header(rec, "X-Taskflow-Request-Id"),
        "body_raw_len": rec.get("body_raw_len"),
        "body": sanitize(body),
    }


# ---------------- chat control ----------------
async def _drain(ws, timeout=1.0, max_frames=6):
    frames = []
    deadline = time.time() + timeout
    while len(frames) < max_frames and time.time() < deadline:
        try:
            frame = await asyncio.wait_for(ws.recv(), timeout=max(0.1, deadline - time.time()))
            frames.append(frame)
        except asyncio.TimeoutError:
            break
        except Exception as e:
            frames.append("recv error: %r" % (e,))
            break
    return frames


async def stream_session(task_id, cookie):
    # mode=attach: the same stream route. mode=new starts a taskflow task-live
    # subscription whose dial the HTTP-only stub rejects (HTTP 200 vs 101); that
    # rejection cancels the request context before Continue is dispatched.
    # attach mode runs attachStream in a goroutine (no cancel) and sends the
    # same Continue / auto-approve / cancel handler messages.
    url = "%s/api/v1/users/tasks/stream?id=%s&mode=attach" % (WS_BASE, task_id)
    out = []
    try:
        async with websockets.connect(
            url,
            additional_headers={"Cookie": "monkeycode_ai_session=%s" % cookie},
            open_timeout=20, proxy=None, max_size=None,
        ) as ws:
            msgs = [
                ("continue", {"type": "user-input",
                              "data": b64_text(json.dumps({
                                  "content": b64_text("continue the wiring proof"),
                                  "attachments": [],
                              }))}),
                ("auto-approve", {"type": "auto-approve"}),
                ("cancel", {"type": "user-cancel"}),
            ]
            for name, msg in msgs:
                await ws.send(json.dumps(msg))
                await asyncio.sleep(2.0)
                frames = await _drain(ws, timeout=0.8)
                out.append({"sent": name, "payload": msg, "received_count": len(frames),
                            "received_sample": [f[:400] if isinstance(f, str) else f
                                                for f in frames[:2]]})
    except Exception as e:
        out.append({"error": "%s: %s" % (type(e).__name__, e)})
    return out


async def control_restart(task_id, cookie):
    url = "%s/api/v1/users/tasks/control?id=%s" % (WS_BASE, task_id)
    out = []
    try:
        async with websockets.connect(
            url,
            additional_headers={"Cookie": "monkeycode_ai_session=%s" % cookie},
            open_timeout=20, proxy=None, max_size=None,
        ) as ws:
            request_id = "wiring-restart-%d" % int(time.time())
            msg = {"type": "call", "kind": "restart",
                   "data": b64_text(json.dumps({
                       "request_id": request_id,
                       "id": task_id,
                       "load_session": False,
                   }))}
            await ws.send(json.dumps(msg))
            frames = await _drain(ws, timeout=8.0, max_frames=3)
            out.append({"sent": "restart", "payload": msg, "request_id": request_id,
                        "received_count": len(frames),
                        "received_sample": [f[:600] if isinstance(f, str) else f
                                            for f in frames[:2]]})
    except Exception as e:
        out.append({"error": "%s: %s" % (type(e).__name__, e)})
    return out


def new_records(since):
    return read_jsonl()[since:]


def wait_record(since, predicate, timeout=12):
    deadline = time.time() + timeout
    while time.time() < deadline:
        for rec in reversed(new_records(since)):
            if predicate(rec):
                return rec
        time.sleep(0.4)
    return None


def is_task_call(rec, path, task_id, vm_id=None):
    if rec.get("method") != "POST" or rec.get("path") != path:
        return False
    b = rec.get("body") or {}
    if not isinstance(b, dict):
        return False
    ids = set()
    if isinstance(b.get("task"), dict):
        ids.add(str(b["task"].get("id", "")).lower())
    if isinstance(b.get("id"), str):
        ids.add(b["id"].lower())
    if task_id and task_id.lower() in ids:
        return True
    if vm_id:
        vm = b.get("virtualmachine") or b.get("vm") or {}
        if isinstance(vm, dict) and str(vm.get("id", "")).lower() == vm_id.lower():
            return True
    return False


def is_stop_call(rec, vm_id):
    if rec.get("path") in ("/internal/task/stop",):
        return True
    path = rec.get("path") or ""
    if path.startswith("/internal/vm") and rec.get("method") in ("DELETE", "POST", "PUT"):
        body = rec.get("body") or {}
        q = rec.get("query") or {}
        env_id = "env-" + vm_id
        hay = []
        if isinstance(body, dict):
            hay.extend([body.get("id"), body.get("environment_id")])
        for v in (q or {}).values():
            if isinstance(v, list):
                hay.extend(v)
        hay = [str(x) for x in hay if x]
        return vm_id in hay or env_id in hay
    return False


def control_record_detail(rec=None):
    if not rec:
        return None
    return {
        "method": rec.get("method"),
        "path": rec.get("path"),
        "query": sanitize(rec.get("query") or {}),
        "body": sanitize(rec.get("body")),
        "request_id": rec_header(rec, "X-Taskflow-Request-Id"),
        "target_id": rec_header(rec, "X-Taskflow-Target-Id"),
        "capability": rec_header(rec, "X-Taskflow-Capability"),
        "ts": rec.get("ts"),
    }


# ---------------- main ----------------
def main():
    log("=" * 78)
    log("MonkeyCode active-soul -> taskflow runtime wiring proof (positive + negative)")
    log("time=%s  base=%s  taskflow_stub=127.0.0.1:7000" % (time.strftime("%Y-%m-%d %H:%M:%S"), BASE))
    log("=" * 78)
    os.makedirs(EVID, exist_ok=True)

    start_records = jsonl_len()
    log("jsonl records at start: %d" % start_records)
    STATE["jsonl_start"] = start_records

    try:
        run()
    except Exception as e:
        import traceback
        traceback.print_exc()
        step("driver.exception", False, {"error": "%s: %s" % (type(e).__name__, e)})
    finally:
        finalize()


def run():
    if not login():
        return
    st = STATE

    status, resp, tasks = list_tasks()
    st["tasks_before"] = {"http_status": status, "code": code_of(resp),
                          "count": len(tasks),
                          "statuses": sorted({t.get("status") for t in tasks})}
    step("preflight.task_list", status == 200 and code_of(resp) == 0, st["tasks_before"])
    st["jsonl_start"] = jsonl_len()

    soul_id = ensure_custom_soul()
    st["soul_id"] = soul_id
    if not soul_id:
        return

    # ---------- positive case ----------
    t1_start = jsonl_len()
    t1 = create_task("custom_soul")
    st["task_custom_soul"] = t1
    if not t1["ok"]:
        return
    vm1 = resolve_vm_id(t1, t1_start)
    t1["vm_id_resolved"] = vm1
    st["vm_custom_soul"] = vm1
    step("task.vm_id.custom_soul", bool(vm1), {"vm_id": vm1, "task_id": t1["task_id"]})
    if not vm1:
        return

    trigger_vm_ready(vm1, "custom_soul")
    status, resp, info = task_info(t1["task_id"])
    step("task.status_after_vm_ready.custom_soul",
         status == 200 and code_of(resp) == 0 and info.get("status") == "processing",
         {"http_status": status, "code": code_of(resp), "task": info})

    rec1 = wait_internal_task(t1["task_id"], t1_start)
    cap1 = capture_internal_task(rec1)
    st["internal_task_custom_soul"] = cap1
    body1 = (rec1 or {}).get("body") or {}
    sp1 = body1.get("system_prompt")
    llm1 = body1.get("llm") or {}
    ok_rec = rec1 is not None
    ok_sp = sp1 == SOUL_CONTENT and MARKER in (sp1 or "")
    ok_text = body1.get("text") == TASK_CONTENT
    ok_vm = str(body1.get("vm_id", "")).lower() == vm1.lower()
    st["assertions_custom_soul"] = {
        "captured": ok_rec,
        "system_prompt_exact_match": ok_sp,
        "system_prompt": sp1 if sp1 is not None else "<absent>",
        "expected_system_prompt": SOUL_CONTENT,
        "marker_present": MARKER in (sp1 or ""),
        "text": body1.get("text"),
        "text_equals_task_content": ok_text,
        "vm_id_in_body": body1.get("vm_id"),
        "vm_id_matches": ok_vm,
        "llm": {"base_url": llm1.get("base_url"), "model": llm1.get("model"),
                "api_type": llm1.get("api_type"),
                "api_key": mask(llm1.get("api_key") or ""),
                "api_key_present": bool(llm1.get("api_key"))},
    }
    step("taskflow.internal_task.custom_soul",
         ok_rec and ok_sp and ok_text and ok_vm,
         {"system_prompt": sp1 if sp1 is not None else "<absent>",
          "exact_match": ok_sp, "marker_present": MARKER in (sp1 or ""),
          "text": body1.get("text"), "text_matches": ok_text,
          "vm_id": body1.get("vm_id"), "vm_id_matches": ok_vm,
          "llm": st["assertions_custom_soul"]["llm"],
          "request_id": rec_header(rec1, "X-Taskflow-Request-Id") if rec1 else None})
    log("--- custom-soul task system_prompt verbatim (len=%d) ---" % len(sp1 or ""))
    log(sp1 if sp1 is not None else "<absent>")
    log("--- end ---")

    # ---------- controls (on task 1) ----------
    cookie = session_cookie()
    controls = {}
    c0 = jsonl_len()
    controls["stream"] = asyncio.run(stream_session(t1["task_id"], cookie)) if cookie else [{"error": "no cookie"}]
    rec_continue = wait_record(c0, lambda r: is_task_call(r, "/internal/task/continue", t1["task_id"], vm1))
    controls["continue"] = control_record_detail(rec_continue)
    step("control.continue", rec_continue is not None, controls["continue"])

    rec_auto = wait_record(c0, lambda r: is_task_call(r, "/internal/task/auto-approve", t1["task_id"], vm1))
    controls["auto_approve"] = control_record_detail(rec_auto)
    step("control.auto_approve", rec_auto is not None, controls["auto_approve"])

    c1 = jsonl_len()
    controls["control_ws"] = asyncio.run(control_restart(t1["task_id"], cookie)) if cookie else [{"error": "no cookie"}]
    rec_restart = wait_record(c1, lambda r: is_task_call(r, "/internal/task/restart", t1["task_id"], vm1))
    controls["restart"] = control_record_detail(rec_restart)
    step("control.restart", rec_restart is not None, controls["restart"])

    rec_cancel = wait_record(c0, lambda r: is_task_call(r, "/internal/task/cancel", t1["task_id"], vm1))
    controls["cancel"] = control_record_detail(rec_cancel)

    c2 = jsonl_len()
    st_status, st_resp = request("PUT", "/api/v1/users/tasks/stop", {"id": t1["task_id"]})
    rec_stop = wait_record(c2, lambda r: is_stop_call(r, vm1))
    controls["stop"] = {
        "http_status": st_status, "code": code_of(st_resp),
        "note": "TaskUsecase.Stop updates DB + recycles the VM; TaskManager().Stop is not wired, "
                "so the taskflow call is VM recycle (DELETE /internal/vm or /internal/vm/hibernate).",
        "taskflow_call": control_record_detail(rec_stop),
    }
    step("control.stop", st_status == 200 and code_of(st_resp) == 0 and rec_stop is not None,
         controls["stop"])
    st["chat_control"] = controls

    # ---------- negative case (built-in soul) ----------
    builtin_id = activate_builtin_soul()
    st["builtin_soul_id"] = builtin_id
    if builtin_id:
        status, resp, souls = list_souls()
        active = [s for s in souls if s.get("is_default")]
        step("soul.confirm_only_active_builtin",
             len(active) == 1 and active[0].get("id") == builtin_id and active[0].get("is_system"),
             {"active": [{"id": s.get("id"), "name": s.get("name"),
                          "is_system": s.get("is_system")} for s in active]})

    st_g, resp_g = request("GET", "/api/v1/users/agent-settings")
    gd = data_of(resp_g)
    st["agent_settings"] = {"http_status": st_g, "code": code_of(resp_g),
                            "system_prompt": gd.get("system_prompt"),
                            "default_system_prompt_len": len(gd.get("default_system_prompt") or "")}

    t2_start = jsonl_len()
    t2 = create_task("builtin_soul")
    st["task_builtin_soul"] = t2
    if t2["ok"]:
        vm2 = resolve_vm_id(t2, t2_start)
        t2["vm_id_resolved"] = vm2
        st["vm_builtin_soul"] = vm2
        step("task.vm_id.builtin_soul", bool(vm2), {"vm_id": vm2, "task_id": t2["task_id"]})
        if vm2:
            trigger_vm_ready(vm2, "builtin_soul")
            status, resp, info = task_info(t2["task_id"])
            step("task.status_after_vm_ready.builtin_soul",
                 status == 200 and code_of(resp) == 0 and info.get("status") == "processing",
                 {"http_status": status, "code": code_of(resp), "task": info})
            rec2 = wait_internal_task(t2["task_id"], t2_start)
            cap2 = capture_internal_task(rec2)
            st["internal_task_builtin_soul"] = cap2
            body2 = (rec2 or {}).get("body") or {}
            sp2 = body2.get("system_prompt")
            llm2 = body2.get("llm") or {}
            marker_absent = MARKER not in (sp2 or "")
            st["assertions_builtin_soul"] = {
                "captured": rec2 is not None,
                "system_prompt_present": sp2 is not None,
                "system_prompt_len": len(sp2 or ""),
                "system_prompt": sp2 if sp2 is not None else "<absent>",
                "marker_present": not marker_absent,
                "marker_absent": marker_absent,
                "text": body2.get("text"),
                "text_equals_task_content": body2.get("text") == TASK_CONTENT,
                "vm_id_in_body": body2.get("vm_id"),
                "llm": {"base_url": llm2.get("base_url"), "model": llm2.get("model"),
                        "api_type": llm2.get("api_type"),
                        "api_key": mask(llm2.get("api_key") or ""),
                        "api_key_present": bool(llm2.get("api_key"))},
            }
            step("taskflow.internal_task.builtin_soul",
                 rec2 is not None and marker_absent,
                 {"system_prompt": sp2 if sp2 is not None else "<absent>",
                  "system_prompt_len": len(sp2 or ""),
                  "marker_present": not marker_absent,
                  "text": body2.get("text"),
                  "llm": st["assertions_builtin_soul"]["llm"],
                  "request_id": rec_header(rec2, "X-Taskflow-Request-Id") if rec2 else None})
            log("--- built-in task system_prompt verbatim (len=%d) ---" % len(sp2 or ""))
            log(sp2 if sp2 is not None else "<absent>")
            log("--- end ---")

            # stop task 2 as cleanup (also proves stop path again on a fresh vm)
            c3 = jsonl_len()
            s2s, s2r = request("PUT", "/api/v1/users/tasks/stop", {"id": t2["task_id"]})
            rec_stop2 = wait_record(c3, lambda r: is_stop_call(r, vm2))
            st["stop_builtin_task"] = {"http_status": s2s, "code": code_of(s2r),
                                       "taskflow_call": control_record_detail(rec_stop2)}

    # ---------- cleanup ----------
    cleanup = {}
    status, resp, souls = list_souls()
    target = next((s for s in souls if s.get("name") == SOUL_NAME and not s.get("is_system")), None)
    if target:
        status, resp = request("DELETE", "/api/v1/users/agent-souls/%s" % target["id"], {})
        souls = data_of(resp).get("souls") or []
        remaining = [s for s in souls if s.get("id") == target["id"]]
        cleanup = {"deleted_id": target["id"], "http_status": status,
                   "code": code_of(resp), "still_present": bool(remaining)}
        step("soul.cleanup", status == 200 and code_of(resp) == 0 and not remaining, cleanup)
    else:
        cleanup = {"deleted_id": None, "note": "custom soul not present"}
        step("soul.cleanup", False, cleanup)

    status, resp, souls = list_souls()
    st["souls_remaining"] = [
        {"id": s.get("id"), "name": s.get("name"), "is_system": s.get("is_system"),
         "is_default": s.get("is_default"), "content_len": len(s.get("content") or "")}
        for s in souls
    ]
    st["soul_cleanup"] = cleanup
    step("souls.remaining", True, {"souls": st["souls_remaining"]})

    status, resp, tasks = list_tasks()
    st["tasks_after"] = {
        "http_status": status, "code": code_of(resp), "count": len(tasks),
        "items": [{"id": t.get("id"), "status": t.get("status"),
                   "created_at": t.get("created_at")} for t in tasks[:10]],
    }
    step("tasks.final_state", True, st["tasks_after"])


def finalize():
    result = {
        "feature": "active agent soul reaches taskflow agent runtime (taskflow request capture)",
        "generated_at": time.strftime("%Y-%m-%d %H:%M:%S"),
        "base_url": BASE,
        "taskflow_stub": "127.0.0.1:7000",
        "soul": {"name": SOUL_NAME, "content": SOUL_CONTENT,
                 "id_created_then_deleted": STATE.get("soul_id")},
        "host": {"id": HOST_ID, "user_id": "600759c1-ae80-41af-adab-efda8fb74ec4"},
        "image_id": IMAGE_ID,
        "model": {"id": MODEL_ID, "base_url": MODEL_BASE_URL, "model": MODEL_NAME},
        "task_content": TASK_CONTENT,
        "jsonl_start_record_index": STATE.get("jsonl_start"),
        "custom_soul_task": {
            "task_id": (STATE.get("task_custom_soul") or {}).get("task_id"),
            "vm_id": STATE.get("vm_custom_soul"),
            "request": (STATE.get("task_custom_soul") or {}).get("request"),
            "response": (STATE.get("task_custom_soul") or {}).get("response"),
            "internal_task_capture": STATE.get("internal_task_custom_soul"),
            "assertions": STATE.get("assertions_custom_soul"),
        },
        "builtin_soul_task": {
            "task_id": (STATE.get("task_builtin_soul") or {}).get("task_id"),
            "vm_id": STATE.get("vm_builtin_soul"),
            "request": (STATE.get("task_builtin_soul") or {}).get("request"),
            "response": (STATE.get("task_builtin_soul") or {}).get("response"),
            "internal_task_capture": STATE.get("internal_task_builtin_soul"),
            "assertions": STATE.get("assertions_builtin_soul"),
            "stop": STATE.get("stop_builtin_task"),
        },
        "chat_control": STATE.get("chat_control"),
        "agent_settings_during_negative_case": STATE.get("agent_settings"),
        "soul_cleanup": STATE.get("soul_cleanup"),
        "souls_remaining": STATE.get("souls_remaining"),
        "tasks_before": STATE.get("tasks_before"),
        "tasks_after": STATE.get("tasks_after"),
        "steps": STEPS,
        "overall_pass": bool(STEPS) and all(v.get("pass") for v in STEPS.values()),
    }
    with open(OUT_JSON, "w", encoding="utf-8") as f:
        json.dump(result, f, indent=2, ensure_ascii=False)

    log("")
    log("================ STEPS ================")
    for k, v in STEPS.items():
        log("  [%s] %s" % ("PASS" if v["pass"] else "FAIL", k))
    log("OVERALL: %s" % ("PASS" if result["overall_pass"] else "FAIL"))
    with open(OUT_LOG, "w", encoding="utf-8") as f:
        f.write("\n".join(LOG_LINES) + "\n")
    log("evidence -> %s" % OUT_JSON)


if __name__ == "__main__":
    main()
    sys.exit(0)
