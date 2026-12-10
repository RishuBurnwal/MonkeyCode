from pathlib import Path
from playwright.sync_api import sync_playwright

EXE = Path.home() / "AppData" / "Local" / "ms-playwright" / "chromium-1255" / "chrome-win64" / "chrome.exe"
BASE = "http://localhost:11180"
EMAIL = "admin@monkeycode.local"
PASSWORD = "MonkeyCode123!"

with sync_playwright() as p:
    b = p.chromium.launch(headless=True, executable_path=str(EXE))
    ctx = b.new_context(viewport={"width": 1440, "height": 1000})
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
    page.wait_for_timeout(2500)
    page.get_by_role("button", name="Settings").first.click(timeout=8000)
    page.wait_for_timeout(700)
    dlg = page.get_by_role("dialog").last
    dlg.get_by_role("button", name="Agent", exact=True).click()
    page.wait_for_timeout(1200)
    classes = dlg.locator("svg").evaluate_all("els => els.map(e => e.getAttribute('class'))")
    print("SVG CLASSES:")
    for c in classes:
        print("   ", c)
    # find activate buttons
    btns = dlg.get_by_label("Activate")
    print("activate buttons:", btns.count())
    if btns.count():
        print("first activate inner:", btns.first.inner_html()[:400])
    b.close()
