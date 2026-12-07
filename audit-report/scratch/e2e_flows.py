import json
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(r"C:\Users\rishu\Desktop\MonkeyCode")
OUT = ROOT / "audit-report" / "evidence"
EXE = Path.home() / "AppData" / "Local" / "ms-playwright" / "chromium-1255" / "chrome-win64" / "chrome.exe"
BASE = "http://localhost:11180"
EMAIL = "admin@monkeycode.local"
PASSWORD = "MonkeyCode123!"

report = {"user": {}, "manager": {}, "http_errors": [], "page_errors": []}


def attach(page, where):
    page.on("pageerror", lambda e: report["page_errors"].append({"where": where, "text": str(e)[:300]}))
    page.on("response", lambda r: report["http_errors"].append({"where": where, "status": r.status, "url": r.url[:220]})
            if r.status >= 400 else None)


def login_user(page):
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


def login_manager(page):
    page.goto(BASE + "/login", wait_until="networkidle", timeout=60000)
    page.get_by_role("tab", name="Admin").click()
    page.locator("#email").fill(EMAIL)
    page.locator("#password").fill(PASSWORD)
    cb = page.get_by_role("checkbox")
    if not cb.is_checked():
        cb.click()
    page.get_by_role("button", name="Sign in").click()
    page.wait_for_url("**/manager/**", timeout=60000)
    page.wait_for_timeout(2500)


def body(page):
    return " ".join(page.locator("body").inner_text(timeout=15000).split())


with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, executable_path=str(EXE))

    # ---------- USER ----------
    ctx = browser.new_context(viewport={"width": 1440, "height": 900})
    page = ctx.new_page()
    attach(page, "user")
    login_user(page)
    report["user"]["landing"] = body(page)[:500]

    # settings sections
    page.get_by_role("button", name="Settings").first.click()
    page.wait_for_timeout(1200)
    sections = ["Git identities", "MCP and tools", "AI models", "System images", "Hosts",
                "Development environments", "Notifications", "Account"]
    report["user"]["settings"] = {}
    for name in sections:
        try:
            page.get_by_role("button", name=name, exact=True).click()
            page.wait_for_timeout(900)
            dialog_text = " ".join(page.get_by_role("dialog").inner_text().split())
            report["user"]["settings"][name] = dialog_text[:400]
            page.screenshot(path=str(OUT / f"settings-{name.lower().replace(' ', '-')}.png"))
        except Exception as e:
            report["user"]["settings"][name] = "ERROR: " + str(e)[:160]
    page.keyboard.press("Escape")
    page.wait_for_timeout(500)

    # start task form + validation
    page.get_by_role("button", name="Start task").click()
    page.wait_for_timeout(1200)
    report["user"]["task_form"] = {"body": body(page)[:600],
                                   "inputs": page.locator("input, textarea").count(),
                                   "buttons": [b.strip() for b in page.get_by_role("button").all_inner_texts() if b.strip()][:20]}
    try:
        page.get_by_role("button", name="Run").click()
        page.wait_for_timeout(1200)
        report["user"]["task_empty_submit"] = body(page)[:500]
        page.screenshot(path=str(OUT / "task-empty-submit.png"))
    except Exception as e:
        report["user"]["task_empty_submit"] = "ERROR: " + str(e)[:160]

    # add project dialog
    try:
        page.get_by_role("button", name="Add project").click()
        page.wait_for_timeout(1200)
        report["user"]["add_project"] = {"body": body(page)[:500],
                                         "buttons": [b.strip() for b in page.get_by_role("button").all_inner_texts() if b.strip()][:15]}
        page.screenshot(path=str(OUT / "add-project.png"))
        page.keyboard.press("Escape")
    except Exception as e:
        report["user"]["add_project"] = "ERROR: " + str(e)[:160]

    # invalid detail routes
    for path in ("/console/task/00000000-0000-0000-0000-000000000000",
                 "/console/project/00000000-0000-0000-0000-000000000000"):
        page.goto(BASE + path, wait_until="domcontentloaded", timeout=45000)
        page.wait_for_timeout(1500)
        report["user"][path] = body(page)[:300]

    # theme toggle
    try:
        before = page.locator("html").get_attribute("class")
        page.get_by_role("button", name="Toggle theme").click()
        page.wait_for_timeout(700)
        after = page.locator("html").get_attribute("class")
        report["user"]["theme"] = {"before": before, "after": after}
    except Exception as e:
        report["user"]["theme"] = "ERROR: " + str(e)[:160]
    ctx.close()

    # ---------- MANAGER ----------
    ctx = browser.new_context(viewport={"width": 1440, "height": 900})
    page = ctx.new_page()
    attach(page, "manager")
    login_manager(page)
    report["manager"]["landing_url"] = page.url
    report["manager"]["overview"] = body(page)[:600]
    page.screenshot(path=str(OUT / "manager-overview.png"))

    for path in ("/manager/projects", "/manager/tasks", "/manager/conversations", "/manager/members",
                 "/manager/skills", "/manager/mcp", "/manager/settings", "/manager/logs", "/manager/license"):
        page.goto(BASE + path, wait_until="domcontentloaded", timeout=45000)
        page.wait_for_timeout(1600)
        report["manager"][path] = {"url": page.url, "head": body(page)[:350]}
        page.screenshot(path=str(OUT / f"manager-{path.split('/')[-1]}.png"))

    browser.close()

# dedupe http errors
dedup = {}
for e in report["http_errors"]:
    key = (e["status"], e["url"])
    dedup[key] = dedup.get(key, 0) + 1
report["http_error_summary"] = [{"status": k[0], "url": k[1], "count": v} for k, v in
                                sorted(dedup.items(), key=lambda x: (-x[1], x[0][0]))[:40]]

(OUT / "e2e-flows.json").write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")

print("USER landing:", report["user"]["landing"][:160])
for k, v in report["user"]["settings"].items():
    print("SETTING", k, "->", v[:120])
print("TASK form inputs:", report["user"]["task_form"]["inputs"], "buttons:", report["user"]["task_form"]["buttons"][:8])
print("TASK empty:", report["user"]["task_empty_submit"][:160])
print("ADD PROJECT:", report["user"]["add_project"])
print("THEME:", report["user"].get("theme"))
print("INVALID TASK:", report["user"]["/console/task/00000000-0000-0000-0000-000000000000"][:120])
print("INVALID PROJECT:", report["user"]["/console/project/00000000-0000-0000-0000-000000000000"][:120])
print("MANAGER url:", report["manager"]["landing_url"])
print("MANAGER overview:", report["manager"]["overview"][:200])
for pth, val in report["manager"].items():
    if pth.startswith("/manager"):
        print("MGR", pth, "->", str(val)[:150])
print("page errors:", len(report["page_errors"]))
print("http error summary:")
for e in report["http_error_summary"][:20]:
    print(" ", e["status"], e["count"], e["url"])
