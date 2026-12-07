import json
import urllib.request
import urllib.error

BASE = "http://localhost:8888"
body = json.dumps({
    "email": "admin@monkeycode.local",
    "password": "MonkeyCode123!",
    "captcha_token": "",
}).encode()

req = urllib.request.Request(
    BASE + "/api/v1/users/password-login",
    data=body,
    headers={"Content-Type": "application/json"},
    method="POST",
)
try:
    with urllib.request.urlopen(req, timeout=20) as resp:
        print("STATUS", resp.status)
        print("SET-COOKIE", resp.headers.get("Set-Cookie"))
        print(resp.read().decode())
except urllib.error.HTTPError as e:
    print("HTTP", e.code)
    print(e.read().decode())

# Also probe agent-settings unauthenticated to confirm route exists (expect 401)
try:
    with urllib.request.urlopen(BASE + "/api/v1/users/agent-settings", timeout=20) as resp:
        print("AGENT", resp.status, resp.read().decode())
except urllib.error.HTTPError as e:
    print("AGENT_HTTP", e.code, e.read().decode())