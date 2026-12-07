import json
import re
from collections import Counter
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(r"C:\Users\rishu\Desktop\MonkeyCode")
OUT = ROOT / "audit-report" / "evidence"
EXE = Path.home() / "AppData" / "Local" / "ms-playwright" / "chromium-1255" / "chrome-win64" / "chrome.exe"
BASE = "http://localhost:11180"
EMAIL = "admin@monkeycode.local"
PASSWORD = "MonkeyCode123!"

R = {"console": [], "page_errors": [], "failed_requests": [], "routes": []}
TRACE_RE = re.compile(r"trace_id: ([0-9a-f]{32})")
traces = set()


def on_console(where):
    def handler(msg):
        if msg.type not in ("error", "warning"):
            return
        text = msg.text
        entry = {"where": where, "type": msg.type, "text": text[:500], "location": msg.location}
        R["console"].append(entry)
        for m in TRACE_RE.finditer(text):
            traces.add(m.group(1))
    return handler


def on_response(where):
    def handler(resp):
        if resp.status >= 400:
            R["failed_requests"].append({"where": where, "status": resp.status, "url": resp.url[:250]})
    return handler


def attach(page, where):
    page.on("console", on_console(where))
    page.on("pageerror", lambda e: R["page_errors"].append({"where": where, "text": str(e)[:400]}))
    page.on("response", on_response(where))


def body_text(page):
    try:
        return " ".join(page.locator("body").inner_text(timeout=8000).split())
    except Exception as e:
        return "ERR " + str(e)[:100]


with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, executable_path=str(EXE))
    ctx = browser.new_context(viewport={"width": 1440, "height": 900})
    page = ctx.new_page()

    # --- anonymous routes (pre-login console errors) ---
    for path in ("/", "/login", "/self-hosting", "/playground"):
        attach(page, "anon:" + path)
        page.goto(BASE + path, wait_until="networkidle", timeout=60000)
        page.wait_for_timeout(1200)
        R["routes"].append({"path": path, "auth": "anon", "title": page.title()})

    # --- login ---
    attach(page, "login-flow")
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

    # --- authenticated console routes ---
    console_routes = [
        "/console/tasks",
        "/console/files",
        "/console/gitbot",
        "/console/terminal",
        "/console/ide",
        "/console/task/00000000-0000-0000-0000-000000000000",
        "/console/project/00000000-0000-0000-0000-000000000000",
        "/manager/overview",
        "/manager/projects",
        "/manager/tasks",
        "/manager/conversations",
        "/manager/members",
        "/manager/skills",
        "/manager/mcp",
        "/manager/settings",
        "/manager/logs",
    ]
    for path in console_routes:
        ctx2 = ctx
        pg = ctx2.new_page()
        attach(pg, "auth:" + path)
        try:
            pg.goto(BASE + path, wait_until="networkidle", timeout=60000)
            pg.wait_for_timeout(1800)
            R["routes"].append({"path": path, "auth": "user", "title": pg.title(), "head": body_text(pg)[:120]})
        except Exception as e:
            R["routes"].append({"path": path, "auth": "user", "error": str(e)[:150]})
        pg.close()

    # --- open settings dialog sections (console errors while interacting) ---
    sp = ctx.new_page()
    attach(sp, "settings-dialog")
    sp.goto(BASE + "/console/tasks", wait_until="networkidle", timeout=60000)
    sp.wait_for_timeout(1200)
    try:
        sp.get_by_role("button", name="Settings").first.click(timeout=10000)
        sp.wait_for_timeout(800)
        for section in ("Git identities", "MCP and tools", "AI models", "System images", "Hosts", "Development environments", "Notifications", "Account"):
            try:
                sp.get_by_role("button", name=section, exact=True).click(timeout=5000)
                sp.wait_for_timeout(900)
            except Exception as e:
                R["console"].append({"where": "settings-dialog", "type": "harness", "text": str(e)[:150]})
    except Exception as e:
        R["console"].append({"where": "settings-dialog", "type": "harness", "text": str(e)[:150]})
    sp.close()

    browser.close()

# --- summary ---
err_only = [c for c in R["console"] if c["type"] == "error"]
warn_only = [c for c in R["console"] if c["type"] == "warning"]

def classify(entry):
    t = entry["text"]
    if "contentscript.js" in t or "ObjectMultiplex" in t or "MaxListenersExceeded" in t:
        return "browser-extension"
    if "401 (Unauthorized)" in t:
        return "http-401"
    if "404 (Not Found)" in t:
        return "http-404"
    if "500 (Internal Server Error)" in t:
        return "http-500"
    if "Failed to load resource" in t:
        return "http-other"
    if "React DevTools" in t:
        return "info-devtools"
    return "app-js"

buckets = Counter(classify(e) for e in err_only)
R["summary"] = {
    "total_console_errors": len(err_only),
    "total_console_warnings": len(warn_only),
    "page_errors": len(R["page_errors"]),
    "failed_requests": len(R["failed_requests"]),
    "buckets": dict(buckets),
    "trace_ids_seen": sorted(traces),
}

(OUT / "console-errors.json").write_text(json.dumps(R, indent=2, ensure_ascii=False), encoding="utf-8")
print(json.dumps(R["summary"], indent=2))
print("\n== non-http / app-js console errors ==")
for e in err_only:
    if classify(e) == "app-js":
        print(" ", e["where"], "|", e["text"][:220])
print("\n== warnings (first 10) ==")
for e in warn_only[:10]:
    print(" ", e["where"], "|", e["text"][:180])
print("\n== page errors ==")
for e in R["page_errors"]:
    print(" ", e["where"], "|", e["text"][:220])
print("\n== failed request url x status counts ==")
fc = Counter((f["status"], f["url"].split("?")[0]) for f in R["failed_requests"])
for (status, url), n in fc.most_common(25):
    print(" ", status, n, url)
