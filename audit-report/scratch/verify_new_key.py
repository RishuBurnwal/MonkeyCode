"""Verify the rotated Token Harbor API key (self-contained)."""
import hashlib
import http.cookiejar
import json
import os
import subprocess
import time
import urllib.error
import urllib.request

BASE = "http://[::1]:8888"
EMAIL = "admin@monkeycode.local"
PASSWORD = "MonkeyCode123!"
KEY = os.environ.get("TOKEN_HARBOR_KEY", "")
MODEL_ID = "620376e5-9098-413b-b720-cbff435bc39a"
MODEL = "deepseek-v4.1-flash:free"
OUT = r"C:\Users\rishu\Desktop\MonkeyCode\audit-report\evidence\key-rotation.json"
MASK = 0xFFFFFFFF

jar = http.cookiejar.CookieJar()
opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar))


def call(method, path, payload=None, base=BASE):
    data = json.dumps(payload).encode() if payload is not None else None
    headers = {"Content-Type": "application/json", "Connection": "close"} if data else {"Connection": "close"}
    last = None
    for _ in range(3):
        req = urllib.request.Request(base + path, data=data, headers=headers, method=method)
        try:
            with opener.open(req, timeout=120) as r:
                return r.status, json.loads(r.read() or b"{}")
        except urllib.error.HTTPError as e:
            return e.code, e.read().decode("utf-8", "replace")
        except (ConnectionResetError, ConnectionAbortedError) as e:
            last = e
            time.sleep(1)
    raise last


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


def solve_captcha():
    _, data = call("POST", "/api/v1/public/captcha/challenge", {})
    token = data["token"]
    count, size, diff = data["challenge"]["c"], data["challenge"]["s"], data["challenge"]["d"]
    solutions = []
    for i in range(count):
        target = prng(f"{token}{i + 1}d", diff)
        salt = prng(f"{token}{i + 1}", size)
        n = 0
        while True:
            if hashlib.sha256(f"{salt}{n}".encode()).hexdigest().startswith(target):
                solutions.append(n)
                break
            n += 1
    _, redeem = call("POST", "/api/v1/public/captcha/redeem", {"token": token, "solutions": solutions})
    assert redeem.get("success"), redeem
    return redeem["token"]


out = {}

# 1) upstream direct
body = json.dumps({"model": MODEL, "messages": [{"role": "user", "content": "Reply with exactly: NEWKEY-OK"}], "max_tokens": 20}).encode()
body0 = body
req = urllib.request.Request("https://tokenharbor.ai/v1/chat/completions", data=body,
                            headers={"Authorization": f"Bearer {KEY}", "Content-Type": "application/json"}, method="POST")
try:
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=90) as r:
                up = json.loads(r.read())
            out["upstream"] = {"status": 200, "content": up["choices"][0]["message"]["content"]}
            break
        except urllib.error.HTTPError as e:
            body = e.read().decode("utf-8", "replace")
            if e.code == 429 and attempt < 3:
                time.sleep(20)
                req = urllib.request.Request("https://tokenharbor.ai/v1/chat/completions", data=body0,
                                             headers={"Authorization": f"Bearer {KEY}", "Content-Type": "application/json"},
                                             method="POST")
                continue
            out["upstream"] = {"http": e.code, "error": body[:300]}
            break
except Exception as e:
    out["upstream"] = {"error": str(e)}

# 2) login + health check
tok = solve_captcha()
status, login = call("POST", "/api/v1/users/password-login", {"email": EMAIL, "password": PASSWORD, "captcha_token": tok})
out["login"] = {"http": status, "code": login.get("code")}
status, chk = call("GET", f"/api/v1/users/models/{MODEL_ID}/health-check")
out["health_check"] = {"http": status, **chk}

# 3) chat through MonkeyCode proxy
env = dict(os.environ, PGPASSWORD="monkeycode")
p = subprocess.run(["psql", "-h", "localhost", "-p", "5433", "-U", "monkeycode", "-d", "monkeycode",
                    "-tAc", f"SELECT api_key FROM model_api_keys WHERE model_id = '{MODEL_ID}' ORDER BY created_at DESC LIMIT 1;"],
                   capture_output=True, text=True, env=env)
runtime = p.stdout.strip()
out["runtime_key_masked"] = (runtime[:6] + "..." + runtime[-4:]) if runtime else None
if runtime:
    payload = json.dumps({"model": MODEL, "messages": [{"role": "user", "content": "Reply with exactly: PROXY-NEWKEY-OK"}], "max_tokens": 20}).encode()
    rq = urllib.request.Request(BASE + "/v1/chat/completions", data=payload,
                                headers={"Authorization": f"Bearer {runtime}", "Content-Type": "application/json"}, method="POST")
    try:
        with urllib.request.urlopen(rq, timeout=120) as r:
            pr = json.loads(r.read())
        out["proxy"] = {"status": 200, "content": pr["choices"][0]["message"]["content"],
                        "model_returned": pr.get("model")}
    except Exception as e:
        out["proxy"] = {"error": str(e)}

print(json.dumps(out, indent=2))
os.makedirs(os.path.dirname(OUT), exist_ok=True)
with open(OUT, "w", encoding="utf-8") as f:
    json.dump(out, f, indent=2)
