"""Decisive experiment: does establishing a MANAGER (team) session make
http://localhost:11180/manager render the real manager console?

Steps run inside a logged-in Playwright context. Captcha token computed in
Python (go-cap redeem) and injected into the in-page fetch.
Saves audit-report/evidence/manager-session-experiment.{json,log}
"""
import hashlib
import json
import time
import urllib.request
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(r"C:\Users\rishu\Desktop\MonkeyCode")
OUT = ROOT / "audit-report" / "evidence"
EXE = Path.home() / "AppData" / "Local" / "ms-playwright" / "chromium-1255" / "chrome-win64" / "chrome.exe"
BASE = "http://localhost:11180"
API = "http://localhost:8888"
EMAIL = "admin@monkeycode.local"
PASSWORD = "MonkeyCode123!"
MANAGER_URL = BASE + "/manager"

NAV_LABELS = ["Overview", "Dashboard", "Members", "Settings", "Conversations", "License", "Admin"]

R = {"generated_at": time.strftime("%Y-%m-%d %H:%M:%S")}
LOG = []
MASK = 0xFFFFFFFF


def log(line=""):
    LOG.append(line)
    print(line)


# ---------------- captcha solver (from scratch/agent_souls_live.py) ----------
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


def http_post_json(path, payload):
    data = json.dumps(payload).encode()
    req = urllib.request.Request(API + path, data=data,
                                 headers={"Content-Type": "application/json"}, method="POST")
    with urllib.request.urlopen(req, timeout=30) as resp:
        return resp.status, json.loads(resp.read().decode())


def solve_captcha():
    status, data = http_post_json("/api/v1/public/captcha/challenge", {})
    token = data["token"]
    count = data["challenge"]["c"]
    size = data["challenge"]["s"]
    diff = data["challenge"]["d"]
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
    status, redeem = http_post_json("/api/v1/public/captcha/redeem", {"token": token, "solutions": solutions})
    cap_token = redeem.get("token") or (redeem.get("data") or {}).get("token")
    return cap_token, status, redeem


def login(page):
    page.goto(BASE + "/login", wait_until="networkidle", timeout=60000)
    page.get_by_role("button", name="Email and Password").click()
    page.get_by_placeholder("monkeycode@example.com").fill(EMAIL)
    page.get_by_placeholder("************").fill(PASSWORD)
    cb = page.get_by_role("checkbox")
    if not cb.is_checked():
        cb.click()
    page.get_by_role("button", name="Sign in").click()
    page.wait_for_url("**/console/tasks", timeout=60000)
    page.wait_for_timeout(2500)


with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, executable_path=str(EXE))
    ctx = browser.new_context(viewport={"width": 1440, "height": 1000})
    page = ctx.new_page()

    log("=========================================================")
    log("manager-session experiment")
    log(f"time={R['generated_at']}  base={BASE}")
    log("=========================================================")

    login(page)
    log("console login OK")

    # ---- Step 1: status WITHOUT team login ----
    JS_PARSE = """(r) => r.text().then(t => { let b; try { b = JSON.parse(t); } catch (e) { b = t; } return {status: r.status, body: b}; })"""
    r1 = page.evaluate(
        """() => fetch('/api/v1/teams/users/status', {credentials:'include'})
              .then(r => r.text().then(t => { let b; try { b = JSON.parse(t); } catch(e) { b = t; } return {status: r.status, body: b}; }))"""
    )
    R["step1_status_before"] = r1
    log(f"[step1] teams/users/status (no team login) -> {json.dumps(r1)}")

    # ---- captcha token for team login ----
    cap_token, cap_status, cap_redeem = solve_captcha()
    R["captcha_token"] = cap_token
    R["captcha_redeem"] = {"status": cap_status, "body": cap_redeem}
    log(f"[captcha] redeem status={cap_status} token={str(cap_token)[:12]}...")

    # ---- Step 2: team login WITH captcha token ----
    r2 = page.evaluate(
        """([email, password, captcha_token]) => fetch('/api/v1/teams/users/login', {
              method: 'POST', headers: {'Content-Type': 'application/json'},
              credentials: 'include',
              body: JSON.stringify({email, password, captcha_token})
            }).then(r => r.text().then(t => { let b; try { b = JSON.parse(t); } catch(e) { b = t; } return {status: r.status, body: b}; }))""",
        [EMAIL, PASSWORD, cap_token],
    )
    R["step2_team_login_with_captcha"] = r2
    log(f"[step2] team login (with captcha) -> {json.dumps(r2)}")

    # ---- Step 3: team login with EMPTY captcha token (enforcement test) ----
    r3 = page.evaluate(
        """([email, password]) => fetch('/api/v1/teams/users/login', {
              method: 'POST', headers: {'Content-Type': 'application/json'},
              credentials: 'include',
              body: JSON.stringify({email, password, captcha_token: ''})
            }).then(r => r.text().then(t => { let b; try { b = JSON.parse(t); } catch(e) { b = t; } return {status: r.status, body: b}; }))""",
        [EMAIL, PASSWORD],
    )
    R["step3_team_login_empty_captcha"] = r3
    log(f"[step3] team login (empty captcha) -> {json.dumps(r3)}")

    login_ok = bool(isinstance(r2.get("body"), dict) and r2["body"].get("code") == 0)

    if login_ok:
        # ---- Step 4: status after login, then /manager in a new tab ----
        r4 = page.evaluate(
            """() => fetch('/api/v1/teams/users/status', {credentials:'include'})
                  .then(r => r.text().then(t => { let b; try { b = JSON.parse(t); } catch(e) { b = t; } return {status: r.status, body: b}; }))"""
        )
        R["step4_status_after"] = r4
        log(f"[step4] status after team login -> {json.dumps(r4)}")

        tab2 = ctx.new_page()
        try:
            tab2.goto(MANAGER_URL, wait_until="networkidle", timeout=60000)
        except Exception as e:
            R["tab2_goto_error"] = str(e)[:200]
        tab2.wait_for_timeout(5000)
        url2 = tab2.url
        try:
            title2 = tab2.title()
        except Exception as e:
            title2 = f"<err:{e}>"
        try:
            body2 = tab2.evaluate("document.body ? document.body.innerText : ''")
        except Exception as e:
            body2 = f"<err:{e}>"
        low2 = (body2 or "").lower()
        R["step4_manager_tab"] = {
            "final_url": url2,
            "stayed_on_manager": url2.rstrip("/").endswith("/manager"),
            "title": title2,
            "nav_labels_found": [n for n in NAV_LABELS if n.lower() in low2],
            "signed_out_absent": ("you are signed out" not in low2 and "signed out" not in low2),
            "body_text_len": len(body2) if isinstance(body2, str) else None,
            "body_head": (body2 or "")[:800],
        }
        log(f"[step4] /manager tab -> url={url2} title={title2}")
        log(f"        nav_labels={R['step4_manager_tab']['nav_labels_found']} signed_out_absent={R['step4_manager_tab']['signed_out_absent']}")
    else:
        R["step5_note"] = "team login failed; see step2/step3 raw responses"

    R["cookies_in_context"] = [
        {"name": c.get("name"), "domain": c.get("domain"), "path": c.get("path"),
         "httpOnly": c.get("httpOnly"), "secure": c.get("secure"), "sameSite": c.get("sameSite")}
        for c in ctx.cookies()
    ]
    log(f"[cookies] {json.dumps(R['cookies_in_context'])}")

    browser.close()

(OUT / "manager-session-experiment.json").write_text(json.dumps(R, indent=2, ensure_ascii=False), encoding="utf-8")
(OUT / "manager-session-experiment.log").write_text("\n".join(LOG) + "\n", encoding="utf-8")
print("WROTE", OUT / "manager-session-experiment.json")
print(json.dumps(R, indent=2, ensure_ascii=False, default=str))
