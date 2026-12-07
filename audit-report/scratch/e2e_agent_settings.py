import json
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(r"C:\Users\rishu\Desktop\MonkeyCode")
OUT = ROOT / "audit-report" / "evidence"
EXE = Path.home() / "AppData" / "Local" / "ms-playwright" / "chromium-1255" / "chrome-win64" / "chrome.exe"
BASE = "http://localhost:11180"
EMAIL = "admin@monkeycode.local"
PASSWORD = "MonkeyCode123!"
API = BASE + "/api/v1/users/agent-settings"
R = {}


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


def open_settings(page, section):
    page.keyboard.press("Escape")
    page.wait_for_timeout(300)
    page.get_by_role("button", name="Settings").first.click(timeout=8000)
    page.wait_for_timeout(700)
    page.get_by_role("button", name=section, exact=True).click()
    page.wait_for_timeout(800)


with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, executable_path=str(EXE))
    ctx = browser.new_context(viewport={"width": 1440, "height": 1000})
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)[:300]))
    login(page)

    R["get_before"] = page.request.get(API).json()

    # --- UI: open Agent settings ---
    open_settings(page, "Agent")
    dlg = page.get_by_role("dialog").last
    R["agent_visible"] = "Automatic API fallback" in dlg.inner_text()
    R["has_prompt_field"] = dlg.get_by_placeholder("Leave empty to use the built-in system prompt").count() > 0
    R["has_default_prompt_block"] = "Built-in system prompt" in dlg.inner_text()
    page.screenshot(path=str(OUT / "settings-agent.png"))

    # --- UI: type a custom prompt and save ---
    prompt = dlg.get_by_placeholder("Leave empty to use the built-in system prompt")
    prompt.fill("LIVE-TEST custom system prompt")
    dlg.get_by_role("button", name="Save", exact=True).click()
    page.wait_for_timeout(1500)
    R["get_after_save"] = page.request.get(API).json()
    R["toast_after_save"] = "Agent settings saved" in page.locator("body").inner_text()

    # --- UI: toggle fallback on without a model should be rejected ---
    sw = dlg.get_by_role("switch").first
    sw.click()
    page.wait_for_timeout(300)
    dlg.get_by_role("button", name="Save", exact=True).click()
    page.wait_for_timeout(1200)
    R["toast_fallback_required"] = "Select a fallback model" in page.locator("body").inner_text()

    # --- UI: reset prompt + toggle fallback off, save clean state ---
    dlg.get_by_role("button", name="Use built-in prompt").click()
    page.wait_for_timeout(300)
    sw.click()
    page.wait_for_timeout(300)
    dlg.get_by_role("button", name="Save", exact=True).click()
    page.wait_for_timeout(1500)
    R["get_after_reset"] = page.request.get(API).json()

    # --- API level: reject a non-existent fallback model ---
    bad = page.request.put(API, data={
        "fallback_enabled": True,
        "fallback_model_id": "00000000-0000-0000-0000-000000000000",
        "system_prompt": "",
    })
    R["put_bad_model"] = bad.json()

    R["page_errors"] = errors
    browser.close()

(OUT / "e2e-agent-settings.json").write_text(json.dumps(R, indent=2, ensure_ascii=False), encoding="utf-8")
print(json.dumps(R, indent=2, ensure_ascii=False)[:4000])