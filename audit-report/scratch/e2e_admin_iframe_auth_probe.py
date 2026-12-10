"""Follow-up 2: decisively test the /manager iframe signed-out hypothesis.

- Same logged-in context (shared cookies): open a new tab directly to /manager.
- Inspect top-frame vs iframe cookie access, sessionStorage flags.
- Capture Set-Cookie headers from login response.
Saves audit-report/evidence/e2e-admin-iframe-auth.json
"""
import json
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(r"C:\Users\rishu\Desktop\MonkeyCode")
OUT = ROOT / "audit-report" / "evidence"
EXE = Path.home() / "AppData" / "Local" / "ms-playwright" / "chromium-1255" / "chrome-win64" / "chrome.exe"
BASE = "http://localhost:11180"
EMAIL = "admin@monkeycode.local"
PASSWORD = "MonkeyCode123!"
MANAGER_URL = BASE + "/manager"

NAV_LABELS = ["Overview", "Dashboard", "Members", "Settings", "Conversations", "License"]

R = {"generated_at": time.strftime("%Y-%m-%d %H:%M:%S")}
set_cookie_headers = []
login_response_headers = {}


def hdrs_to_dict(resp):
    try:
        return {k: v for k, v in resp.headers.items()}
    except Exception:
        return {}


with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, executable_path=str(EXE))
    ctx = browser.new_context(viewport={"width": 1440, "height": 1000})

    # ---- login (capture Set-Cookie headers) ----
    page = ctx.new_page()

    # CDP raw-header capture for Set-Cookie
    cdp = ctx.new_cdp_session(page)
    cdp.send("Network.enable")
    raw_set_cookie = []

    def on_extra_info(params):
        hdrs = params.get("headers", {})
        sc = hdrs.get("Set-Cookie") or hdrs.get("set-cookie")
        if sc:
            raw_set_cookie.append({"url": params.get("url"), "requestId": params.get("requestId"),
                                   "set-cookie": sc, "statusCode": params.get("statusCode")})
    cdp.on("Network.responseReceivedExtraInfo", on_extra_info)

    page.goto(BASE + "/login", wait_until="networkidle", timeout=60000)
    page.get_by_role("button", name="Email and Password").click()
    page.get_by_placeholder("monkeycode@example.com").fill(EMAIL)
    page.get_by_placeholder("************").fill(PASSWORD)
    cb = page.get_by_role("checkbox")
    if not cb.is_checked():
        cb.click()

    def on_resp(resp):
        u = resp.url
        try:
            hdrs = list(resp.headers.items())
        except Exception:
            hdrs = []
        for k, v in hdrs:
            if k.lower() == "set-cookie":
                R.setdefault("all_set_cookie", []).append({"url": u, "status": resp.status,
                                                            "set-cookie": v})
        if "password-login" in u or ("/api/v1/users" in u and "login" in u):
            R.setdefault("login_response_url", u)
            R.setdefault("login_response_status", resp.status)
            try:
                for k, v in resp.headers.items():
                    if k.lower() == "set-cookie":
                        set_cookie_headers.append(v)
            except Exception:
                pass
            try:
                login_response_headers.update({k: v for k, v in resp.headers.items()})
            except Exception:
                pass

    page.on("response", on_resp)
    page.get_by_role("button", name="Sign in").click()
    page.wait_for_url("**/console/tasks", timeout=60000)
    page.wait_for_timeout(2500)

    R["login_set_cookie_headers"] = set_cookie_headers
    R["raw_set_cookie_cdp"] = raw_set_cookie
    R["login_response_header_names"] = sorted(login_response_headers.keys())
    # only keep a few interesting headers, avoid dumping huge values
    interesting = {}
    for k in ("content-type", "set-cookie", "date", "server"):
        for hk, hv in login_response_headers.items():
            if hk.lower() == k:
                interesting[hk] = hv
    R["login_interesting_headers"] = interesting

    # ---- (1) new tab directly to /manager in the SAME context ----
    tab2 = ctx.new_page()
    try:
        tab2.goto(MANAGER_URL, wait_until="networkidle", timeout=60000)
    except Exception as e:
        R["tab2_goto_error"] = str(e)[:300]
    tab2.wait_for_timeout(5000)

    tab2_url = tab2.url
    try:
        tab2_title = tab2.title()
    except Exception as e:
        tab2_title = f"<error: {e}>"
    try:
        tab2_body = tab2.evaluate("document.body ? document.body.innerText : ''")
    except Exception as e:
        tab2_body = f"<error: {e}>"
    low2 = (tab2_body or "").lower()

    R["tab2"] = {
        "final_url": tab2_url,
        "stayed_on_manager": tab2_url.rstrip("/").endswith("/manager"),
        "bounced_to_root": tab2_url.rstrip("/") == BASE.rstrip("/"),
        "title": tab2_title,
        "body_text_len": len(tab2_body) if isinstance(tab2_body, str) else None,
        "nav_labels_found": [n for n in NAV_LABELS if n.lower() in low2],
        "has_signed_out_text": "you are signed out" in low2 or "signed out" in low2,
        "body_head": (tab2_body or "")[:800],
    }

    # ---- (3) back in ORIGINAL page: cookies + iframe access + sessionStorage ----
    # make sure settings->admin is open in page (original)
    page.bring_to_front()
    page.keyboard.press("Escape")
    page.wait_for_timeout(300)
    try:
        page.get_by_role("button", name="Settings").first.click(timeout=8000)
        page.wait_for_timeout(700)
        dlg = page.get_by_role("dialog").last
        dlg.get_by_role("button", name="Admin", exact=True).click()
        page.wait_for_timeout(5000)
    except Exception as e:
        R["open_admin_error"] = str(e)[:300]

    R["top_frame_cookie"] = page.evaluate("document.cookie")
    R["top_frame_cookie_len"] = page.evaluate("document.cookie.length")
    R["top_frame_session_ss"] = page.evaluate(
        "(() => { try { return window.sessionStorage.getItem('monkeycode:signed-out'); } catch(e){ return '<err:'+e+'>'; } })()")
    R["top_frame_session_keys"] = page.evaluate(
        "(() => { try { return Object.keys(window.sessionStorage); } catch(e){ return '<err>'; } })()")

    frames = page.frames
    R["frame_count"] = len(frames)
    R["frame_urls"] = [f.url for f in frames]
    if len(frames) > 1:
        fr = frames[1]
        try:
            R["iframe_url"] = fr.url
        except Exception as e:
            R["iframe_url"] = f"<err:{e}>"
        # cookie + contentDocument from parent context via evaluate on the frame
        try:
            R["iframe_cookie"] = fr.evaluate("document.cookie")
            R["iframe_cookie_len"] = fr.evaluate("document.cookie.length")
        except Exception as e:
            R["iframe_cookie"] = f"<err:{e}>"
            R["iframe_cookie_len"] = f"<err:{e}>"
        try:
            R["iframe_session_ss"] = fr.evaluate(
                "(() => { try { return window.sessionStorage.getItem('monkeycode:signed-out'); } catch(e){ return '<err:'+e+'>'; } })()")
        except Exception as e:
            R["iframe_session_ss"] = f"<err:{e}>"
        # contentDocument accessibility as seen from the parent document
        R["iframe_contentDocument"] = page.evaluate(
            """(() => {
                const f = document.querySelector('iframe');
                if (!f) return 'no-iframe';
                try { return f.contentDocument ? 'accessible' : 'cross-origin'; }
                catch (e) { return 'cross-origin(threw)'; }
            })()""")
        R["iframe_src_attr"] = page.evaluate(
            "(() => { const f=document.querySelector('iframe'); return f ? f.getAttribute('src') : null; })()")
    else:
        R["iframe_note"] = "no iframe frame present"

    R["cookies_in_context"] = [
        {"name": c.get("name"), "domain": c.get("domain"), "path": c.get("path"),
         "httpOnly": c.get("httpOnly"), "secure": c.get("secure"), "sameSite": c.get("sameSite")}
        for c in ctx.cookies()
    ]

    browser.close()

(OUT / "e2e-admin-iframe-auth.json").write_text(json.dumps(R, indent=2, ensure_ascii=False), encoding="utf-8")

note = [
    "",
    "================ ADMIN IFRAME AUTH FOLLOW-UP ================",
    f"time: {R['generated_at']}",
    f"login response: {R.get('login_response_url')} status={R.get('login_response_status')}",
    f"Set-Cookie headers: {json.dumps(set_cookie_headers)}",
    f"ALL Set-Cookie seen during login flow: {json.dumps(R.get('all_set_cookie'))}",
    f"CDP raw Set-Cookie: {json.dumps(R.get('raw_set_cookie_cdp'))}",
    f"tab2 final_url: {R['tab2']['final_url']}  stayed_on_manager={R['tab2']['stayed_on_manager']}  bounced_to_root={R['tab2']['bounced_to_root']}",
    f"tab2 title: {R['tab2']['title']}",
    f"tab2 nav_labels_found: {R['tab2']['nav_labels_found']}",
    f"tab2 has_signed_out_text: {R['tab2']['has_signed_out_text']}",
    f"tab2 body head: {(R['tab2']['body_head'] or '')[:300]!r}",
    f"top document.cookie len: {R.get('top_frame_cookie_len')}",
    f"top sessionStorage['monkeycode:signed-out']: {R.get('top_frame_session_ss')!r}",
    f"iframe url: {R.get('iframe_url')}",
    f"iframe document.cookie len: {R.get('iframe_cookie_len')}",
    f"iframe sessionStorage['monkeycode:signed-out']: {R.get('iframe_session_ss')!r}",
    f"iframe contentDocument: {R.get('iframe_contentDocument')}",
    f"context cookies: {json.dumps(R.get('cookies_in_context'))}",
]
with (OUT / "e2e-agent-souls-admin.log").open("a", encoding="utf-8") as f:
    f.write("\n".join(note) + "\n")

print(json.dumps(R, indent=2, ensure_ascii=False, default=str))
