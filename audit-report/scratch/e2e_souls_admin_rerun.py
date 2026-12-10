"""LIVE UI end-to-end test: Settings -> Agent (souls) + Settings -> Admin panel.

Reuses the working login/settings-dialog code from scratch/e2e_agent_settings.py.
Produces audit-report/evidence/e2e-agent-souls-admin.{json,log} + screenshots.
"""
import json
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(r"C:\Users\rishu\Desktop\MonkeyCode")
OUT = ROOT / "audit-report" / "evidence"
EXE = Path.home() / "AppData" / "Local" / "ms-playwright" / "chromium-1255" / "chrome-win64" / "chrome.exe"
if not EXE.exists():
    for v in ("1248", "1243", "1255"):
        cand = Path.home() / "AppData" / "Local" / "ms-playwright" / f"chromium-{v}" / "chrome-win64" / "chrome.exe"
        if cand.exists():
            EXE = cand
            break
BASE = "http://localhost:11180"
EMAIL = "admin@monkeycode.local"
PASSWORD = "MonkeyCode123!"
MANAGER_URL = BASE + "/manager"

NAV = [
    ("identities", "Git identities"),
    ("tools-mcp", "MCP and tools"),
    ("models", "AI models"),
    ("agent", "Agent"),
    ("admin", "Admin"),
    ("images", "System images"),
    ("hosts", "Hosts"),
    ("vms", "Development environments"),
    ("notifications", "Notifications"),
    ("account", "Account"),
]

R = {}
LOG = []
console_errors = []
page_errors = []
failed_requests = []


def rec(label, data):
    LOG.append(f"--- {label} ---")
    LOG.append(json.dumps(data, indent=2, ensure_ascii=False, default=str))


def log(line=""):
    LOG.append(line)
    print(line)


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


def open_settings(page, section_label="Agent"):
    page.keyboard.press("Escape")
    page.wait_for_timeout(300)
    page.get_by_role("button", name="Settings").first.click(timeout=8000)
    page.wait_for_timeout(700)
    dlg = page.get_by_role("dialog").last
    if section_label:
        dlg.get_by_role("button", name=section_label, exact=True).click()
        page.wait_for_timeout(900)
    return dlg


TICK_SEL = "svg.lucide-circle-check, svg.lucide-circle-check-big, svg.lucide-check-circle-2"


def soul_rows(dlg):
    return dlg.locator("div.flex.items-start.gap-3.rounded-md.border.p-3")


def row_by_name(dlg, name):
    return soul_rows(dlg).filter(has_text=name).first


with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, executable_path=str(EXE))
    ctx = browser.new_context(viewport={"width": 1440, "height": 1000})

    # Stub navigator.clipboard.writeText to record copies (step 11).
    ctx.add_init_script(
        """
        window.__copied = [];
        try {
          Object.defineProperty(navigator, 'clipboard', {
            configurable: true,
            value: {
              writeText: (t) => { window.__copied.push(String(t)); return Promise.resolve(); },
              readText: () => Promise.resolve('')
            }
          });
        } catch (e) {}
        """
    )

    page = ctx.new_page()
    page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: page_errors.append(str(e)[:400]))
    page.on("requestfailed", lambda r: failed_requests.append(f"{r.method} {r.url} :: {r.failure}"))
    page.on("dialog", lambda d: d.accept())

    log("=========================================================")
    log(f"MonkeyCode LIVE UI e2e - Agent souls + Admin panel")
    log(f"base={BASE}  time={time.strftime('%Y-%m-%d %H:%M:%S')}")
    log("=========================================================")

    login(page)
    log("logged in OK")

    # =================== open Agent tab ===================
    dlg = open_settings(page, "Agent")
    dlg_text = dlg.inner_text()

    # ---- cleanup any leftovers from previous runs ----
    for _ in range(6):
        leftovers = soul_rows(dlg).filter(has_text="UI Soul")
        if leftovers.count() == 0:
            break
        try:
            leftovers.first.get_by_label("Delete").click()
            page.wait_for_timeout(1200)
        except Exception:
            break

    # ---- Step 1: fallback toggle + model select present ----
    toggle_present = dlg.get_by_label("Automatic API fallback").count() > 0
    model_select_present = dlg.get_by_text("Fallback model", exact=False).count() > 0
    R["1"] = {
        "ok": bool(toggle_present and model_select_present),
        "detail": {
            "fallback_toggle_present": toggle_present,
            "fallback_model_select_present": model_select_present,
        },
    }
    rec("step1", R["1"])

    # ---- Step 2: souls list renders; one active tick = built-in; built-in no edit/delete ----
    rows = soul_rows(dlg)
    row_count = rows.count()
    tick_count = dlg.locator(TICK_SEL).count()
    built_in_row = dlg.locator("div.flex.items-start.gap-3.rounded-md.border.p-3").filter(has_text="Built-in")
    bi_count = built_in_row.count()
    bi_has_edit = bi_count > 0 and built_in_row.first.get_by_label("Edit").count() > 0
    bi_has_delete = bi_count > 0 and built_in_row.first.get_by_label("Delete").count() > 0
    bi_tick = bi_count > 0 and built_in_row.first.locator(TICK_SEL).count() > 0
    R["2"] = {
        "ok": bool(row_count >= 1 and tick_count == 1 and bi_count == 1 and bi_tick and not bi_has_edit and not bi_has_delete),
        "detail": {
            "soul_row_count": row_count,
            "active_tick_count": tick_count,
            "builtin_row_count": bi_count,
            "builtin_has_active_tick": bi_tick,
            "builtin_has_edit_button": bi_has_edit,
            "builtin_has_delete_button": bi_has_delete,
        },
    }
    rec("step2", R["2"])
    page.screenshot(path=str(OUT / "e2e-souls-list.png"))

    # ---- Step 3: Add soul -> inline editor -> create UI Soul A ----
    count_before = row_count
    dlg.get_by_role("button", name="Add soul", exact=True).click()
    page.wait_for_timeout(600)
    editing_note = "inline editor appeared"
    name_input = dlg.locator("input[placeholder='Enter a name for this soul']")
    content_input = dlg.locator("textarea[placeholder='Enter the system prompt for this soul']")
    editor_present = name_input.count() > 0 and content_input.count() > 0
    if editor_present:
        name_input.first.fill("UI Soul A")
        content_input.first.fill("UI-SOUL-A")
        page.screenshot(path=str(OUT / "e2e-souls-editing.png"))
        dlg.get_by_role("button", name="Save", exact=True).last.click()
        page.wait_for_timeout(1500)
    else:
        editing_note = "editor inputs NOT found"
    row_a = row_by_name(dlg, "UI Soul A")
    count_after = soul_rows(dlg).count()
    R["3"] = {
        "ok": bool(editor_present and row_a.count() > 0 and count_after == count_before + 1),
        "detail": {
            "editor_present": editor_present,
            "note": editing_note,
            "count_before": count_before,
            "count_after": count_after,
            "row_UI_Soul_A_found": row_a.count() > 0,
        },
    }
    rec("step3", R["3"])

    # ---- Step 4: activate UI Soul A; tick moves; only one tick ----
    if row_a.count() > 0:
        row_a.get_by_label("Activate").click()
        page.wait_for_timeout(1500)
    tick_count4 = dlg.locator(TICK_SEL).count()
    row_a_tick = row_a.locator(TICK_SEL).count() > 0
    bi_tick4 = dlg.locator("div.flex.items-start.gap-3.rounded-md.border.p-3").filter(has_text="Built-in").first.locator(TICK_SEL).count() > 0
    R["4"] = {
        "ok": bool(tick_count4 == 1 and row_a_tick and not bi_tick4),
        "detail": {
            "tick_count_total": tick_count4,
            "UI_Soul_A_has_tick": row_a_tick,
            "builtin_has_tick": bi_tick4,
        },
    }
    rec("step4", R["4"])

    # ---- Step 5: edit UI Soul A -> UI Soul A2 ----
    if row_a.count() > 0:
        row_a.get_by_label("Edit").click()
        page.wait_for_timeout(600)
        ni = dlg.locator("input[placeholder='Enter a name for this soul']")
        ci = dlg.locator("textarea[placeholder='Enter the system prompt for this soul']")
        ni.first.fill("UI Soul A2")
        ci.first.fill("UI-SOUL-A2")
        dlg.get_by_role("button", name="Save", exact=True).last.click()
        page.wait_for_timeout(1500)
    row_a2 = row_by_name(dlg, "UI Soul A2")
    R["5"] = {
        "ok": row_a2.count() > 0,
        "detail": {
            "row_UI_Soul_A2_found": row_a2.count() > 0,
            "UI_Soul_A_still_present": row_by_name(dlg, "UI Soul A").count() > 0,
        },
    }
    rec("step5", R["5"])

    # ---- Step 6: reload page, reopen Agent, assert persistence ----
    page.reload(wait_until="networkidle", timeout=60000)
    page.wait_for_timeout(2500)
    dlg = open_settings(page, "Agent")
    row_a2r = row_by_name(dlg, "UI Soul A2")
    tick6 = dlg.locator(TICK_SEL).count()
    row_a2r_tick = row_a2r.count() > 0 and row_a2r.locator(TICK_SEL).count() > 0
    R["6"] = {
        "ok": bool(row_a2r.count() > 0 and row_a2r_tick and tick6 == 1),
        "detail": {
            "UI_Soul_A2_persisted": row_a2r.count() > 0,
            "UI_Soul_A2_is_active": row_a2r_tick,
            "tick_count_total": tick6,
        },
    }
    rec("step6", R["6"])

    # ---- Step 7: delete UI Soul A2, accept confirm; built-in active again ----
    if row_a2r.count() > 0:
        row_a2r.get_by_label("Delete").click()
        page.wait_for_timeout(1500)
    gone = row_by_name(dlg, "UI Soul A2").count() == 0
    bi_after = dlg.locator("div.flex.items-start.gap-3.rounded-md.border.p-3").filter(has_text="Built-in").first
    bi_tick7 = bi_after.locator(TICK_SEL).count() > 0
    R["7"] = {
        "ok": bool(gone and bi_tick7),
        "detail": {
            "UI_Soul_A2_gone": gone,
            "builtin_active_again": bi_tick7,
        },
    }
    rec("step7", R["7"])

    # ---- Step 8: validation - empty name must not create a row ----
    count_before8 = soul_rows(dlg).count()
    dlg.get_by_role("button", name="Add soul", exact=True).click()
    page.wait_for_timeout(500)
    # leave name empty, put content so save is attempted
    ci8 = dlg.locator("textarea[placeholder='Enter the system prompt for this soul']")
    if ci8.count() > 0:
        ci8.first.fill("EMPTY-NAME-CONTENT")
    dlg.get_by_role("button", name="Save", exact=True).last.click()
    page.wait_for_timeout(1200)
    toast_visible = page.get_by_text("Please enter a name for the soul", exact=False).count() > 0
    # cancel the inline editor to restore state
    try:
        dlg.get_by_role("button", name="Cancel", exact=True).last.click()
        page.wait_for_timeout(400)
    except Exception:
        pass
    count_after8 = soul_rows(dlg).count()
    R["8"] = {
        "ok": bool(count_after8 == count_before8 and toast_visible),
        "detail": {
            "count_before": count_before8,
            "count_after": count_after8,
            "no_row_created": count_after8 == count_before8,
            "validation_toast_shown": toast_visible,
        },
    }
    rec("step8", R["8"])

    # =================== Admin tab ===================
    dlg = open_settings(page, "Admin")
    page.wait_for_timeout(5000)  # let iframe settle / onLoad + redirect
    admin = dlg

    # ---- Step 9: iframe src ends with /manager + amber preview hint banner ----
    iframe = admin.locator("iframe")
    iframe_present = iframe.count() > 0
    iframe_src = iframe.first.get_attribute("src") if iframe_present else None
    preview_hint_text = "The manager panel needs its own administrator session. Use \u201cOpen in browser\u201d, sign in with the credentials below, then press refresh to load it here."
    hint_locator = admin.get_by_text(preview_hint_text, exact=False)
    hint_visible = hint_locator.count() > 0 and hint_locator.first.is_visible()
    captured_hint = hint_locator.first.inner_text() if hint_locator.count() > 0 else None
    R["preview_hint_visible"] = bool(hint_visible)
    R["preview_hint_text"] = captured_hint
    R["9"] = {
        "ok": bool(iframe_present and iframe_src and iframe_src.endswith("/manager") and hint_visible),
        "detail": {
            "iframe_present": iframe_present,
            "iframe_src": iframe_src,
            "src_ends_with_manager": bool(iframe_src and iframe_src.endswith("/manager")),
            "preview_hint_visible": bool(hint_visible),
            "preview_hint_text": captured_hint,
        },
    }
    rec("step9", R["9"])
    page.screenshot(path=str(OUT / "e2e-admin-tab.png"))

    # ---- Step 10: email shown, password masked, eye toggle reveals ----
    email_present = admin.get_by_text("admin@monkeycode.local", exact=False).count() > 0
    pw_span = admin.get_by_text("••••••••", exact=False)
    pw_masked_initial = pw_span.count() > 0
    plain_pw_initial = admin.get_by_text(PASSWORD, exact=False).count() > 0
    show_btn = admin.get_by_label("Show password")
    if show_btn.count() > 0:
        show_btn.first.click()
        page.wait_for_timeout(500)
    plain_pw_after = admin.get_by_text(PASSWORD, exact=False).count() > 0
    masked_after_show = admin.get_by_text("••••••••", exact=False).count() > 0
    hide_btn = admin.get_by_label("Hide password")
    if hide_btn.count() > 0:
        hide_btn.first.click()
        page.wait_for_timeout(500)
    masked_again = admin.get_by_text("••••••••", exact=False).count() > 0
    R["10"] = {
        "ok": bool(email_present and pw_masked_initial and not plain_pw_initial
                  and plain_pw_after and not masked_after_show and masked_again),
        "detail": {
            "email_present": email_present,
            "password_masked_initial": pw_masked_initial,
            "plain_password_initial_absent": not plain_pw_initial,
            "plain_password_after_show": plain_pw_after,
            "masked_hidden_after_show": not masked_after_show,
            "masked_again_after_hide": masked_again,
        },
    }
    rec("step10", R["10"])

    # ---- Step 11: copy button invokes clipboard.writeText with manager URL ----
    copy_btn = admin.get_by_label("Copy")
    copy_clicked = False
    if copy_btn.count() > 0:
        copy_btn.first.click()
        copy_clicked = True
    page.wait_for_timeout(600)
    copied = page.evaluate("window.__copied || []")
    R["11"] = {
        "ok": bool(copy_clicked and len(copied) > 0 and copied[0] == MANAGER_URL),
        "detail": {
            "copy_button_clicked": copy_clicked,
            "captured_clipboard_values": copied,
            "expected_manager_url": MANAGER_URL,
            "match": bool(copied and copied[0] == MANAGER_URL),
        },
    }
    rec("step11", R["11"])

    # ---- Step 13: "Open in browser" button exists after the iframe (DOM order) ----
    dom_order = page.evaluate(
        """(() => {
            const ifr = document.querySelector('iframe');
            const btns = Array.from(document.querySelectorAll('button')).filter(b => {
              const al = (b.getAttribute('aria-label') || '').trim().toLowerCase();
              const tx = (b.textContent || '').trim().toLowerCase();
              return al === 'open in browser' || tx === 'open in browser';
            });
            if (!ifr || btns.length === 0) return { found: false, count: btns.length };
            const bottom = btns[btns.length - 1];
            const cmp = ifr.compareDocumentPosition(bottom);
            return {
              found: true,
              count: btns.length,
              iframe_before_bottom_button: !!(cmp & Node.DOCUMENT_POSITION_FOLLOWING)
            };
        })()""")
    open_btn = admin.get_by_role("button", name="Open in browser", exact=True)
    open_btn_count = open_btn.count()
    iframe_box = iframe.first.bounding_box() if iframe_present else None
    open_box = open_btn.last.bounding_box() if open_btn_count > 0 else None
    R["13"] = {
        "ok": bool(dom_order.get("found") and dom_order.get("iframe_before_bottom_button")),
        "detail": {
            "open_in_browser_button_count": open_btn_count,
            "iframe_before_bottom_button_dom_order": dom_order.get("iframe_before_bottom_button"),
            "iframe_box": iframe_box,
            "open_button_box": open_box,
        },
    }
    rec("step13", R["13"])

    # ---- Step 12: smoke test every settings tab ----
    tab_results = {}
    for nav_id, label in NAV:
        before = len(console_errors)
        before_p = len(page_errors)
        before_r = len(failed_requests)
        try:
            dlg.get_by_role("button", name=label, exact=True).click()
        except Exception as e:
            tab_results[nav_id] = {"ok": False, "error": str(e)[:200], "content_len": 0,
                                   "console_errors": [], "page_errors": [], "failed_requests": []}
            page.screenshot(path=str(OUT / f"e2e-settings-{nav_id}.png"))
            continue
        page.wait_for_timeout(1200)
        try:
            content_len = len(dlg.inner_text())
        except Exception:
            content_len = -1
        new_c = console_errors[before:]
        new_p = page_errors[before_p:]
        new_r = failed_requests[before_r:]
        tab_results[nav_id] = {
            "ok": bool(content_len > 0 and not new_p),
            "content_len": content_len,
            "console_errors": new_c,
            "page_errors": new_p,
            "failed_requests": new_r,
        }
        try:
            page.screenshot(path=str(OUT / f"e2e-settings-{nav_id}.png"))
        except Exception:
            pass
        rec(f"step12-{nav_id}", tab_results[nav_id])

    all_tabs_ok = all(t.get("ok") for t in tab_results.values())
    R["12"] = {"ok": all_tabs_ok, "detail": tab_results}
    rec("step12", R["12"])

    R["console_errors"] = console_errors
    R["page_errors"] = page_errors
    R["failed_requests"] = failed_requests
    R["iframe_src"] = iframe_src
    R["clipboard_captured"] = copied

    browser.close()

(OUT / "e2e-agent-souls-admin.json").write_text(json.dumps(R, indent=2, ensure_ascii=False), encoding="utf-8")

log("")
log("================ STEP RESULTS ================")
for k in [str(i) for i in range(1, 14)]:
    v = R.get(k, {})
    log(f"  Step {k}: {'PASS' if v.get('ok') else 'FAIL'}")
log(f"console_errors: {len(console_errors)}")
for e in console_errors:
    log(f"    CONSOLE ERROR: {e}")
log(f"page_errors: {len(page_errors)}")
for e in page_errors:
    log(f"    PAGE ERROR: {e}")
log(f"failed_requests: {len(failed_requests)}")
for e in failed_requests:
    log(f"    REQ FAILED: {e}")
log(f"iframe_src: {iframe_src}")
log(f"clipboard_captured: {copied}")

(OUT / "e2e-agent-souls-admin.log").write_text("\n".join(LOG) + "\n", encoding="utf-8")
print("WROTE", OUT / "e2e-agent-souls-admin.json")
print(json.dumps({k: R.get(k, {}).get("ok") for k in [str(i) for i in range(1, 14)]}, indent=2))
print("page_errors:", len(page_errors), "console_errors:", len(console_errors))
