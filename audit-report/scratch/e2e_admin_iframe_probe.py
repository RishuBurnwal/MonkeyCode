"""Follow-up probe: Settings -> Admin iframe rendered content + 401 attribution.

Saves audit-report/evidence/e2e-admin-iframe.json and appends to the existing log.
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

NAV_HINTS = ["Overview", "Members", "Dashboard", "Settings", "Admin", "Users", "Teams"]
AUTH_HINTS = ["Sign in", "Login", "Log in", "password", "Username", "Email"]

R = {"generated_at": time.strftime("%Y-%m-%d %H:%M:%S")}
responses = []  # (url, status, is_iframe_origin)

# Inject the copy stub like the main test (harmless here).
with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, executable_path=str(EXE))
    ctx = browser.new_context(viewport={"width": 1440, "height": 1000})
    page = ctx.new_page()

    def on_response(resp):
        try:
            u = resp.url
            status = resp.status
        except Exception:
            return
        responses.append({"url": u, "status": status, "origin": u.split("/", 3)[2] if "://" in u else u})

    page.on("response", on_response)

    # login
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

    # clear responses recorded during login (not relevant to admin tab)
    responses.clear()

    # open settings -> admin
    page.keyboard.press("Escape")
    page.wait_for_timeout(300)
    page.get_by_role("button", name="Settings").first.click(timeout=8000)
    page.wait_for_timeout(700)
    dlg = page.get_by_role("dialog").last
    dlg.get_by_role("button", name="Admin", exact=True).click()
    page.wait_for_timeout(5000)  # let iframe settle

    iframe_el = page.query_selector("iframe")
    R["iframe_element_src"] = iframe_el.get_attribute("src") if iframe_el else None

    frames = page.frames
    R["frame_count"] = len(frames)
    R["frame_urls"] = [f.url for f in frames]

    frame = None
    if len(frames) > 1:
        frame = frames[1]
    elif iframe_el is not None:
        frame = iframe_el.content_frame()

    if frame is None:
        R["ok"] = False
        R["error"] = "no iframe frame found"
    else:
        try:
            frame_title = frame.title()
        except Exception as e:
            frame_title = f"<error: {e}>"
        try:
            body_text = frame.evaluate("document.body ? document.body.innerText : ''")
        except Exception as e:
            body_text = f"<error: {e}>"
        try:
            html_snip = frame.evaluate("document.documentElement ? document.documentElement.outerHTML.slice(0,600) : ''")
        except Exception as e:
            html_snip = f"<error: {e}>"
        try:
            input_types = frame.evaluate(
                "Array.from(document.querySelectorAll('input')).map(i => i.type)")
        except Exception as e:
            input_types = f"<error: {e}>"

        R["frame_url"] = frame.url
        R["frame_name"] = frame.name
        R["frame_title"] = frame_title
        R["frame_body_text_len"] = len(body_text) if isinstance(body_text, str) else None
        R["frame_body_text_head"] = (body_text or "")[:1500]
        R["frame_html_head"] = html_snip
        R["frame_input_types"] = input_types
        low = (body_text or "").lower()
        R["nav_labels_found"] = [h for h in NAV_HINTS if h.lower() in low]
        R["auth_prompt_found"] = [h for h in AUTH_HINTS if h.lower() in low]
        R["looks_like_login"] = len(R["auth_prompt_found"]) > 0 and len(R["nav_labels_found"]) == 0
        R["looks_like_manager"] = len(R["nav_labels_found"]) > 0
        R["url_changed_from_manager"] = frame.url.rstrip("/") != MANAGER_URL.rstrip("/")

    # ---- 401 attribution (while admin tab open) ----
    r401 = [r for r in responses if r["status"] == 401]
    parent_401 = [r for r in r401 if "localhost:11180" in r["url"]]
    iframe_401 = [r for r in r401 if "localhost:8888" in r["url"] or "/manager" in r["url"]]
    R["all_responses_count"] = len(responses)
    R["responses_401"] = r401
    R["responses_401_parent"] = parent_401
    R["responses_401_iframe"] = iframe_401
    # full response dump (unique url+status)
    seen = set()
    uniq = []
    for r in responses:
        key = (r["url"], r["status"])
        if key in seen:
            continue
        seen.add(key)
        uniq.append({"url": r["url"], "status": r["status"]})
    R["unique_responses"] = uniq

    R["ok"] = bool(R.get("frame_url"))

    browser.close()

(OUT / "e2e-admin-iframe.json").write_text(json.dumps(R, indent=2, ensure_ascii=False), encoding="utf-8")

# append note to existing log
note = [
    "",
    "================ ADMIN IFRAME FOLLOW-UP ================",
    f"time: {R['generated_at']}",
    f"iframe element src: {R.get('iframe_element_src')}",
    f"frame_count: {R.get('frame_count')}",
    f"frame_url: {R.get('frame_url')}",
    f"url_changed_from_manager: {R.get('url_changed_from_manager')}",
    f"frame_title: {R.get('frame_title')}",
    f"body_text_len: {R.get('frame_body_text_len')}",
    f"nav_labels_found: {R.get('nav_labels_found')}",
    f"auth_prompt_found: {R.get('auth_prompt_found')}",
    f"looks_like_login: {R.get('looks_like_login')}  looks_like_manager: {R.get('looks_like_manager')}",
    f"401 count: {len(R.get('responses_401', []))}",
    f"401 parent: {R.get('responses_401_parent')}",
    f"401 iframe: {R.get('responses_401_iframe')}",
    f"body head: {(R.get('frame_body_text_head') or '')[:400]!r}",
]
with (OUT / "e2e-agent-souls-admin.log").open("a", encoding="utf-8") as f:
    f.write("\n".join(note) + "\n")

print(json.dumps(R, indent=2, ensure_ascii=False, default=str))
