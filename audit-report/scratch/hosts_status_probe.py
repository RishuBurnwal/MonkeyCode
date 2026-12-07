import json
from pathlib import Path

from playwright.sync_api import sync_playwright

EXE = Path.home() / "AppData" / "Local" / "ms-playwright" / "chromium-1255" / "chrome-win64" / "chrome.exe"
BASE = "http://localhost:11180"
EMAIL = "admin@monkeycode.local"
PASSWORD = "MonkeyCode123!"

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, executable_path=str(EXE))
    page = browser.new_page()
    page.goto(BASE + "/login", wait_until="networkidle", timeout=60000)
    page.get_by_role("button", name="Email and Password").click()
    page.get_by_placeholder("monkeycode@example.com").fill(EMAIL)
    page.get_by_placeholder("************").fill(PASSWORD)
    cb = page.get_by_role("checkbox")
    if not cb.is_checked():
        cb.click()
    page.get_by_role("button", name="Sign in").click()
    page.wait_for_url("**/console/tasks", timeout=60000)
    page.wait_for_timeout(1500)
    cookies = {c["name"]: c["value"] for c in page.context.cookies()}
    token = cookies.get("monkeycode_ai_session", "")
    print("session cookie present:", bool(token), "length:", len(token))
    for url in ("http://localhost:8888/api/v1/users/hosts", "http://localhost:11180/api/v1/users/hosts"):
        r = page.request.get(url, headers={"Cookie": "monkeycode_ai_session=" + token}, timeout=15000)
        print(url, "status", r.status, "body", r.text()[:180])
    browser.close()
