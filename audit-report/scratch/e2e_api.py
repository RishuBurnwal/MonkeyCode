import json
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(r"C:\Users\rishu\Desktop\MonkeyCode")
OUT = ROOT / "audit-report" / "evidence"
EXE = Path.home() / "AppData" / "Local" / "ms-playwright" / "chromium-1255" / "chrome-win64" / "chrome.exe"
BASE = "http://localhost:11180"
EMAIL = "admin@monkeycode.local"
PASSWORD = "MonkeyCode123!"


def login(page, manager=False):
    page.goto(BASE + "/login", wait_until="networkidle", timeout=60000)
    if manager:
        page.get_by_role("tab", name="Admin").click()
        page.locator("#email").fill(EMAIL)
        page.locator("#password").fill(PASSWORD)
    else:
        page.get_by_role("button", name="Email and Password").click()
        page.get_by_placeholder("monkeycode@example.com").fill(EMAIL)
        page.get_by_placeholder("************").fill(PASSWORD)
    cb = page.get_by_role("checkbox")
    if not cb.is_checked():
        cb.click()
    page.get_by_role("button", name="Sign in").click()
    page.wait_for_url("**/manager/**" if manager else "**/console/tasks", timeout=60000)
    page.wait_for_timeout(1500)


def probe(page, path):
    r = page.request.get(BASE + path)
    try:
        body = r.text()[:300]
    except Exception:
        body = ""
    return {"path": path, "status": r.status, "body": body}


res = {"anonymous": [], "user": [], "manager": [], "pprof": []}

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, executable_path=str(EXE))

    anon = browser.new_context()
    ap = anon.new_page()
    for path in ("/api/v1/server/config", "/api/v1/users/status", "/api/v1/users/hosts",
                 "/api/v1/users/wallet", "/api/v1/teams/hosts", "/api/v1/users/tasks",
                 "/api/v1/users/projects"):
        res["anonymous"].append(probe(ap, path))
    ap.goto(BASE + "/", wait_until="domcontentloaded")
    anon.close()

    uctx = browser.new_context()
    up = uctx.new_page()
    login(up)
    for path in ("/api/v1/users/status", "/api/v1/users/hosts", "/api/v1/users/wallet",
                 "/api/v1/users/wallet/checkin", "/api/v1/teams/hosts", "/api/v1/teams/users",
                 "/api/v1/users/tasks", "/api/v1/users/projects", "/api/v1/users/models"):
        res["user"].append(probe(up, path))
    uctx.close()

    mctx = browser.new_context()
    mp = mctx.new_page()
    login(mp, manager=True)
    for path in ("/api/v1/teams/users", "/api/v1/teams/hosts", "/api/v1/teams/projects",
                 "/api/v1/teams/tasks", "/api/v1/teams/models", "/api/v1/teams/licenses",
                 "/api/v1/users/hosts"):
        res["manager"].append(probe(mp, path))
    mctx.close()

    # pprof is served by the backend directly, not Vite
    pctx = browser.new_context()
    pp = pctx.new_page()
    for path in ("/debug/pprof/", "/debug/pprof/goroutine?debug=1", "/metrics"):
        try:
            r = pp.request.get("http://localhost:8888" + path, timeout=10000)
            res["pprof"].append({"path": path, "status": r.status, "head": r.text()[:120]})
        except Exception as e:
            res["pprof"].append({"path": path, "error": str(e)[:120]})
    pctx.close()
    browser.close()

(OUT / "api-probes.json").write_text(json.dumps(res, indent=2, ensure_ascii=False), encoding="utf-8")
for group, items in res.items():
    print("==", group)
    for it in items:
        print(" ", it.get("path"), it.get("status"), it.get("error", ""), (it.get("body") or it.get("head") or "")[:160].replace("\n", " "))
