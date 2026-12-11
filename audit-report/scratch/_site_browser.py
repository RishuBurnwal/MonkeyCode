import json, os, re, time
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:8099/"
CHROME = r"C:\Users\rishu\AppData\Local\ms-playwright\chromium-1255\chrome-win64\chrome.exe"
EVID = r"C:\Users\rishu\Desktop\MonkeyCode\audit-report\evidence"
OUT = r"C:\Users\rishu\Desktop\MonkeyCode\audit-report\scratch\_site_browser.json"
os.makedirs(EVID, exist_ok=True)

result = {"url": URL, "chrome": CHROME, "runs": {}}


class Rec:
    def __init__(self):
        self.console = []
        self.pageerrors = []
        self.requests = []
        self.responses = []
        self.failed = []

    def attach(self, page):
        def on_console(m):
            self.console.append({"type": m.type, "text": m.text, "location": str(m.location)})

        def on_error(err):
            self.pageerrors.append({"message": str(err), "stack": getattr(err, "stack", None)})

        def on_req(req):
            self.requests.append(req.url)

        def on_resp(resp):
            self.responses.append({"url": resp.url, "status": resp.status, "ct": resp.headers.get("content-type")})

        def on_fail(req):
            self.failed.append({"url": req.url, "failure": req.failure})

        page.on("console", on_console)
        page.on("pageerror", on_error)
        page.on("request", on_req)
        page.on("response", on_resp)
        page.on("requestfailed", on_fail)

    def dump(self):
        return {
            "console": self.console,
            "console_error_or_warning": [c for c in self.console if c["type"] in ("error", "warning")],
            "pageerrors": self.pageerrors,
            "requests": self.requests,
            "external_requests": [u for u in self.requests if not u.startswith(URL)],
            "responses": self.responses,
            "non_200_responses": [r for r in self.responses if r["status"] != 200],
            "requestfailed": self.failed,
        }


PROBE = r"""
() => {
  const cs = getComputedStyle(document.body);
  const header = document.querySelector('header.site-header');
  const toggle = document.getElementById('themeToggle');
  const out = document.getElementById('ideaOutput');
  const cards = document.querySelectorAll('.features .card');
  const vw = window.innerWidth;
  const offenders = [];
  document.querySelectorAll('*').forEach(el => {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && (r.right > vw + 1 || r.left < -1)) {
      offenders.push({
        tag: el.tagName,
        cls: (el.className && String(el.className).slice(0, 60)) || '',
        left: Math.round(r.left),
        right: Math.round(r.right),
        width: Math.round(r.width)
      });
    }
  });
  return {
    title: document.title,
    h1: (document.querySelector('h1') || {}).textContent,
    dataTheme: document.documentElement.getAttribute('data-theme'),
    bodyBg: cs.backgroundColor,
    bodyColor: cs.color,
    transition: cs.transition,
    viewportW: vw,
    docScrollWidth: document.documentElement.scrollWidth,
    docClientWidth: document.documentElement.clientWidth,
    bodyScrollWidth: document.body.scrollWidth,
    featureCardCount: cards.length,
    featureCardTitles: Array.from(cards).map(c => (c.querySelector('h3') || {}).textContent),
    totalCardClassCount: document.querySelectorAll('.card').length,
    toggleLabel: (document.getElementById('themeLabel') || {}).textContent,
    toggleAriaPressed: toggle ? toggle.getAttribute('aria-pressed') : null,
    toggleAriaLabel: toggle ? toggle.getAttribute('aria-label') : null,
    ideaText: out ? out.textContent.trim() : null,
    ideaClass: out ? out.className : null,
    ideaAriaLive: out ? out.getAttribute('aria-live') : null,
    headerBg: header ? getComputedStyle(header).backgroundColor : null,
    headerBackdrop: header ? getComputedStyle(header).backdropFilter : null,
    btnCount: document.querySelectorAll('button').length,
    ids: (function () {
      const seen = {}, dup = [];
      document.querySelectorAll('[id]').forEach(e => {
        if (seen[e.id]) dup.push(e.id); else seen[e.id] = 1;
      });
      return dup;
    })(),
    overflowOffenders: offenders.slice(0, 12),
    overflowOffenderCount: offenders.length
  };
}
"""


def run_desktop(p):
    rec = Rec()
    b = p.chromium.launch(executable_path=CHROME, headless=True)
    ctx = b.new_context(viewport={"width": 1440, "height": 1000}, device_scale_factor=1)
    page = ctx.new_page()
    rec.attach(page)
    page.goto(URL, wait_until="networkidle")
    page.wait_for_timeout(300)

    initial = page.evaluate(PROBE)

    shot_desktop = os.path.join(EVID, "site-desktop.png")
    shot_light = os.path.join(EVID, "site-light.png")
    page.screenshot(path=shot_desktop, full_page=True)
    page.screenshot(path=shot_light, full_page=False)

    # --- theme toggle ---
    bg_before = page.evaluate("() => getComputedStyle(document.body).backgroundColor")
    lsm_before = page.evaluate("() => localStorage.getItem('monkeycode-theme')")
    page.click("#themeToggle")
    page.wait_for_timeout(650)  # transition is 0.3s
    bg_after = page.evaluate("() => getComputedStyle(document.body).backgroundColor")
    after = page.evaluate(PROBE)
    lsm_after = page.evaluate("() => localStorage.getItem('monkeycode-theme')")
    shot_dark = os.path.join(EVID, "site-dark.png")
    page.screenshot(path=shot_dark, full_page=False)

    # --- reload -> persistence ---
    page.reload(wait_until="networkidle")
    page.wait_for_timeout(400)
    after_reload = page.evaluate(PROBE)
    lsm_reload = page.evaluate("() => localStorage.getItem('monkeycode-theme')")
    bg_after_reload = page.evaluate("() => getComputedStyle(document.body).backgroundColor")

    # toggle back to light and re-check
    page.click("#themeToggle")
    page.wait_for_timeout(500)
    back = page.evaluate(PROBE)

    # --- idea generator: 5 clicks ---
    ideas = []
    for i in range(5):
        page.click("#generateBtn")
        page.wait_for_timeout(120)
        idea = page.evaluate(
            "() => { const o = document.getElementById('ideaOutput'); return {text: o.textContent.trim(), cls: o.className}; }"
        )
        ideas.append(idea)

    # adversarial: 20 more clicks, look for consecutive duplicates
    seq = []
    no_repeat_violation = []
    prev = None
    for i in range(20):
        page.click("#generateBtn")
        page.wait_for_timeout(30)
        t = page.evaluate("() => document.getElementById('ideaOutput').textContent.trim()")
        if prev is not None and t == prev:
            no_repeat_violation.append({"index": i, "text": t})
        prev = t
        seq.append(t)

    final = page.evaluate(PROBE)

    page.wait_for_timeout(100)
    ctx.close()
    b.close()

    run = {
        "viewport": "1440x1000",
        "initial": initial,
        "theme": {
            "bg_before": bg_before,
            "bg_after": bg_after,
            "dataTheme_before": initial["dataTheme"],
            "dataTheme_after": after["dataTheme"],
            "localStorage_before": lsm_before,
            "localStorage_after": lsm_after,
            "localStorage_after_reload": lsm_reload,
            "bg_after_reload": bg_after_reload,
            "after_reload": after_reload,
            "toggle_after": after,
            "toggled_back": back,
            "bg_differs": bg_before != bg_after,
            "persisted": after_reload["dataTheme"] == after["dataTheme"] and lsm_reload == after["dataTheme"],
        },
        "ideas_5_clicks": ideas,
        "ideas_distinct": len(set(i["text"] for i in ideas)),
        "ideas_20_more": seq,
        "no_repeat_violations": no_repeat_violation,
        "final_state": final,
        "screenshots": {"desktop": shot_desktop, "light": shot_light, "dark": shot_dark},
        "rec": rec.dump(),
    }
    return run


def run_mobile(p):
    rec = Rec()
    b = p.chromium.launch(executable_path=CHROME, headless=True)
    ctx = b.new_context(
        viewport={"width": 390, "height": 844},
        device_scale_factor=3,
        is_mobile=True,
        has_touch=True,
        user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
    )
    page = ctx.new_page()
    rec.attach(page)
    page.goto(URL, wait_until="networkidle")
    page.wait_for_timeout(300)

    initial = page.evaluate(PROBE)
    shot = os.path.join(EVID, "site-mobile.png")
    page.screenshot(path=shot, full_page=True)

    overflow = page.evaluate(
        """() => ({
            innerWidth: window.innerWidth,
            docScrollWidth: document.documentElement.scrollWidth,
            docClientWidth: document.documentElement.clientWidth,
            bodyScrollWidth: document.body.scrollWidth,
            ok: document.documentElement.scrollWidth <= window.innerWidth + 1
        })"""
    )

    # tap targets under 44px (iOS guideline) - informational
    taps = page.evaluate(
        """() => Array.from(document.querySelectorAll('button, a, input, select'))
            .map(el => { const r = el.getBoundingClientRect();
                return {tag: el.tagName, id: el.id, w: Math.round(r.width), h: Math.round(r.height)}; })"""
    )

    # generator works on mobile too
    page.click("#generateBtn")
    page.wait_for_timeout(150)
    mobile_idea = page.evaluate("() => document.getElementById('ideaOutput').textContent.trim()")

    # theme toggle on mobile
    mb_before = page.evaluate("() => getComputedStyle(document.body).backgroundColor")
    page.tap("#themeToggle")
    page.wait_for_timeout(600)
    mb_after = page.evaluate("() => getComputedStyle(document.body).backgroundColor")

    # sticky header / layout sanity
    layout = page.evaluate(
        """() => {
            const h = document.querySelector('header.site-header').getBoundingClientRect();
            const c = document.querySelector('.features .card').getBoundingClientRect();
            const g = document.getElementById('generateBtn').getBoundingClientRect();
            return {header:{x:Math.round(h.x),w:Math.round(h.width)}, card:{x:Math.round(c.x),w:Math.round(c.width)},
                    btn:{x:Math.round(g.x),w:Math.round(g.width),h:Math.round(g.height)}};
        }"""
    )

    ctx.close()
    b.close()
    return {
        "viewport": "390x844 (dpr3, mobile)",
        "initial": initial,
        "overflow": overflow,
        "tap_targets": taps,
        "mobile_idea": mobile_idea,
        "theme_bg_before": mb_before,
        "theme_bg_after": mb_after,
        "theme_changed": mb_before != mb_after,
        "layout": layout,
        "screenshot": shot,
        "rec": rec.dump(),
    }


with sync_playwright() as p:
    result["runs"]["desktop"] = run_desktop(p)
    result["runs"]["mobile"] = run_mobile(p)

with open(OUT, "w", encoding="utf-8") as f:
    json.dump(result, f, indent=2, ensure_ascii=False)

d = result["runs"]["desktop"]
m = result["runs"]["mobile"]
print("=== DESKTOP ===")
print("title:", repr(d["initial"]["title"]))
print("cards:", d["initial"]["featureCardCount"], d["initial"]["featureCardTitles"])
print("theme bg before/after:", d["theme"]["bg_before"], "->", d["theme"]["bg_after"], "differs:", d["theme"]["bg_differs"])
print("persisted:", d["theme"]["persisted"], "| lsm:", d["theme"]["localStorage_before"], "->", d["theme"]["localStorage_after"], "-> reload", d["theme"]["localStorage_after_reload"])
print("reload dataTheme:", d["theme"]["after_reload"]["dataTheme"], "bg:", d["theme"]["bg_after_reload"])
print("ideas:", [i["text"][:50] for i in d["ideas_5_clicks"]])
print("distinct:", d["ideas_distinct"], "| 20-click consecutive dups:", len(d["no_repeat_violations"]))
print("console err/warn:", d["rec"]["console_error_or_warning"])
print("pageerrors:", d["rec"]["pageerrors"])
print("external requests:", d["rec"]["external_requests"])
print("non-200:", d["rec"]["non_200_responses"])
print("requestfailed:", d["rec"]["requestfailed"])
print()
print("=== MOBILE ===")
print("overflow:", m["overflow"])
print("title:", repr(m["initial"]["title"]), "cards:", m["initial"]["featureCardCount"])
print("theme changed:", m["theme_changed"], m["theme_bg_before"], "->", m["theme_bg_after"])
print("console err/warn:", m["rec"]["console_error_or_warning"])
print("pageerrors:", m["rec"]["pageerrors"])
print("external:", m["rec"]["external_requests"], "non200:", m["rec"]["non_200_responses"])
print("layout:", m["layout"])
print("mobile idea:", m["mobile_idea"][:60])
