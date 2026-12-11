"""LIVE verification: Admin tab "Sign in to manager panel" -> real manager render.

Fresh browser context (no manager session initially).
Saves audit-report/evidence/e2e-admin-live.{json,png} + appends to the log.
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

HINT_TEXT = "The manager panel needs its own administrator session. Sign in below to load it here."
BTN_TEXT = "Sign in to manager panel"
SUCCESS_TOAST = "Signed in to the manager panel"
NAV_LABELS = ["Dashboard", "Members", "Conversations", "Settings", "Projects", "Tasks"]

R = {"generated_at": time.strftime("%Y-%m-%d %H:%M:%S")}
LOG = []
page_errors = []
console_errors = []


def log(line=""):
    LOG.append(line)
    print(line)


def login(pg):
    pg.goto(BASE + "/login", wait_until="networkidle", timeout=60000)
    pg.get_by_role("button", name="Email and Password").click()
    pg.get_by_placeholder("monkeycode@example.com").fill(EMAIL)
    pg.get_by_placeholder("************").fill(PASSWORD)
    cb = pg.get_by_role("checkbox")
    if not cb.is_checked():
        cb.click()
    pg.get_by_role("button", name="Sign in").click()
    pg.wait_for_url("**/console/tasks", timeout=60000)
    pg.wait_for_timeout(2500)


with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, executable_path=str(EXE))
    ctx = browser.new_context(viewport={"width": 1440, "height": 1000})
    page = ctx.new_page()
    page.on("pageerror", lambda e: page_errors.append(str(e)[:400]))
    page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)

    log("=========================================================")
    log("Admin tab live sign-in verification")
    log(f"time={R['generated_at']}  base={BASE}")
    log("=========================================================")

    login(page)
    log("console login OK; team session cookie present at start: %s" %
        ("monkeycode_ai_team_session" in [c["name"] for c in ctx.cookies()]))

    # open Settings -> Admin
    page.keyboard.press("Escape")
    page.wait_for_timeout(300)
    page.get_by_role("button", name="Settings").first.click(timeout=8000)
    page.wait_for_timeout(700)
    dlg = page.get_by_role("dialog").last
    dlg.get_by_role("button", name="Admin", exact=True).click()
    page.wait_for_timeout(5000)  # let iframe settle + onLoad

    # ---- Step 1 ----
    iframe = dlg.locator("iframe")
    iframe_present = iframe.count() > 0
    iframe_src = iframe.first.get_attribute("src") if iframe_present else None
    hint_loc = dlg.get_by_text(HINT_TEXT, exact=False)
    hint_visible = hint_loc.count() > 0 and hint_loc.first.is_visible()
    signin_btn = dlg.get_by_role("button", name=BTN_TEXT, exact=True)
    signin_visible = signin_btn.count() > 0 and signin_btn.first.is_visible()
    R["step1"] = {
        "ok": bool(iframe_present and iframe_src and iframe_src.endswith("/manager") and hint_visible and signin_visible),
        "detail": {
            "iframe_present": iframe_present,
            "iframe_src": iframe_src,
            "src_ends_with_manager": bool(iframe_src and iframe_src.endswith("/manager")),
            "hint_visible": hint_visible,
            "signin_button_visible": signin_visible,
            "team_session_cookie_present_before": "monkeycode_ai_team_session" in [c["name"] for c in ctx.cookies()],
        },
    }
    log(f"[step1] iframe_src={iframe_src} hint_visible={hint_visible} signin_visible={signin_visible}")

    # ---- Step 2: click + wait for success toast (captcha solving) ----
    signin_btn.first.click()
    toast_found = False
    waited = 0
    while waited < 20000:
        if dlg.get_by_text(SUCCESS_TOAST, exact=False).count() > 0 or page.get_by_text(SUCCESS_TOAST, exact=False).count() > 0:
            toast_found = True
            break
        page.wait_for_timeout(500)
        waited += 500
    R["step2"] = {
        "ok": toast_found,
        "detail": {
            "success_toast_visible": toast_found,
            "waited_ms": waited,
            "toast_text": SUCCESS_TOAST,
        },
    }
    log(f"[step2] success toast visible={toast_found} after {waited}ms")
    # capture ALL toast-ish text from the page
    try:
        toasts = page.locator("[data-sonner-toast]").all_inner_texts()
    except Exception:
        toasts = []
    R["toasts_captured"] = toasts
    log(f"[step2] toasts captured: {json.dumps(toasts, ensure_ascii=False)}")

    # ---- wait ~6s for iframe reload + settle ----
    page.wait_for_timeout(6000)

    # ---- Step 3: hint gone; iframe renders manager ----
    hint_after = dlg.get_by_text(HINT_TEXT, exact=False)
    hint_gone = not (hint_after.count() > 0 and hint_after.first.is_visible())
    frames = page.frames
    iframe_frame = None
    for f in frames:
        if f != page.main_frame and f.url.startswith(BASE):
            iframe_frame = f
            break
    if iframe_frame is None and len(frames) > 1:
        iframe_frame = frames[1]
    iframe_pathname = None
    iframe_url = None
    iframe_body = ""
    if iframe_frame is not None:
        try:
            iframe_url = iframe_frame.url
            iframe_pathname = iframe_frame.evaluate("location.pathname")
        except Exception as e:
            iframe_pathname = f"<err:{e}>"
        try:
            iframe_body = iframe_frame.evaluate("document.body ? document.body.innerText : ''")
        except Exception as e:
            iframe_body = f"<err:{e}>"
    low = (iframe_body or "").lower()
    nav_found = [n for n in NAV_LABELS if n.lower() in low]
    signed_out_present = ("you are signed out" in low) or ("signed out" in low)
    path_ok = bool(isinstance(iframe_pathname, str) and iframe_pathname.startswith("/manager"))
    R["step3"] = {
        "ok": bool(hint_gone and path_ok and len(nav_found) >= 3 and not signed_out_present),
        "detail": {
            "hint_gone": hint_gone,
            "iframe_url": iframe_url,
            "iframe_pathname": iframe_pathname,
            "pathname_starts_with_manager": path_ok,
            "nav_labels_found": nav_found,
            "signed_out_present": signed_out_present,
            "iframe_body_len": len(iframe_body) if isinstance(iframe_body, str) else None,
            "iframe_body_head": (iframe_body or "")[:800],
        },
    }
    log(f"[step3] hint_gone={hint_gone} pathname={iframe_pathname} nav={nav_found} signed_out_present={signed_out_present}")

    # ---- Step 4: team session cookie ----
    cookie_names = [c["name"] for c in ctx.cookies()]
    team_cookie = "monkeycode_ai_team_session" in cookie_names
    R["step4"] = {
        "ok": team_cookie,
        "detail": {
            "monkeycode_ai_team_session_present": team_cookie,
            "cookie_names": cookie_names,
            "team_cookie_attrs": next((c for c in ctx.cookies() if c["name"] == "monkeycode_ai_team_session"), None),
        },
    }
    log(f"[step4] team session cookie present={team_cookie} cookies={cookie_names}")

    # ---- Step 5: page_errors ----
    R["page_errors"] = page_errors
    R["console_errors"] = console_errors
    R["step5_page_errors_empty"] = len(page_errors) == 0
    log(f"[step5] page_errors={len(page_errors)} console_errors={len(console_errors)}")

    # ---- Step 6: screenshot ----
    page.screenshot(path=str(OUT / "e2e-admin-live.png"))
    R["screenshot"] = str(OUT / "e2e-admin-live.png")

    R["iframe_pathname"] = iframe_pathname
    R["iframe_final_url"] = iframe_url
    R["nav_labels_found"] = nav_found
    R["signed_out_absent"] = not signed_out_present
    R["team_cookie_present"] = team_cookie

    browser.close()

(OUT / "e2e-admin-live.json").write_text(json.dumps(R, indent=2, ensure_ascii=False), encoding="utf-8")

note = [
    "",
    "================ ADMIN LIVE SIGN-IN ================",
    f"time: {R['generated_at']}",
]
for k in ("1", "2", "3", "4"):
    note.append(f"Step {k}: {'PASS' if R.get('step'+k, {}).get('ok') else 'FAIL'}")
note += [
    f"iframe_pathname: {R.get('iframe_pathname')}",
    f"iframe_final_url: {R.get('iframe_final_url')}",
    f"nav_labels_found: {R.get('nav_labels_found')}",
    f"signed_out_absent: {R.get('signed_out_absent')}",
    f"team_cookie_present: {R.get('team_cookie_present')}",
    f"toasts_captured: {json.dumps(R.get('toasts_captured'), ensure_ascii=False)}",
    f"page_errors: {len(page_errors)}",
]
with (OUT / "e2e-agent-souls-admin.log").open("a", encoding="utf-8") as f:
    f.write("\n".join(note) + "\n")
with (OUT / "manager-session-experiment.log").open("a", encoding="utf-8") as f:
    f.write("\n".join(note) + "\n")

print(json.dumps(R, indent=2, ensure_ascii=False, default=str))
