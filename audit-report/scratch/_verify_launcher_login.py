"""Self-contained login + souls/admin-panel check against the running stack.

Copies only the captcha solver + call() helpers from
audit-report/scratch/verify_new_key.py; that module is never imported, so its
module-level network/DB code does not run.
"""
import hashlib
import http.cookiejar
import json
import time
import urllib.error
import urllib.request

BASE = "http://localhost:8888"
EMAIL = "admin@monkeycode.local"
PASSWORD = "MonkeyCode123!"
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
            with opener.open(req, timeout=60) as r:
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
tok = solve_captcha()
status, login = call("POST", "/api/v1/users/password-login",
                     {"email": EMAIL, "password": PASSWORD, "captcha_token": tok})
out["login"] = {"http": status, "code": login.get("code") if isinstance(login, dict) else None,
                "message": login.get("message") if isinstance(login, dict) else login}

status, souls = call("GET", "/api/v1/users/agent-souls")
out["agent_souls"] = {"http": status,
                      "code": souls.get("code") if isinstance(souls, dict) else None,
                      "body": (json.dumps(souls)[:300] if isinstance(souls, dict) else str(souls)[:300])}

status, panel = call("GET", "/api/v1/users/admin-panel")
out["admin_panel"] = {"http": status,
                      "code": panel.get("code") if isinstance(panel, dict) else None,
                      "body": (json.dumps(panel)[:300] if isinstance(panel, dict) else str(panel)[:300])}

print(json.dumps(out, indent=2))
with open(r"C:\Users\rishu\Desktop\MonkeyCode\.install-logs\_verify_login.json", "w", encoding="utf-8") as f:
    json.dump(out, f, indent=2)
