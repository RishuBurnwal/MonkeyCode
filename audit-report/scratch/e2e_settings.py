import json
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(r"C:\Users\rishu\Desktop\MonkeyCode")
OUT = ROOT / "audit-report" / "evidence"
EXE = Path.home() / "AppData" / "Local" / "ms-playwright" / "chromium-1255" / "chrome-win64" / "chrome.exe"
BASE = "http://localhost:11180"
EMAIL = "admin@monkeycode.local"
PASSWORD = "MonkeyCode123!"
R = {}


def body(page):
    return " ".join(page.locator("body").inner_text(timeout=10000).split())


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
    page.wait_for_timeout(700)


def dialog_text(page):
    return " ".join(page.get_by_role("dialog").last.inner_text().split())[:400]


with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, executable_path=str(EXE))
    ctx = browser.new_context(viewport={"width": 1440, "height": 900})
    page = ctx.new_page()
    login(page)

    # theme via dropdown
    html = page.locator("html")
    page.get_by_role("button", name="Toggle theme").click()
    page.wait_for_timeout(500)
    R["theme_menu"] = [b.strip() for b in page.get_by_role("menuitem").all_inner_texts()]
    page.get_by_role("menuitem", name="Dark").click()
    page.wait_for_timeout(800)
    R["theme"] = {"after_dark": html.get_attribute("class"),
                  "storage": page.evaluate("localStorage.getItem('monkeycode-theme')")}
    page.reload(wait_until="domcontentloaded")
    page.wait_for_timeout(1500)
    R["theme"]["after_reload"] = html.get_attribute("class")
    page.get_by_role("button", name="Toggle theme").click()
    page.wait_for_timeout(400)
    page.get_by_role("menuitem", name="Light").click()
    page.wait_for_timeout(500)

    # task empty validation
    page.get_by_role("button", name="Start task").click()
    page.wait_for_timeout(1000)
    d = page.get_by_role("dialog")
    start = d.get_by_role("button", name="Start task", exact=True)
    R["task_start_disabled_empty"] = start.is_disabled()
    page.keyboard.press("Escape")
    page.wait_for_timeout(500)

    # project create validation
    page.get_by_role("button", name="Add project").click()
    page.wait_for_timeout(1000)
    d = page.get_by_role("dialog")
    create = d.get_by_role("button", name="Create", exact=True)
    R["project_create_disabled"] = create.is_disabled()
    R["project_dialog"] = dialog_text(page)
    page.keyboard.press("Escape")
    page.wait_for_timeout(500)

    # notifications empty validation
    open_settings(page, "Notifications")
    page.get_by_role("button", name="Add receiver").click()
    page.wait_for_timeout(800)
    add = page.get_by_role("dialog").last.get_by_role("button", name="Add", exact=True)
    R["receiver_add_disabled_empty"] = add.is_disabled()
    try:
        add.click(timeout=2500)
        page.wait_for_timeout(1200)
        R["receiver_empty_result"] = body(page)[-300:]
    except Exception as e:
        R["receiver_empty_result"] = "click blocked: " + str(e)[:120]
    page.keyboard.press("Escape")
    page.wait_for_timeout(400)

    # mcp empty validation
    open_settings(page, "MCP and tools")
    page.get_by_role("button", name="Add", exact=True).first.click()
    page.wait_for_timeout(800)
    madd = page.get_by_role("dialog").last.get_by_role("button", name="Add", exact=True)
    R["mcp_add_disabled_empty"] = madd.is_disabled()
    try:
        madd.click(timeout=2500)
        page.wait_for_timeout(1200)
        R["mcp_empty_result"] = body(page)[-300:]
    except Exception as e:
        R["mcp_empty_result"] = "click blocked: " + str(e)[:120]
    page.keyboard.press("Escape")
    page.wait_for_timeout(400)

    # model empty save
    open_settings(page, "AI models")
    page.get_by_role("button", name="Bind", exact=True).first.click()
    page.wait_for_timeout(800)
    dlg = page.get_by_role("dialog").last
    save = dlg.get_by_role("button", name="Save", exact=True)
    R["model_save_disabled_empty"] = save.is_disabled()
    try:
        save.click(timeout=2500)
        page.wait_for_timeout(1200)
        R["model_empty_result"] = body(page)[-300:]
    except Exception as e:
        R["model_empty_result"] = "click blocked: " + str(e)[:120]
    page.keyboard.press("Escape")
    page.keyboard.press("Escape")

    # manager settings sections
    ctx2 = browser.new_context(viewport={"width": 1440, "height": 1200})
    mp = ctx2.new_page()
    mp.goto(BASE + "/login", wait_until="networkidle", timeout=60000)
    mp.get_by_role("tab", name="Admin").click()
    mp.locator("#email").fill(EMAIL)
    mp.locator("#password").fill(PASSWORD)
    cb = mp.get_by_role("checkbox")
    if not cb.is_checked():
        cb.click()
    mp.get_by_role("button", name="Sign in").click()
    mp.wait_for_url("**/manager/**", timeout=60000)
    mp.wait_for_timeout(2000)
    mp.goto(BASE + "/manager/settings", wait_until="domcontentloaded", timeout=45000)
    mp.wait_for_timeout(2500)
    R["manager_settings"] = body(mp)[:1200]
    mp.screenshot(path=str(OUT / "manager-settings-full.png"), full_page=True)

    mp.goto(BASE + "/manager/logs", wait_until="domcontentloaded", timeout=45000)
    mp.wait_for_timeout(2500)
    R["manager_logs"] = body(mp)[:700]
    mp.screenshot(path=str(OUT / "manager-logs.png"))

    ctx2.close()
    browser.close()

(OUT / "e2e-settings.json").write_text(json.dumps(R, indent=2, ensure_ascii=False), encoding="utf-8")
print(json.dumps(R, indent=2, ensure_ascii=False)[:4000])
