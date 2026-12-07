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


def toasts(page):
    return [t.strip() for t in page.locator("[data-sonner-toast]").all_inner_texts()]


def login(page, manager=False, password=PASSWORD):
    page.goto(BASE + "/login", wait_until="networkidle", timeout=60000)
    if manager:
        page.get_by_role("tab", name="Admin").click()
        page.locator("#email").fill(EMAIL)
        page.locator("#password").fill(password)
    else:
        page.get_by_role("button", name="Email and Password").click()
        page.get_by_placeholder("monkeycode@example.com").fill(EMAIL)
        page.get_by_placeholder("************").fill(password)
    cb = page.get_by_role("checkbox")
    if not cb.is_checked():
        cb.click()
    page.get_by_role("button", name="Sign in").click()


def open_settings(page, section):
    page.keyboard.press("Escape")
    page.wait_for_timeout(300)
    page.get_by_role("button", name="Settings").first.click(timeout=8000)
    page.wait_for_timeout(700)
    page.get_by_role("button", name=section, exact=True).click()
    page.wait_for_timeout(700)


with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, executable_path=str(EXE))

    # wrong password
    ctx0 = browser.new_context(viewport={"width": 1440, "height": 900})
    p0 = ctx0.new_page()
    login(p0, password="WrongPassword!123")
    p0.wait_for_timeout(4000)
    R["wrong_password"] = {"url": p0.url, "toasts": toasts(p0), "body": p0.locator("body").inner_text()[:200]}
    ctx0.close()

    ctx = browser.new_context(viewport={"width": 1440, "height": 900})
    page = ctx.new_page()
    login(page)
    page.wait_for_url("**/console/tasks", timeout=60000)
    page.wait_for_timeout(2000)

    # MCP empty submit
    open_settings(page, "MCP and tools")
    page.get_by_role("button", name="Add", exact=True).first.click()
    page.wait_for_timeout(700)
    page.get_by_role("dialog").last.get_by_role("button", name="Add", exact=True).click()
    page.wait_for_timeout(700)
    R["mcp_empty"] = toasts(page)
    page.screenshot(path=str(OUT / "mcp-empty-submit.png"))
    page.keyboard.press("Escape")
    page.keyboard.press("Escape")

    # terminal new connection
    page.goto(BASE + "/console/terminal", wait_until="domcontentloaded", timeout=45000)
    page.wait_for_timeout(1800)
    try:
        page.get_by_role("button", name="New connection").click()
        page.wait_for_timeout(900)
        R["terminal_dialog"] = " ".join(page.get_by_role("dialog").last.inner_text().split())[:400]
        page.screenshot(path=str(OUT / "terminal-new-connection.png"))
        page.keyboard.press("Escape")
    except Exception as e:
        R["terminal_dialog"] = "ERR " + str(e)[:160]

    # files create folder dialog (cancel, no write)
    page.goto(BASE + "/console/files", wait_until="domcontentloaded", timeout=45000)
    page.wait_for_timeout(1500)
    try:
        page.get_by_role("button", name="New", exact=True).click()
        page.wait_for_timeout(400)
        page.get_by_role("menuitem", name="Create folder").click()
        page.wait_for_timeout(700)
        R["create_folder_dialog"] = " ".join(page.get_by_role("dialog").last.inner_text().split())[:300]
        page.keyboard.press("Escape")
    except Exception as e:
        R["create_folder_dialog"] = "ERR " + str(e)[:160]

    ctx.close()

    # manager task policy boundary
    ctx2 = browser.new_context(viewport={"width": 1440, "height": 1200})
    mp = ctx2.new_page()
    login(mp, manager=True)
    mp.wait_for_url("**/manager/**", timeout=60000)
    mp.wait_for_timeout(2000)
    mp.goto(BASE + "/manager/settings", wait_until="domcontentloaded", timeout=45000)
    mp.wait_for_timeout(2500)
    inputs = mp.locator("input[type=number], input")
    R["manager_input_count"] = inputs.count()
    R["manager_inputs"] = [inputs.nth(i).input_value() for i in range(min(inputs.count(), 12))]
    # find concurrency input, set 0, capture validity (do not save)
    try:
        conc = mp.locator("input").filter(has=mp.locator("xpath=.")).first
    except Exception:
        pass
    mp.screenshot(path=str(OUT / "manager-settings-top.png"))
    ctx2.close()

    browser.close()

(OUT / "e2e-validation.json").write_text(json.dumps(R, indent=2, ensure_ascii=False), encoding="utf-8")
print(json.dumps(R, indent=2, ensure_ascii=False)[:4000])
