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

report = {"routes": [], "settings": {}, "errors": []}

def note_errors(page, where):
    page.on("pageerror", lambda e: report["errors"].append({"where": where, "type": "pageerror", "text": str(e)}))
    page.on("console", lambda m: report["errors"].append({"where": where, "type": "console", "text": m.text})
              if m.type == "error" else None)

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, executable_path=str(EXE))
    page = browser.new_page(viewport={"width": 1440, "height": 900})
    note_errors(page, "login")
    page.goto(BASE + "/login", wait_until="networkidle", timeout=60000)
    page.get_by_role("button", name="Email and Password").click()
    page.get_by_placeholder("monkeycode@example.com").fill(EMAIL)
    page.get_by_placeholder("************").fill(PASSWORD)
    cb = page.get_by_role("checkbox")
    if not cb.is_checked():
        cb.click()
    page.get_by_role("button", name="Sign in").click()
    page.wait_for_url("**/console/tasks", timeout=60000)
    page.wait_for_timeout(3000)

    routes = [
        "/", "/self-hosting", "/privacy-policy", "/user-agreement", "/playground",
        "/console/tasks", "/console/files", "/console/gitbot", "/console/terminal",
        "/console/ide", "/console/project/00000000-0000-0000-0000-000000000000",
        "/console/task/00000000-0000-0000-0000-000000000000",
        "/manager/overview", "/manager/projects", "/manager/tasks", "/manager/conversations",
        "/manager/members", "/manager/skills", "/manager/mcp", "/manager/settings", "/manager/logs",
        "/manager/license", "/tasks/public", "/sharedterminal", "/nonexistent-route",
    ]
    for path in routes:
        note_errors(page, path)
        try:
            page.goto(BASE + path, wait_until="domcontentloaded", timeout=45000)
            page.wait_for_timeout(1800)
            body = " ".join(page.locator("body").inner_text().split())
            report["routes"].append({"path": path, "url": page.url, "head": body[:260]})
            if path in ("/console/tasks", "/manager/overview", "/manager/settings", "/console/gitbot", "/console/files"):
                name = path.strip("/").replace("/", "_") or "home"
                page.screenshot(path=str(OUT / f"e2e-{name}.png"), full_page=False)
        except Exception as e:
            report["routes"].append({"path": path, "error": str(e)[:200]})

    # settings dialog discovery
    page.goto(BASE + "/console/tasks", wait_until="networkidle", timeout=60000)
    page.wait_for_timeout(2000)
    try:
        page.get_by_role("button", name="Settings").first.click()
        page.wait_for_timeout(1500)
        names = page.get_by_role("button").all_inner_texts()
        report["settings"]["nav_buttons"] = [n.strip() for n in names if n.strip()][:40]
        page.screenshot(path=str(OUT / "e2e-settings.png"))
    except Exception as e:
        report["settings"]["error"] = str(e)[:300]

    browser.close()

(OUT / "e2e-discovery.json").write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
for r in report["routes"]:
    print(r.get("path"), "->", r.get("url", "ERR"), "|", r.get("head", r.get("error", ""))[:150])
print("settings buttons:", report["settings"].get("nav_buttons"))
print("errors:", len(report["errors"]))
for e in report["errors"][:15]:
    print(" ", e["where"], e["type"], e["text"][:150])
