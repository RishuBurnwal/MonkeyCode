"""Live test: solve the Cap PoW captcha, log in, exercise agent-settings."""
import hashlib
import http.cookiejar
import json
import urllib.request

BASE = "http://localhost:8888"
EMAIL = "admin@monkeycode.local"
PASSWORD = "MonkeyCode123!"

jar = http.cookiejar.CookieJar()
opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar))


def post(path, payload):
    data = json.dumps(payload).encode()
    req = urllib.request.Request(
        BASE + path, data=data,
        headers={"Content-Type": "application/json"}, method="POST")
    try:
        with opener.open(req, timeout=30) as resp:
            return resp.status, json.loads(resp.read().decode())
    except urllib.error.HTTPError as e:
        raw = e.read().decode()
        try:
            return e.code, json.loads(raw)
        except Exception:
            return e.code, raw


def get(path):
    req = urllib.request.Request(BASE + path, method="GET")
    try:
        with opener.open(req, timeout=30) as resp:
            return resp.status, json.loads(resp.read().decode())
    except urllib.error.HTTPError as e:
        raw = e.read().decode()
        try:
            return e.code, json.loads(raw)
        except Exception:
            return e.code, raw


def put(path, payload):
    data = json.dumps(payload).encode()
    req = urllib.request.Request(
        BASE + path, data=data,
        headers={"Content-Type": "application/json"}, method="PUT")
    try:
        with opener.open(req, timeout=30) as resp:
            return resp.status, json.loads(resp.read().decode())
    except urllib.error.HTTPError as e:
        raw = e.read().decode()
        try:
            return e.code, json.loads(raw)
        except Exception:
            return e.code, raw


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
    status, data = post("/api/v1/public/captcha/challenge", {})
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
    status, redeem = post("/api/v1/public/captcha/redeem",
                          {"token": token, "solutions": solutions})
    assert redeem.get("success"), (status, redeem)
    return redeem["token"]


captcha = solve_challenge()
print("CAPTCHA_OK", captcha[:8])

status, login = post("/api/v1/users/password-login", {
    "email": EMAIL, "password": PASSWORD, "captcha_token": captcha})
print("LOGIN", status, login.get("code"), login.get("message"))

results = {}
results["get_before"] = get("/api/v1/users/agent-settings")
results["put_bad_model"] = put("/api/v1/users/agent-settings", {
    "fallback_enabled": True,
    "fallback_model_id": "00000000-0000-0000-0000-000000000000",
    "system_prompt": ""})
print("PUT_BAD_MODEL_CODE", results["put_bad_model"][1].get("code"))
results["put_enable_no_model"] = put("/api/v1/users/agent-settings", {
    "fallback_enabled": True,
    "fallback_model_id": "",
    "system_prompt": ""})
print("PUT_ENABLE_NO_MODEL_CODE", results["put_enable_no_model"][1].get("code"))
results["put_custom_prompt"] = put("/api/v1/users/agent-settings", {
    "fallback_enabled": False,
    "fallback_model_id": "",
    "system_prompt": "LIVE custom prompt"})
print("PUT_CUSTOM_PROMPT_CODE", results["put_custom_prompt"][1].get("code"))
status, after = get("/api/v1/users/agent-settings")
results["get_after"] = (status, after)
print("GET_AFTER_PROMPT", after.get("data", {}).get("system_prompt"))
results["put_too_long"] = put("/api/v1/users/agent-settings", {
    "fallback_enabled": False,
    "fallback_model_id": "",
    "system_prompt": "x" * 20001})
print("PUT_TOO_LONG_CODE", results["put_too_long"][1].get("code"))
results["put_reset"] = put("/api/v1/users/agent-settings", {
    "fallback_enabled": False,
    "fallback_model_id": "",
    "system_prompt": ""})
print("PUT_RESET_CODE", results["put_reset"][1].get("code"))
status, final = get("/api/v1/users/agent-settings")
results["get_final"] = (status, final)
print("GET_FINAL_PROMPT", repr(final.get("data", {}).get("system_prompt")))

with open(r"C:\Users\rishu\Desktop\MonkeyCode\audit-report\evidence\e2e-agent-settings.json", "w", encoding="utf-8") as f:
    json.dump(results, f, indent=2, ensure_ascii=False)