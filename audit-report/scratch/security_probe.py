import json
from pathlib import Path

from playwright.sync_api import sync_playwright

OUT = Path(r"C:\Users\rishu\Desktop\MonkeyCode\audit-report\evidence")
EXE = Path.home() / "AppData" / "Local" / "ms-playwright" / "chromium-1255" / "chrome-win64" / "chrome.exe"
BASE = "http://localhost:11180"
EMAIL = "admin@monkeycode.local"
PASSWORD = "MonkeyCode123!"
R = {}

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, executable_path=str(EXE))
    ctx = browser.new_context()
    page = ctx.new_page()
    page.goto(BASE + "/login", wait_until="networkidle", timeout=60000)
    page.get_by_role("button", name="Email and Password").click()
    page.get_by_placeholder("monkeycode@example.com").fill(EMAIL)
    page.get_by_placeholder("************").fill(PASSWORD)
    cb = page.get_by_role("checkbox")
    if not cb.is_checked():
        cb.click()
    page.get_by_role("button", name="Sign in").click()
    page.wait_for_url("**/console/tasks", timeout=60000)
    page.wait_for_timeout(1000)
    cookie = {c["name"]: c for c in ctx.cookies()}.get("monkeycode_ai_session", {})
    R["session_cookie"] = {k: cookie.get(k) for k in ("name", "domain", "path", "httpOnly", "secure", "sameSite", "expires")}

    # login without captcha from a fresh request context
    anon = browser.new_context()
    ap = anon.new_page()
    r = ap.request.post(BASE + "/api/v1/users/password-login", data={"email": EMAIL, "password": PASSWORD})
    R["login_no_captcha"] = {"status": r.status, "body": r.text()[:250]}

    # CORS probe
    r = ap.request.fetch(BASE + "/api/v1/server/config", method="OPTIONS", headers={
        "Origin": "http://evil.example",
        "Access-Control-Request-Method": "GET",
    })
    R["cors"] = {"status": r.status, "headers": {k: v for k, v in r.headers.items() if k.lower().startswith("access-control")}, "body": r.text()[:100]}

    # unauth host install endpoint
    r = ap.request.get(BASE + "/api/v1/users/hosts/install")
    R["host_install_unauth"] = {"status": r.status, "body": r.text()[:200]}

    anon.close()
    browser.close()

(OUT / "security-probe.json").write_text(json.dumps(R, indent=2), encoding="utf-8")
print(json.dumps(R, indent=2))
