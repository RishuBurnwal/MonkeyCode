"""LIVE end-to-end API test for the new agent-souls + admin-panel feature.

Reuses the Cap PoW captcha solver from scratch/agent_settings_live.py.
Writes evidence to audit-report/evidence/api-agent-souls.{json,log}.
"""
import hashlib
import http.cookiejar
import json
import sys
import time
import urllib.error
import urllib.request
import uuid

BASE = "http://localhost:8888"
EMAIL = "admin@monkeycode.local"
PASSWORD = "MonkeyCode123!"
EVIDENCE_JSON = r"C:\Users\rishu\Desktop\MonkeyCode\audit-report\evidence\api-agent-souls.json"
EVIDENCE_LOG = r"C:\Users\rishu\Desktop\MonkeyCode\audit-report\evidence\api-agent-souls.log"

jar = http.cookiejar.CookieJar()
opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar))

TRACE = []      # list of request records
LOG_LINES = []


def log(line=""):
    print(line)
    LOG_LINES.append(line)


def _record(step, method, path, body, status, resp):
    TRACE.append({
        "step": step,
        "method": method,
        "path": path,
        "request_body": body,
        "http_status": status,
        "response": resp,
    })
    log(f"[{step}] {method} {path}")
    if body is not None:
        shown = body if isinstance(body, str) else json.dumps(body)
        if len(shown) > 300:
            shown = shown[:300] + f"...<{len(shown)} chars>"
        log(f"    req : {shown}")
    raw = resp if isinstance(resp, str) else json.dumps(resp)
    if len(raw) > 800:
        raw = raw[:800] + f"...<{len(raw)} chars>"
    log(f"    HTTP {status} -> {raw}")


def request(step, method, path, payload=None):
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
    _record(step, method, path, payload, status, parsed)
    return status, parsed


def get(step, path):
    return request(step, "GET", path)


def post(step, path, payload):
    return request(step, "POST", path, payload)


def put(step, path, payload):
    return request(step, "PUT", path, payload)


def delete(step, path, payload=None):
    return request(step, "DELETE", path, payload)


# ---------------- captcha / login (from scratch/agent_settings_live.py) -------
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
    status, data = post("captcha", "/api/v1/public/captcha/challenge", {})
    assert status in (200, 201), (status, data)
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
    status, redeem = post("redeem", "/api/v1/public/captcha/redeem",
                          {"token": token, "solutions": solutions})
    assert redeem.get("success"), (status, redeem)
    return redeem["token"]


def find_souls(resp):
    if isinstance(resp, dict) and isinstance(resp.get("data"), dict):
        return resp["data"].get("souls") or []
    return []


def sys_soul(resp):
    for s in find_souls(resp):
        if s.get("is_system"):
            return s
    return None


def by_name(resp, name):
    for s in find_souls(resp):
        if s.get("name") == name:
            return s
    return None


def code_of(resp):
    return resp.get("code") if isinstance(resp, dict) else None


assertions = {}


def check(n, ok, detail):
    assertions[str(n)] = {"ok": bool(ok), "detail": detail}


RANDOM_UUID = "00000000-0000-0000-0000-0000000000ff"

log("=========================================================")
log(f"MonkeyCode live API test - agent souls / admin panel")
log(f"base={BASE}  time={time.strftime('%Y-%m-%d %H:%M:%S')}")
log("=========================================================")

# ---- auth ----
captcha = solve_challenge()
log(f"CAPTCHA solved: {captcha[:8]}...")
status, login = post("login", "/api/v1/users/password-login",
                     {"email": EMAIL, "password": PASSWORD, "captcha_token": captcha})
log(f"LOGIN status={status} code={login.get('code') if isinstance(login, dict) else login}")
assert code_of(login) == 0, f"login failed: {login}"

# ==========================================================================
# 1. GET souls - built-in seeded lazily, is_system true, is_default true
# ==========================================================================
status, r1 = get("1-get-souls", "/api/v1/users/agent-souls")
souls1 = find_souls(r1)
system1 = sys_soul(r1)
n_system = sum(1 for s in souls1 if s.get("is_system"))
data1 = r1.get("data", {}) if isinstance(r1, dict) else {}
dsp = data1.get("default_system_prompt")
maxlen = data1.get("max_length")
ok1 = (code_of(r1) == 0 and n_system == 1 and system1 is not None
       and system1.get("is_default") is True and bool(dsp) and maxlen == 20000)
check(1, ok1, {
    "code": code_of(r1),
    "system_soul_count": n_system,
    "system_is_default": system1.get("is_default") if system1 else None,
    "default_system_prompt_non_empty": bool(dsp),
    "default_system_prompt_len": len(dsp) if isinstance(dsp, str) else None,
    "max_length": maxlen,
    "souls_count": len(souls1),
})

# ==========================================================================
# 2. Create "Live Soul A"
# ==========================================================================
count_before = len(souls1)
status, r2 = post("2-create-A", "/api/v1/users/agent-souls",
                  {"name": "Live Soul A", "content": "SOUL-A-CONTENT"})
a = by_name(r2, "Live Soul A")
souls2 = find_souls(r2)
ok2 = (code_of(r2) == 0 and a is not None and a.get("is_default") is False
       and len(souls2) == count_before + 1 and a.get("content") == "SOUL-A-CONTENT")
check(2, ok2, {
    "code": code_of(r2),
    "found": a is not None,
    "new_soul_is_default": a.get("is_default") if a else None,
    "count_before": count_before,
    "count_after": len(souls2),
    "content": a.get("content") if a else None,
})
soul_a_id = a.get("id") if a else None

# ==========================================================================
# 3. Activate A -> only A default, system no longer default
# ==========================================================================
status, r3 = post("3-activate-A", f"/api/v1/users/agent-souls/{soul_a_id}/activate", {})
souls3 = find_souls(r3)
defaults3 = [s for s in souls3 if s.get("is_default")]
system3 = sys_soul(r3)
a3 = by_name(r3, "Live Soul A")
ok3 = (code_of(r3) == 0 and len(defaults3) == 1
       and a3 is not None and a3.get("is_default") is True
       and system3 is not None and system3.get("is_default") is False)
check(3, ok3, {
    "code": code_of(r3),
    "default_count": len(defaults3),
    "default_name": defaults3[0].get("name") if defaults3 else None,
    "default_id": defaults3[0].get("id") if defaults3 else None,
    "soul_a_id": soul_a_id,
    "system_is_default": system3.get("is_default") if system3 else None,
})

# ==========================================================================
# 4. Update A -> name/content reflected
# ==========================================================================
status, r4 = put("4-update-A", f"/api/v1/users/agent-souls/{soul_a_id}",
                 {"name": "Live Soul A2", "content": "SOUL-A2-CONTENT"})
a2 = by_name(r4, "Live Soul A2")
ok4 = (code_of(r4) == 0 and a2 is not None
       and a2.get("content") == "SOUL-A2-CONTENT" and a2.get("id") == soul_a_id)
check(4, ok4, {
    "code": code_of(r4),
    "name": a2.get("name") if a2 else None,
    "content": a2.get("content") if a2 else None,
    "id_matches": bool(a2 and a2.get("id") == soul_a_id),
})

# ==========================================================================
# 5. Create B, activate B, delete B -> system default again
# ==========================================================================
status, r5a = post("5a-create-B", "/api/v1/users/agent-souls",
                   {"name": "Live Soul B", "content": "SOUL-B-CONTENT"})
b = by_name(r5a, "Live Soul B")
soul_b_id = b.get("id") if b else None
status, r5b = post("5b-activate-B", f"/api/v1/users/agent-souls/{soul_b_id}/activate", {})
status, r5c = delete("5c-delete-B", f"/api/v1/users/agent-souls/{soul_b_id}", {})
b_gone = by_name(r5c, "Live Soul B") is None
system5 = sys_soul(r5c)
ok5 = (code_of(r5a) == 0 and code_of(r5b) == 0 and code_of(r5c) == 0
       and b is not None and b_gone
       and system5 is not None and system5.get("is_default") is True)
check(5, ok5, {
    "create_b_code": code_of(r5a),
    "activate_b_code": code_of(r5b),
    "delete_b_code": code_of(r5c),
    "b_created": b is not None,
    "b_gone_after_delete": b_gone,
    "system_is_default_after_delete": system5.get("is_default") if system5 else None,
})

# ==========================================================================
# 6. Protection: system soul cannot be edited / deleted
# ==========================================================================
system_id = sys_soul(r1).get("id")
status, r6a = put("6a-put-system", f"/api/v1/users/agent-souls/{system_id}",
                  {"name": "Hacked", "content": "HACKED"})
status, r6b = delete("6b-delete-system", f"/api/v1/users/agent-souls/{system_id}", {})
ok6 = (code_of(r6a) == 10301 and code_of(r6b) == 10301)
check(6, ok6, {
    "put_system_code": code_of(r6a),
    "put_system_message": r6a.get("message") if isinstance(r6a, dict) else None,
    "delete_system_code": code_of(r6b),
    "delete_system_message": r6b.get("message") if isinstance(r6b, dict) else None,
})

# ==========================================================================
# 7. Validation
# ==========================================================================
status, r7a = post("7a-empty-name", "/api/v1/users/agent-souls",
                   {"name": "", "content": "x"})
status, r7b = post("7b-content-too-long", "/api/v1/users/agent-souls",
                   {"name": "TooLong", "content": "x" * 20001})
status, r7c = put("7c-put-random", f"/api/v1/users/agent-souls/{RANDOM_UUID}",
                  {"name": "Nope", "content": "Nope"})
status, r7d = delete("7d-delete-random", f"/api/v1/users/agent-souls/{RANDOM_UUID}", {})
status, r7e = post("7e-activate-random", f"/api/v1/users/agent-souls/{RANDOM_UUID}/activate", {})
ok7 = all(code_of(r) == 10301 for r in (r7a, r7b, r7c, r7d, r7e))
check(7, ok7, {
    "empty_name_code": code_of(r7a),
    "content_too_long_code": code_of(r7b),
    "content_too_long_len": 20001,
    "put_random_code": code_of(r7c),
    "delete_random_code": code_of(r7d),
    "activate_random_code": code_of(r7e),
})

# ==========================================================================
# 8. Admin panel
# ==========================================================================
status, r8 = get("8-admin-panel", "/api/v1/users/admin-panel")
d8 = r8.get("data", {}) if isinstance(r8, dict) else {}
ok8 = (code_of(r8) == 0 and d8.get("manager_path") == "/manager"
       and d8.get("admin_email") == EMAIL
       and d8.get("admin_password") == PASSWORD
       and bool(d8.get("edition")))
check(8, ok8, {
    "code": code_of(r8),
    "manager_path": d8.get("manager_path"),
    "admin_email": d8.get("admin_email"),
    "admin_password": d8.get("admin_password"),
    "edition": d8.get("edition"),
})

# ==========================================================================
# C. Regression: agent settings fallback validation still 10301
# ==========================================================================
status, rc0 = get("c-get-settings", "/api/v1/users/agent-settings")
status, rc1 = put("c-enable-no-model", "/api/v1/users/agent-settings",
                  {"fallback_enabled": True, "fallback_model_id": "", "system_prompt": ""})
status, rc2 = put("c-reset-settings", "/api/v1/users/agent-settings",
                  {"fallback_enabled": False, "fallback_model_id": "", "system_prompt": ""})
okc = (code_of(rc0) == 0 and code_of(rc1) == 10301 and code_of(rc2) == 0)
check("C", okc, {
    "get_settings_code": code_of(rc0),
    "enable_no_model_code": code_of(rc1),
    "enable_no_model_message": rc1.get("message") if isinstance(rc1, dict) else None,
    "reset_code": code_of(rc2),
})

# ==========================================================================
# 9. Cleanup: delete every non-system soul we created
# ==========================================================================
status, r9pre = get("9-pre-cleanup", "/api/v1/users/agent-souls")
leftovers = [s for s in find_souls(r9pre) if not s.get("is_system")]
for s in leftovers:
    delete(f"9-cleanup-{s.get('name')}", f"/api/v1/users/agent-souls/{s.get('id')}", {})
status, r9 = get("9-after-cleanup", "/api/v1/users/agent-souls")
souls9 = find_souls(r9)
remaining_non_system = [s for s in souls9 if not s.get("is_system")]
ok9 = (code_of(r9) == 0 and len(remaining_non_system) == 0
       and any(s.get("is_system") for s in souls9))
check(9, ok9, {
    "code": code_of(r9),
    "deleted_count": len(leftovers),
    "remaining_souls": [{"name": s.get("name"), "is_system": s.get("is_system"),
                         "is_default": s.get("is_default")} for s in souls9],
    "remaining_non_system": len(remaining_non_system),
})

# ==========================================================================
overall = all(a["ok"] for a in assertions.values())
result = {
    "feature": "agent-souls + admin-panel",
    "base_url": BASE,
    "generated_at": time.strftime("%Y-%m-%d %H:%M:%S"),
    "requests": TRACE,
    "assertions": assertions,
    "passed": overall,
}

with open(EVIDENCE_JSON, "w", encoding="utf-8") as f:
    json.dump(result, f, indent=2, ensure_ascii=False)

log("")
log("================ ASSERTIONS ================")
for k in sorted(assertions, key=lambda x: (len(x), x)):
    a = assertions[k]
    log(f"  [{k}] {'PASS' if a['ok'] else 'FAIL'}  {json.dumps(a['detail'], ensure_ascii=False)}")
log(f"OVERALL: {'PASS' if overall else 'FAIL'}")

with open(EVIDENCE_LOG, "w", encoding="utf-8") as f:
    f.write("\n".join(LOG_LINES) + "\n")

print("EVIDENCE_JSON", EVIDENCE_JSON)
print("EVIDENCE_LOG", EVIDENCE_LOG)
sys.exit(0 if overall else 2)
