"""End-to-end proof that the active agent soul reaches the taskflow agent runtime.

Steps performed against the already-running backend (http://localhost:8888)
with a local taskflow stub on 127.0.0.1:7000 capturing every outbound request.

Writes:
  audit-report/evidence/soul-wiring.json
  audit-report/evidence/soul-wiring.log
(the stub itself appends to audit-report/evidence/taskflow-requests.jsonl)
"""
import asyncio
import base64
import hashlib
import http.cookiejar
import json
import os
import sys
import time
import urllib.error
import urllib.request
import uuid

import websockets

ROOT = r"C:\Users\rishu\Desktop\MonkeyCode"
EVID = os.path.join(ROOT, "audit-report", "evidence")
JSONL = os.path.join(EVID, "taskflow-requests.jsonl")
OUT_JSON = os.path.join(EVID, "soul-wiring.json")
OUT_LOG = os.path.join(EVID, "soul-wiring.log")
SQL_FILE = os.path.join(ROOT, "audit-report", "scratch", "seed_host.sql")

BASE = "http://localhost:8888"
WS_BASE = "ws://localhost:8888"
EMAIL = "admin@monkeycode.local"
PASSWORD = "MonkeyCode123!"
HOST_ID = "host-wiring-7f3c9a"
SOUL_NAME = "Wiring proof"
SOUL_CONTENT = "SOULWIRING-MARKER-7f3c9a: you are the wiring proof soul."
MODEL_BASE_URL = "https://tokenharbor.ai/v1"
MODEL_API_KEY = os.environ.get("TOKEN_HARBOR_KEY", "")
MODEL_NAME = "deepseek-v4.1-flash:free"

jar = http.cookiejar.CookieJar()
opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar))
TRACE = []
LOG_LINES = []
STEPS = {}
MASK = 0xFFFFFFFF


def log(line=""):
    print(line, flush=True)
    LOG_LINES.append(line)


def mask(secret):
    if not secret:
        return secret
    return secret[:8] + "..." + secret[-4:] if len(secret) > 14 else "***"


def step(name, ok, detail):
    STEPS[name] = {"pass": bool(ok), "detail": detail}
    log(f"[{'PASS' if ok else 'FAIL'}] {name}: {json.dumps(detail, ensure_ascii=False)[:600]}")


def request(method, path, payload=None):
    data = None
    headers = {}
    if payload is not None:
        data = json.dumps(payload).encode()
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(BASE + path, data=data, headers=headers, method=method)
    try:
        with opener.open(req, timeout=30) as resp:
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
        out.append(f"{state:08x}")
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
        b = f"{token}{i + 1}d"
        target = prng(b, diff)
        salt = prng(f"{token}{i + 1}", size)
        n = 0
        while True:
            h = hashlib.sha256(f"{salt}{n}".encode()).hexdigest()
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


def data_of(resp):
    if isinstance(resp, dict):
        return resp.get("data") or {}
    return {}


# ---------------- image ----------------
def ensure_image():
    status, resp = request("GET", "/api/v1/users/images?limit=100")
    images = data_of(resp).get("images") or []
    if images:
        img = images[0]
        step("image.ensure", True, {"reused": True, "id": img.get("id"), "name": img.get("name")})
        return img.get("id")
    status, resp = request("POST", "/api/v1/users/images",
                           {"image_name": "wiring-proof-image", "remark": "soul wiring proof"})
    d = data_of(resp)
    ok = status == 200 and code_of(resp) == 0
    step("image.ensure", ok, {"created": True, "http_status": status, "code": code_of(resp), "id": d.get("id")})
    return d.get("id")


# ---------------- model ----------------
def ensure_model():
    status, resp = request("GET", "/api/v1/users/models?limit=100")
    models = data_of(resp).get("models") or []
    for m in models:
        if m.get("base_url") == MODEL_BASE_URL or m.get("model") == MODEL_NAME:
            step("model.ensure", True, {"reused": True, "id": m.get("id"),
                                        "base_url": m.get("base_url"), "model": m.get("model")})
            return m.get("id")
    payload = {
        "provider": "openai",
        "api_key": MODEL_API_KEY,
        "base_url": MODEL_BASE_URL,
        "model": MODEL_NAME,
        "remark": "Token Harbor (soul wiring proof)",
        "is_default": True,
        "interface_type": "openai_chat",
    }
    status, resp = request("POST", "/api/v1/users/models", payload)
    d = data_of(resp)
    ok = status == 200 and code_of(resp) == 0
    step("model.ensure", ok, {"created": True, "http_status": status, "code": code_of(resp),
                              "id": d.get("id"), "base_url": MODEL_BASE_URL, "model": MODEL_NAME,
                              "api_key_masked": mask(MODEL_API_KEY), "message": resp.get("message") if isinstance(resp, dict) else None})
    return d.get("id")


# ---------------- soul ----------------
def souls_list():
    status, resp = request("GET", "/api/v1/users/agent-souls")
    return data_of(resp).get("souls") or []


def ensure_soul():
    # delete any pre-existing non-system soul with the same name
    for s in souls_list():
        if s.get("name") == SOUL_NAME and not s.get("is_system"):
            request("DELETE", f"/api/v1/users/agent-souls/{s.get('id')}", {})
    status, resp = request("POST", "/api/v1/users/agent-souls",
                           {"name": SOUL_NAME, "content": SOUL_CONTENT})
    d = data_of(resp)
    souls = d.get("souls") or []
    soul = next((s for s in souls if s.get("name") == SOUL_NAME), None)
    ok_create = status == 200 and code_of(resp) == 0 and soul is not None and soul.get("content") == SOUL_CONTENT
    step("soul.create", ok_create, {"http_status": status, "code": code_of(resp),
                                    "id": soul.get("id") if soul else None,
                                    "content": soul.get("content") if soul else None})
    if not soul:
        return None
    sid = soul["id"]
    status, resp = request("POST", f"/api/v1/users/agent-souls/{sid}/activate", {})
    souls = data_of(resp).get("souls") or []
    active = [s for s in souls if s.get("is_default")]
    ok_act = (status == 200 and code_of(resp) == 0 and len(active) == 1
              and active[0].get("id") == sid)
    step("soul.activate", ok_act, {"http_status": status, "code": code_of(resp),
                                   "active_count": len(active),
                                   "active_name": active[0].get("name") if active else None,
                                   "active_id": active[0].get("id") if active else None})
    # confirm
    status, resp = request("GET", "/api/v1/users/agent-souls")
    souls = data_of(resp).get("souls") or []
    active = [s for s in souls if s.get("is_default")]
    ok_conf = len(active) == 1 and active[0].get("id") == sid and active[0].get("name") == SOUL_NAME
    step("soul.confirm_only_active", ok_conf, {
        "code": code_of(resp),
        "active": [{"id": s.get("id"), "name": s.get("name"), "content": s.get("content")} for s in active],
    })
    return sid


# ---------------- task create ----------------
def create_task(image_id, model_id):
    payload = {
        "content": "WIRING PROOF TASK - do not execute.",
        "host_id": HOST_ID,
        "image_id": image_id,
        "model_id": model_id,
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
    ok = status == 200 and code_of(resp) == 0 and bool(task_id)
    step("task.create", ok, {"http_status": status, "code": code_of(resp),
                             "task_id": task_id, "vm_id": vm.get("id"),
                             "response": resp if not ok else "ok"})
    return task_id, payload, resp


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


def vm_id_for_task(task_id):
    recs = read_jsonl()
    for r in reversed(recs):
        if r.get("method") == "POST" and r.get("path") == "/internal/vm":
            b = r.get("body") or {}
            if isinstance(b, dict) and str(b.get("task_id", "")).lower() == str(task_id).lower():
                return b.get("id")
    return None


def trigger_vm_ready(vm_id, task_id):
    """Call the orchestrator's vm-ready callback so the task transitions to
    processing, which is what dispatches POST /internal/task from MonkeyCode."""
    status, resp = request("POST", "/internal/vm-ready", {"id": vm_id})
    step("backend.vm_ready", status == 200 and code_of(resp) == 0,
         {"http_status": status, "code": code_of(resp), "vm_id": vm_id, "task_id": task_id})
    # poll for the taskflow dispatch
    deadline = time.time() + 15
    rec = None
    while time.time() < deadline:
        rec, _ = find_internal_task(task_id)
        if rec:
            break
        time.sleep(0.5)
    return rec


def find_internal_task(task_id):
    recs = read_jsonl()
    matches = [r for r in recs if r.get("method") == "POST" and r.get("path") == "/internal/task"]
    if not matches:
        return None, len(recs)
    if task_id:
        for r in reversed(matches):
            b = r.get("body") or {}
            if isinstance(b, dict) and str(b.get("id", "")).lower() == task_id.lower():
                return r, len(recs)
    return matches[-1], len(recs)


# ---------------- websocket control ----------------
async def ws_stream_send(task_id, cookie, messages, wait_each=0.8):
    url = f"{WS_BASE}/api/v1/users/tasks/stream?id={task_id}&mode=new"
    results = []
    try:
        async with websockets.connect(url, additional_headers={"Cookie": f"monkeycode_ai_session={cookie}"},
                                      open_timeout=15, max_size=None) as ws:
            for msg in messages:
                await ws.send(json.dumps(msg))
                await asyncio.sleep(wait_each)
                results.append({"sent": msg})
    except Exception as e:
        results.append({"error": f"{type(e).__name__}: {e}"})
    return results


async def ws_control_send(task_id, cookie, messages, wait_each=1.0):
    url = f"{WS_BASE}/api/v1/users/tasks/control?id={task_id}"
    results = []
    try:
        async with websockets.connect(url, additional_headers={"Cookie": f"monkeycode_ai_session={cookie}"},
                                      open_timeout=15, max_size=None) as ws:
            for msg in messages:
                await ws.send(json.dumps(msg))
                await asyncio.sleep(wait_each)
                received = []
                try:
                    # drain any immediately available frames
                    while True:
                        frame = await asyncio.wait_for(ws.recv(), timeout=1.5)
                        received.append(frame)
                        if len(received) >= 3:
                            break
                except asyncio.TimeoutError:
                    pass
                results.append({"sent": msg, "received_count": len(received),
                                "received_sample": received[:2]})
    except Exception as e:
        results.append({"error": f"{type(e).__name__}: {e}"})
    return results


def count_path(path):
    return [r for r in read_jsonl() if r.get("path") == path]


def main():
    log("=" * 70)
    log("MonkeyCode soul -> taskflow wiring proof")
    log(f"time={time.strftime('%Y-%m-%d %H:%M:%S')}  base={BASE}  taskflow=127.0.0.1:7000")
    log("=" * 70)
    os.makedirs(EVID, exist_ok=True)

    if not login():
        finalize(None)
        return 1

    status, resp = request("GET", "/api/v1/users/status")
    d = data_of(resp)
    user = d.get("user") or d if isinstance(d, dict) else {}
    if not isinstance(user, dict):
        user = {}
    uid = user.get("id") or d.get("id")
    step("whoami", status == 200 and code_of(resp) == 0, {
        "http_status": status, "code": code_of(resp),
        "user_id": uid, "email": user.get("email"), "role": user.get("role"),
    })

    image_id = ensure_image()
    model_id = ensure_model()
    soul_id = ensure_soul()

    if not (image_id and model_id):
        log("cannot continue without image/model")
        finalize(soul_id)
        return 1

    task_id, task_payload, task_resp = create_task(image_id, model_id)

    # Trigger the processing transition (what the real orchestrator does via
    # /internal/vm-ready) so the task-create hook dispatches to taskflow.
    if task_id:
        vm_id = (data_of(task_resp).get("virtualmachine") or {}).get("id") or vm_id_for_task(task_id)
        step("task.vm_id", bool(vm_id), {"vm_id": vm_id, "task_id": task_id})
        if vm_id:
            trigger_vm_ready(vm_id, task_id)

    # ---- assert /internal/task body ----
    rec, nrecs = find_internal_task(task_id)
    capture = None
    if rec:
        body = rec.get("body") or {}
        sp = body.get("system_prompt")
        llm = body.get("llm") or {}
        capture = {
            "path": rec.get("path"),
            "request_headers": rec.get("headers"),
            "body": body,
        }
        ok = (sp == SOUL_CONTENT and "SOULWIRING-MARKER-7f3c9a" in (sp or ""))
        step("taskflow.internal_task.system_prompt", ok, {
            "captured_system_prompt": sp,
            "expected_system_prompt": SOUL_CONTENT,
            "exact_match": sp == SOUL_CONTENT,
            "marker_present": "SOULWIRING-MARKER-7f3c9a" in (sp or ""),
            "llm": {"base_url": llm.get("base_url"), "model": llm.get("model"),
                    "api_key_present": bool(llm.get("api_key"))},
        })
    else:
        step("taskflow.internal_task.system_prompt", False,
             {"error": "no POST /internal/task captured", "jsonl_records": nrecs})

    # ---- chat control ----
    cookie = session_cookie()
    control = {}
    if task_id and cookie:
        b64 = base64.b64encode(b"continue the wiring proof").decode()
        # Continue + cancel + auto-approve via the task stream websocket.
        stream_msgs = [
            {"type": "user-input", "data": {"content": b64, "attachments": []}},
            {"type": "auto-approve"},
            {"type": "user-cancel"},
        ]
        control["stream"] = asyncio.run(
            ws_stream_send(task_id, cookie, stream_msgs))
        # Restart via the task control websocket "call" protocol.
        ctrl_msgs = [
            {"type": "call", "kind": "restart", "data": {"id": task_id, "load_session": False}},
        ]
        control["control"] = asyncio.run(
            ws_control_send(task_id, cookie, ctrl_msgs))
    else:
        control["error"] = "missing task_id or session cookie"

    # stop is REST and DB-only by design; record its effect separately.
    if task_id:
        status, resp = request("PUT", "/api/v1/users/tasks/stop", {"id": task_id})
        control["stop_http"] = {"http_status": status, "code": code_of(resp),
                                "note": "Stop usecase only updates DB; no taskflow call by design"}

    # verify captured control requests
    expected = {
        "continue": "/internal/task/continue",
        "auto-approve": "/internal/task/auto-approve",
        "cancel": "/internal/task/cancel",
        "restart": "/internal/task/restart",
    }
    captured = {}
    for label, path in expected.items():
        hits = count_path(path)
        captured[label] = {
            "path": path,
            "count": len(hits),
            "bodies": [h.get("body") for h in hits],
            "request_id_headers": [h.get("headers", {}).get("X-Taskflow-Request-Id") for h in hits],
        }
    ok_ctrl = all(captured[k]["count"] >= 1 for k in expected)
    step("taskflow.control_endpoints", ok_ctrl, captured)

    # health of taskflow paths observed overall
    all_paths = sorted({r.get("path") for r in read_jsonl()})
    step("taskflow.paths_observed", True, {"paths": all_paths})

    finalize(soul_id, capture=capture, control=control, task_id=task_id,
             task_payload=task_payload, task_resp=task_resp)
    return 0 if all(s["pass"] for s in STEPS.values()) else 2


def finalize(soul_id, capture=None, control=None, task_id=None, task_payload=None, task_resp=None):
    # cleanup soul
    cleanup = {}
    if soul_id:
        status, resp = request("DELETE", f"/api/v1/users/agent-souls/{soul_id}", {})
        souls = data_of(resp).get("souls") or []
        remaining = [s for s in souls if s.get("id") == soul_id]
        cleanup = {"http_status": status, "code": code_of(resp), "still_present": bool(remaining)}
        step("soul.cleanup", status == 200 and code_of(resp) == 0 and not remaining, cleanup)

    # exact SQL used
    sql = None
    if os.path.exists(SQL_FILE):
        with open(SQL_FILE, "r", encoding="utf-8") as f:
            sql = f.read()

    result = {
        "feature": "active agent soul reaches taskflow runtime",
        "generated_at": time.strftime("%Y-%m-%d %H:%M:%S"),
        "base_url": BASE,
        "taskflow_stub": "127.0.0.1:7000",
        "soul": {"name": SOUL_NAME, "content": SOUL_CONTENT, "id_created_then_deleted": soul_id},
        "host": {"id": HOST_ID, "user_id": "600759c1-ae80-41af-adab-efda8fb74ec4"},
        "model": {"base_url": MODEL_BASE_URL, "model": MODEL_NAME, "api_key_masked": mask(MODEL_API_KEY)},
        "sql_used": sql,
        "task_id": task_id,
        "task_request": task_payload,
        "task_response": task_resp,
        "captured_internal_task": capture,
        "chat_control": control,
        "soul_cleanup": cleanup,
        "steps": STEPS,
        "overall_pass": all(v.get("pass") for v in STEPS.values()) if STEPS else False,
    }
    with open(OUT_JSON, "w", encoding="utf-8") as f:
        json.dump(result, f, indent=2, ensure_ascii=False)

    log("")
    log("================ STEPS ================")
    for k, v in STEPS.items():
        log(f"  [{'PASS' if v['pass'] else 'FAIL'}] {k}")
    log(f"OVERALL: {'PASS' if result['overall_pass'] else 'FAIL'}")
    with open(OUT_LOG, "w", encoding="utf-8") as f:
        f.write("\n".join(LOG_LINES) + "\n")
    log(f"evidence -> {OUT_JSON}")


if __name__ == "__main__":
    sys.exit(main())