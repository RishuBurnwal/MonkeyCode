import json
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(r"C:\Users\rishu\Desktop\MonkeyCode")
OUT = ROOT / "audit-report" / "evidence"
EXE = Path.home() / "AppData" / "Local" / "ms-playwright" / "chromium-1255" / "chrome-win64" / "chrome.exe"
BASE = "http://localhost:11180"
EMAIL = "admin@monkeycode.local"
PASSWORD = "MonkeyCode123!"
R = {"steps": {}, "http": [], "page_errors": []}


def txt(page, sel="body"):
    try:
        return " ".join(page.locator(sel).first.inner_text(timeout=8000).split())
    except Exception as e:
        return "ERR " + str(e)[:120]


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
    for attempt in range(2):
        try:
            page.keyboard.press("Escape")
            page.wait_for_timeout(400)
            page.get_by_role("button", name="Settings").first.click(timeout=8000)
            break
        except Exception:
            page.goto(BASE + "/console/tasks", wait_until="domcontentloaded", timeout=45000)
            page.wait_for_timeout(1500)
    page.wait_for_timeout(900)
    page.get_by_role("button", name=section, exact=True).click()
    page.wait_for_timeout(900)


with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, executable_path=str(EXE))
    ctx = browser.new_context(viewport={"width": 1440, "height": 900})
    page = ctx.new_page()
    page.on("pageerror", lambda e: R["page_errors"].append(str(e)[:200]))
    page.on("response", lambda r: R["http"].append({"status": r.status, "url": r.url[:200]}) if r.status >= 400 else None)
    login(page)

    # theme
    html = page.locator("html")
    before = html.get_attribute("class")
    names = [n.strip() for n in page.get_by_role("button").all_inner_texts() if "theme" in n.lower()]
    try:
        page.get_by_role("button", name="Toggle theme").click()
        page.wait_for_timeout(800)
        R["steps"]["theme"] = {"buttons": names, "before": before, "after": html.get_attribute("class")}
        page.keyboard.press("Escape")
        page.wait_for_timeout(400)
    except Exception as e:
        R["steps"]["theme"] = {"buttons": names, "error": str(e)[:200]}

    # start task modal
    page.get_by_role("button", name="Start task").click()
    page.wait_for_timeout(1200)
    dialog = page.get_by_role("dialog")
    R["steps"]["task_dialog"] = {
        "text": txt(page, "[role=dialog]")[:500],
        "placeholders": [page.locator("input,textarea").nth(i).get_attribute("placeholder") for i in range(page.locator("input,textarea").count())][:8],
    }
    try:
        dialog.get_by_role("button", name="Start task", exact=True).click()
        page.wait_for_timeout(1500)
        R["steps"]["task_empty_submit"] = txt(page)[:400]
        page.screenshot(path=str(OUT / "task-empty-submit2.png"))
    except Exception as e:
        R["steps"]["task_empty_submit"] = "ERR " + str(e)[:200]
    page.keyboard.press("Escape")
    page.wait_for_timeout(600)

    # add project
    try:
        page.get_by_role("button", name="Add project").click()
        page.wait_for_timeout(1200)
        d = page.get_by_role("dialog")
        R["steps"]["project_dialog"] = {"text": txt(page, "[role=dialog]")[:500],
                                        "inputs": page.locator("input,textarea").count(),
                                        "buttons": [b.strip() for b in d.get_by_role("button").all_inner_texts() if b.strip()]}
        page.screenshot(path=str(OUT / "project-dialog.png"))
        # submit default (empty)
        for name in ("Create", "Add", "Save", "Create project"):
            try:
                d.get_by_role("button", name=name, exact=True).click()
                page.wait_for_timeout(1200)
                R["steps"]["project_empty_submit"] = txt(page)[:400]
                break
            except Exception:
                continue
        page.keyboard.press("Escape")
    except Exception as e:
        R["steps"]["project_dialog"] = "ERR " + str(e)[:200]

    # notifications add receiver
    open_settings(page, "Notifications")
    try:
        page.get_by_role("button", name="Add receiver").click()
        page.wait_for_timeout(1000)
        d = page.get_by_role("dialog")
        R["steps"]["receiver_dialog"] = {"text": txt(page, "[role=dialog]")[:500],
                                         "buttons": [b.strip() for b in d.get_by_role("button").all_inner_texts() if b.strip()]}
        page.screenshot(path=str(OUT / "receiver-dialog.png"))
        page.keyboard.press("Escape")
    except Exception as e:
        R["steps"]["receiver_dialog"] = "ERR " + str(e)[:200]
    page.keyboard.press("Escape")

    # models bind
    open_settings(page, "AI models")
    try:
        page.get_by_role("button", name="Bind", exact=True).first.click()
        page.wait_for_timeout(1000)
        R["steps"]["model_dialog"] = txt(page, "[role=dialog]")[:600]
        page.screenshot(path=str(OUT / "model-dialog.png"))
        page.keyboard.press("Escape")
    except Exception as e:
        R["steps"]["model_dialog"] = "ERR " + str(e)[:200]
    page.keyboard.press("Escape")

    # git identity bind dialog
    open_settings(page, "Git identities")
    try:
        page.get_by_role("button", name="Bind", exact=True).first.click()
        page.wait_for_timeout(1000)
        R["steps"]["git_bind_dialog"] = txt(page, "[role=dialog]")[:600]
        page.screenshot(path=str(OUT / "git-bind-dialog.png"))
        page.keyboard.press("Escape")
    except Exception as e:
        R["steps"]["git_bind_dialog"] = "ERR " + str(e)[:200]
    page.keyboard.press("Escape")

    # MCP add dialog
    open_settings(page, "MCP and tools")
    try:
        page.get_by_role("button", name="Add", exact=True).first.click()
        page.wait_for_timeout(1000)
        R["steps"]["mcp_dialog"] = txt(page, "[role=dialog]")[:600]
        page.screenshot(path=str(OUT / "mcp-dialog.png"))
        page.keyboard.press("Escape")
    except Exception as e:
        R["steps"]["mcp_dialog"] = "ERR " + str(e)[:200]

    # files New menu
    page.goto(BASE + "/console/files", wait_until="domcontentloaded", timeout=45000)
    page.wait_for_timeout(2000)
    try:
        page.get_by_role("button", name="New", exact=True).click()
        page.wait_for_timeout(700)
        R["steps"]["files_new_menu"] = txt(page)[:400]
        page.screenshot(path=str(OUT / "files-new-menu.png"))
        page.keyboard.press("Escape")
    except Exception as e:
        R["steps"]["files_new_menu"] = "ERR " + str(e)[:200]

    # gitbot tabs
    page.goto(BASE + "/console/gitbot", wait_until="domcontentloaded", timeout=45000)
    page.wait_for_timeout(1800)
    R["steps"]["gitbot"] = {"text": txt(page)[:400],
                            "tabs": [t.strip() for t in page.get_by_role("tab").all_inner_texts()]}

    browser.close()

(OUT / "e2e-dialogs.json").write_text(json.dumps(R, indent=2, ensure_ascii=False), encoding="utf-8")
for k, v in R["steps"].items():
    print("==", k)
    print(str(v)[:500])
print("page errors:", R["page_errors"][:5])
print("http:", sorted({(e["status"], e["url"]) for e in R["http"]})[:15])
