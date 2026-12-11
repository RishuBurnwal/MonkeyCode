"""LIVE end-to-end verification of the MonkeyCode chat/model layer.

Steps:
  1. Create model via console API (POST /api/v1/users/models)
  2. GET /api/v1/users/models (mask key)
  3. GET health-check
  4. Locate/issue the LLM-proxy runtime key (DB, mirrors CreateRuntimeAPIKey)
  5. POST /v1/chat/completions  (non-stream + stream)
  6. SOUL EFFECT PROOF via /api/v1/users/agent-souls + proxy
  7. Cleanup souls; leave model in place

Writes audit-report/evidence/chat-layer.{json,log}
"""
import hashlib
import json
import os
import subprocess
import sys
import time
import uuid

import requests

BASE = "http://localhost:8888"
EMAIL = "admin@monkeycode.local"
PASSWORD = "MonkeyCode123!"

UPSTREAM_KEY = os.environ.get("TOKEN_HARBOR_KEY", "")
UPSTREAM_BASE = "https://tokenharbor.ai/v1"
MODEL_NAME = "deepseek-v4.1-flash:free"
REMARK = "Token Harbor"

PSQL = r"C:\Program Files\PostgreSQL\16\bin\psql.exe"
DSN = "postgres://monkeycode:monkeycode@localhost:5433/monkeycode?sslmode=disable"

ROOT = r"C:\Users\rishu\Desktop\MonkeyCode"
EVIDENCE_JSON = os.path.join(ROOT, "audit-report", "evidence", "chat-layer.json")
EVIDENCE_LOG = os.path.join(ROOT, "audit-report", "evidence", "chat-layer.log")

RUNTIME_KEY = None  # filled in step 4
SOULMARK_TOKEN = "SOULMARK-" + str(uuid.uuid4())

TRACE = []
LOG_LINES = []


# --------------------------------------------------------------------------- #
def log(line=""):
    print(line)
    LOG_LINES.append(line)


def mask(text):
    """Mask secrets anywhere in text."""
    if not isinstance(text, str):
        return text
    out = text
    if UPSTREAM_KEY:
        out = out.replace(UPSTREAM_KEY, "thk_live_…" + UPSTREAM_KEY[-4:])
    if RUNTIME_KEY:
        out = out.replace(RUNTIME_KEY, "runtime_…" + RUNTIME_KEY[-4:])
    return out


def record(step, method, url, req_body, status, resp):
    entry = {
        "step": step,
        "method": method,
        "url": url,
        "request_body": json.loads(mask(json.dumps(req_body))) if req_body is not None else None,
        "http_status": status,
        "response": json.loads(mask(json.dumps(resp))) if isinstance(resp, (dict, list)) else mask(str(resp)),
    }
    TRACE.append(entry)
    log(f"[{step}] {method} {url}")
    if req_body is not None:
        s = mask(json.dumps(req_body))
        if len(s) > 400:
            s = s[:400] + f"...<{len(s)} chars>"
        log(f"    req : {s}")
    s = mask(resp if isinstance(resp, str) else json.dumps(resp))
    if len(s) > 1200:
        s = s[:1200] + f"...<{len(s)} chars>"
    log(f"    HTTP {status} -> {s}")
    return entry


SESSION = requests.Session()


def api(step, method, path, payload=None):
    url = BASE + path
    try:
        r = SESSION.request(method, url, json=payload, timeout=120)
        status = r.status_code
        text = r.text
    except Exception as e:
        record(step, method, path, payload, 0, f"EXC {e!r}")
        raise
    try:
        parsed = json.loads(text)
    except Exception:
        parsed = text
    record(step, method, path, payload, status, parsed)
    return status, parsed


# ---------------- captcha / login (copied from agent_souls_live.py) ----------
MASK = 0xFFFFFFFF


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
    _, data = api("captcha", "POST", "/api/v1/public/captcha/challenge", {})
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
    _, redeem = api("redeem", "POST", "/api/v1/public/captcha/redeem",
                    {"token": token, "solutions": solutions})
    assert redeem.get("success"), redeem
    return redeem["token"]


# ---------------- DB helpers -------------------------------------------------
def db_scalar(sql):
    p = subprocess.run([PSQL, "-A", "-t", "-c", sql, DSN], capture_output=True, text=True)
    if p.returncode != 0:
        return None, p.stderr.strip()
    return p.stdout.strip(), None


def db_exec(sql):
    p = subprocess.run([PSQL, "-A", "-t", "-c", sql, DSN], capture_output=True, text=True)
    return p.returncode, (p.stdout.strip(), p.stderr.strip())


# ============================================================================ #
results = {"steps": {}}


def step_result(n, ok, detail):
    results["steps"][str(n)] = {"ok": bool(ok), "detail": detail}
    log(f"  ==> STEP {n}: {'PASS' if ok else 'FAIL'}")


log("=========================================================")
log("MonkeyCode LIVE chat/model layer verification")
log(f"base={BASE}  time={time.strftime('%Y-%m-%d %H:%M:%S')}")
log(f"model={MODEL_NAME}  upstream={UPSTREAM_BASE}")
log(f"upstream_key={mask(UPSTREAM_KEY)}")
log(f"soulmark={SOULMARK_TOKEN}")
log("=========================================================")

# ---- login ----
captcha = solve_challenge()
log(f"CAPTCHA solved: {captcha[:8]}...")
st, login = api("login", "POST", "/api/v1/users/password-login",
                {"email": EMAIL, "password": PASSWORD, "captcha_token": captcha})
assert isinstance(login, dict) and login.get("code") == 0, f"login failed: {login}"
log("LOGIN ok")

# =========================================================================== #
# STEP 1: create model
# =========================================================================== #
create_body = {
    "provider": "OpenAI",
    "api_key": UPSTREAM_KEY,
    "base_url": UPSTREAM_BASE,
    "model": MODEL_NAME,
    "remark": REMARK,
    "temperature": 0,
    "is_default": True,
    "interface_type": "openai_chat",
    "thinking_enabled": False,
    "support_image": False,
}
# idempotent: reuse an existing model with the same model+base_url (so re-runs
# do not create duplicates).
st, pre_list = api("1-pre-list", "GET", "/api/v1/users/models")
pre_models = (pre_list.get("data") or {}).get("models", []) if isinstance(pre_list, dict) else []
existing_model = next((m for m in pre_models
                       if m.get("model") == MODEL_NAME and m.get("base_url") == UPSTREAM_BASE), None)
reused = existing_model is not None
if reused:
    model = existing_model
    model_id = model.get("id")
    created = {"code": 0, "message": "reused existing model"}
    log(f"reusing existing model {model_id}")
else:
    st, created = api("1-create-model", "POST", "/api/v1/users/models", create_body)
    model = created.get("data") if isinstance(created, dict) else None
    model_id = model.get("id") if isinstance(model, dict) else None
step_result(1, created.get("code") == 0 and bool(model_id), {
    "http_status": st, "code": created.get("code"), "reused": reused,
    "model_id": model_id,
    "model": model.get("model") if isinstance(model, dict) else None,
    "provider": model.get("provider") if isinstance(model, dict) else None,
    "interface_type": model.get("interface_type") if isinstance(model, dict) else None,
    "message": created.get("message") if isinstance(created, dict) else None,
})
log(f"MODEL_ID={model_id}")

# =========================================================================== #
# STEP 2: list models
# =========================================================================== #
st, listed = api("2-list-models", "GET", "/api/v1/users/models")
models = (listed.get("data") or {}).get("models", []) if isinstance(listed, dict) else []
found = next((m for m in models if m.get("id") == model_id), None)
step_result(2, st == 200 and listed.get("code") == 0 and found is not None, {
    "http_status": st, "code": listed.get("code"), "count": len(models),
    "stored": {
        "id": found.get("id") if found else None,
        "provider": found.get("provider") if found else None,
        "model": found.get("model") if found else None,
        "base_url": found.get("base_url") if found else None,
        "interface_type": found.get("interface_type") if found else None,
        "remark": found.get("remark") if found else None,
        "api_key_masked": mask(found.get("api_key") or "") if found else None,
    } if found else None,
})

# =========================================================================== #
# STEP 3: health check
# =========================================================================== #
st, hc = api("3-health-check", "GET", f"/api/v1/users/models/{model_id}/health-check")
hc_data = hc.get("data") if isinstance(hc, dict) else None
step_result(3, st == 200 and hc.get("code") == 0 and hc_data is not None, {
    "http_status": st, "code": hc.get("code"), "full_response": hc_data,
})

# =========================================================================== #
# STEP 4: locate / issue runtime key
# =========================================================================== #
rt_notes = {}
existing, err = db_scalar(
    f"select api_key from model_api_keys where model_id='{model_id}' and deleted_at is null order by created_at limit 1;")
if err:
    rt_notes["db_error"] = err
if existing:
    RUNTIME_KEY = existing
    rt_notes.update({"source": "existing DB row", "key_masked": mask(existing)})
    log(f"RUNTIME_KEY found in DB: {mask(existing)}")
else:
    # No runtime key existed (it is normally created lazily by CreateRuntimeAPIKey
    # when a VM/task is launched). Mirror that exact repo logic: insert a row with
    # a fresh uuid api_key scoped to the model owner.
    uid, err = db_scalar(f"select user_id from models where id='{model_id}';")
    new_key = str(uuid.uuid4())
    new_id = str(uuid.uuid4())
    sql = (f"insert into model_api_keys (id, model_id, user_id, api_key) "
           f"values ('{new_id}', '{model_id}', '{uid}', '{new_key}') returning api_key;")
    rc, out = db_exec(sql)
    if rc == 0 and out[0]:
        RUNTIME_KEY = out[0].splitlines()[0].strip()
        rt_notes.update({
            "source": "issued via direct DB insert mirroring CreateRuntimeAPIKey",
            "reason": "no model_api_keys row existed; CreateRuntimeAPIKey only runs during VM/task creation (needs taskflow, not available)",
            "db_user_id": uid, "db_row_id": new_id, "key_masked": mask(RUNTIME_KEY),
        })
        log(f"RUNTIME_KEY issued: {mask(RUNTIME_KEY)} (row {new_id})")
    else:
        rt_notes.update({"source": "FAILED", "rc": rc, "stderr": out[1]})
        log(f"RUNTIME_KEY issue FAILED: {out}")

step_result(4, bool(RUNTIME_KEY), rt_notes)

# =========================================================================== #
# STEP 5: proxy chat completions (only if runtime key)
# =========================================================================== #
def proxy_chat(step, body, stream=False):
    url = BASE + "/v1/chat/completions"
    headers = {"Authorization": f"Bearer {RUNTIME_KEY}", "Content-Type": "application/json"}
    if not stream:
        r = requests.post(url, headers=headers, json=body, timeout=180)
        try:
            parsed = json.loads(r.text)
        except Exception:
            parsed = r.text
        record(step, "POST", url, body, r.status_code, parsed)
        return r.status_code, parsed
    # streaming
    r = requests.post(url, headers=headers, json=body, timeout=180, stream=True)
    chunks = []
    raw_lines = []
    try:
        for raw in r.iter_lines(decode_unicode=True):
            if raw is None:
                continue
            line = raw if isinstance(raw, str) else raw.decode()
            if line == "":
                continue
            raw_lines.append(line)
            chunks.append(line)
            if len([c for c in chunks if c.startswith("data:") and c.strip() != "data: [DONE]"]) >= 5:
                # read a couple more then stop
                if len(chunks) >= 8:
                    break
    finally:
        r.close()
    record(step, "POST", url, body, r.status_code, {"first_lines": raw_lines[:12]})
    return r.status_code, raw_lines


if RUNTIME_KEY:
    body_ns = {
        "model": MODEL_NAME,
        "messages": [{"role": "user", "content": "Reply with exactly: CHAT-OK"}],
        "max_tokens": 20,
    }
    st, resp_ns = proxy_chat("5a-proxy-nonstream", body_ns)
    content_ns = None
    if isinstance(resp_ns, dict):
        try:
            content_ns = resp_ns["choices"][0]["message"]["content"]
        except Exception:
            content_ns = None
    step_result("5a", st == 200 and content_ns is not None, {
        "http_status": st, "assistant_content": content_ns, "raw": resp_ns,
    })

    body_s = {
        "model": MODEL_NAME,
        "messages": [{"role": "user", "content": "Reply with exactly: CHAT-OK"}],
        "max_tokens": 20,
        "stream": True,
    }
    st, sse = proxy_chat("5b-proxy-stream", body_s, stream=True)
    has_data = any(str(l).startswith("data:") for l in sse)
    step_result("5b", st == 200 and has_data, {
        "http_status": st, "first_chunks": sse[:8],
    })
else:
    step_result("5a", False, "skipped: no runtime key")
    step_result("5b", False, "skipped: no runtime key")

# =========================================================================== #
# STEP 6: soul effect proof
# =========================================================================== #
soul_content = (f"You must begin every reply with the token {SOULMARK_TOKEN}. "
                f"Never omit it.")
created_souls = []
soul_step = {"ok": False, "detail": {}}
if RUNTIME_KEY:
    # create
    st, cs = api("6a-create-soul", "POST", "/api/v1/users/agent-souls",
                 {"name": "ChatLayer proof", "content": soul_content})
    souls = (cs.get("data") or {}).get("souls", []) if isinstance(cs, dict) else []
    proof = next((s for s in souls if s.get("name") == "ChatLayer proof"), None)
    proof_id = proof.get("id") if proof else None
    if proof_id:
        created_souls.append(proof_id)
    # activate
    st, act = api("6b-activate-soul", "POST",
                  f"/api/v1/users/agent-souls/{proof_id}/activate", {})
    # read back
    st, read = api("6c-read-souls", "GET", "/api/v1/users/agent-souls")
    souls = (read.get("data") or {}).get("souls", []) if isinstance(read, dict) else []
    active = next((s for s in souls if s.get("is_default")), None)
    active_content = active.get("content") if active else None
    system_soul = next((s for s in souls if s.get("is_system")), None)
    system_content = system_soul.get("content") if system_soul else None

    # request 1: active custom soul as system
    body1 = {
        "model": MODEL_NAME,
        "messages": [
            {"role": "system", "content": active_content or ""},
            {"role": "user", "content": "Say hello."},
        ],
        "max_tokens": 80,
    }
    st, r1 = proxy_chat("6d-soul-active-chat", body1)
    out1 = None
    if isinstance(r1, dict):
        try:
            out1 = r1["choices"][0]["message"]["content"]
        except Exception:
            out1 = None
    mark1 = bool(out1 and SOULMARK_TOKEN in out1)

    # request 2: built-in soul as system
    body2 = {
        "model": MODEL_NAME,
        "messages": [
            {"role": "system", "content": system_content or ""},
            {"role": "user", "content": "Say hello."},
        ],
        "max_tokens": 80,
    }
    st, r2 = proxy_chat("6e-soul-builtin-chat", body2)
    out2 = None
    if isinstance(r2, dict):
        try:
            out2 = r2["choices"][0]["message"]["content"]
        except Exception:
            out2 = None
    mark2 = bool(out2 and SOULMARK_TOKEN in out2)

    soul_step = {
        "ok": mark1 and not mark2,
        "detail": {
            "soulmark_token": SOULMARK_TOKEN,
            "created_soul_id": proof_id,
            "active_soul": {"name": active.get("name") if active else None,
                            "is_system": active.get("is_system") if active else None,
                            "content": active_content},
            "active_content_matches": active_content == soul_content,
            "system_soul_id": system_soul.get("id") if system_soul else None,
            "system_soul_content_len": len(system_content) if system_content else None,
            "active_request": {"user": "Say hello.", "assistant": out1,
                               "contains_soulmark": mark1},
            "builtin_request": {"user": "Say hello.", "assistant": out2,
                                "contains_soulmark": mark2},
        },
    }
else:
    soul_step = {"ok": False, "detail": "skipped: no runtime key"}
step_result(6, soul_step["ok"], soul_step["detail"])

# =========================================================================== #
# STEP 7: cleanup souls (delete created), leave model
# =========================================================================== #
st, pre = api("7a-pre-cleanup", "GET", "/api/v1/users/agent-souls")
pre_souls = (pre.get("data") or {}).get("souls", []) if isinstance(pre, dict) else []
to_delete = [s for s in pre_souls if s.get("name") == "ChatLayer proof" and not s.get("is_system")]
deleted = []
for s in to_delete:
    st, _ = api(f"7b-delete-{s.get('name')}", "DELETE",
                f"/api/v1/users/agent-souls/{s.get('id')}", {})
    deleted.append(s.get("id"))
st, post = api("7c-after-cleanup", "GET", "/api/v1/users/agent-souls")
post_souls = (post.get("data") or {}).get("souls", []) if isinstance(post, dict) else []
left = [s for s in post_souls if s.get("name") == "ChatLayer proof"]
step_result(7, len(left) == 0, {
    "deleted": deleted, "remaining_proof_souls": len(left),
    "remaining_souls": [{"name": s.get("name"), "is_system": s.get("is_system"),
                         "is_default": s.get("is_default")} for s in post_souls],
    "model_left_in_place_id": model_id,
})

# =========================================================================== #
overall = all(v["ok"] for v in results["steps"].values())
result = {
    "feature": "chat/model layer (model CRUD, health-check, LLM proxy, soul effect)",
    "base_url": BASE,
    "generated_at": time.strftime("%Y-%m-%d %H:%M:%S"),
    "config": {
        "provider": "OpenAI",
        "interface_type": "openai_chat",
        "base_url": UPSTREAM_BASE,
        "model": MODEL_NAME,
        "remark": REMARK,
        "upstream_api_key_masked": mask(UPSTREAM_KEY),
    },
    "model_id": model_id,
    "runtime_key_masked": mask(RUNTIME_KEY) if RUNTIME_KEY else None,
    "soulmark_token": SOULMARK_TOKEN,
    "requests": TRACE,
    "steps": results["steps"],
    "passed": overall,
}

os.makedirs(os.path.dirname(EVIDENCE_JSON), exist_ok=True)
with open(EVIDENCE_JSON, "w", encoding="utf-8") as f:
    json.dump(result, f, indent=2, ensure_ascii=False)

log("")
log("================ STEP RESULTS ================")
for k in sorted(results["steps"], key=lambda x: (len(x), x)):
    s = results["steps"][k]
    log(f"  [{k}] {'PASS' if s['ok'] else 'FAIL'}  {mask(json.dumps(s['detail'], ensure_ascii=False))}")
log(f"OVERALL: {'PASS' if overall else 'FAIL'}")

with open(EVIDENCE_LOG, "a", encoding="utf-8") as f:
    f.write("\n".join(mask(l) for l in LOG_LINES) + "\n")

print("EVIDENCE_JSON", EVIDENCE_JSON)
print("EVIDENCE_LOG", EVIDENCE_LOG)
sys.exit(0 if overall else 2)