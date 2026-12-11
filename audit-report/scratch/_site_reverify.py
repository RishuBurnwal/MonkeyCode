import json, os, hashlib, urllib.request, urllib.error
from datetime import datetime, timezone
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:8099/"
FILE = r"C:\Users\rishu\Desktop\MonkeyCode\audit-report\artifacts\mc-site\index.html"
CHROME = r"C:\Users\rishu\AppData\Local\ms-playwright\chromium-1255\chrome-win64\chrome.exe"
EVID = r"C:\Users\rishu\Desktop\MonkeyCode\audit-report\evidence"
OUT = os.path.join(EVID, "site-reverify.json")
LOG = os.path.join(EVID, "site-reverify.log")

LOG_LINES = []
def log(s=""):
    print(s)
    LOG_LINES.append(s)

def rec_rect_js():
    return r"""
() => {
  const gcs = (el, p) => el ? getComputedStyle(el).getPropertyValue(p) : null;
  const R = (el) => { if (!el) return null; const r = el.getBoundingClientRect();
    return {x:+r.x.toFixed(2), y:+r.y.toFixed(2), left:+r.left.toFixed(2), right:+r.right.toFixed(2),
            top:+r.top.toFixed(2), bottom:+r.bottom.toFixed(2), width:+r.width.toFixed(2), height:+r.height.toFixed(2)}; };
  const $ = (s) => document.querySelector(s);
  const vw = window.innerWidth;
  const over = [];
  document.querySelectorAll('body *').forEach(el => {
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return;
    if (r.left < -1 || r.right > vw + 1) {
      over.push({tag: el.tagName, id: el.id || null, cls: (typeof el.className === 'string' ? el.className : null),
                 left: +r.left.toFixed(2), right: +r.right.toFixed(2), width: +r.width.toFixed(2)});
    }
  });
  return {
    innerWidth: vw,
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
    bodyScrollWidth: document.body.scrollWidth,
    title: document.title,
    lang: document.documentElement.lang,
    h1: R($('#hero-title')),
    card: R($('.features .card')),
    brand: R($('.brand')),
    brandMark: R($('.brand-mark')),
    headerInner: R($('.header-inner')),
    hero: R($('.hero')),
    features: R($('.features')),
    generator: R($('.generator')),
    how: R($('.how')),
    steps: R($('.how .steps')),
    genH2: R($('#gen-title')),
    ideaOutput: R($('#ideaOutput')),
    themeToggle: R($('#themeToggle')),
    generateBtn: R($('#generateBtn')),
    badge: R($('.badge')),
    subtext: R($('.subtext')),
    footerWrap: R($('footer .wrap')),
    computed: {
      wrapPadding_footer: gcs($('footer .wrap'), 'padding'),
      headerInnerPadding: gcs($('.header-inner'), 'padding'),
      headerInnerMargin: gcs($('.header-inner'), 'margin'),
      heroPadding: gcs($('.hero'), 'padding'),
      heroMargin: gcs($('.hero'), 'margin'),
      featuresPadding: gcs($('.features'), 'padding'),
      featuresMargin: gcs($('.features'), 'margin'),
      howPadding: gcs($('.how'), 'padding'),
      howMargin: gcs($('.how'), 'margin'),
      generatorPadding: gcs($('.generator'), 'padding'),
      generatorMargin: gcs($('.generator'), 'margin'),
      themeToggleMinHeight: gcs($('#themeToggle'), 'min-height'),
      themeTogglePadding: gcs($('#themeToggle'), 'padding'),
      bodyBg: getComputedStyle(document.body).backgroundColor,
      dataTheme: document.documentElement.getAttribute('data-theme')
    },
    overflowing: over.slice(0, 25),
    overflowCount: over.length,
    iconHref: (() => { const l = document.querySelector('link[rel~="icon"]'); return l ? l.getAttribute('href') : null; })(),
    iconIsDataUri: (() => { const l = document.querySelector('link[rel~="icon"]'); return l ? (l.getAttribute('href') || '').startsWith('data:') : false; })(),
    cardsAll: document.querySelectorAll('.card').length,
    cardsFeatures: document.querySelectorAll('.features .card').length,
    cardTitles: [...document.querySelectorAll('.features .card h3')].map(e => e.textContent.trim()),
    localStorageTheme: (() => { try { return localStorage.getItem('monkeycode-theme'); } catch(e) { return 'ERR'; } })()
  };
}
"""

class Rec:
    def __init__(self):
        self.console = []
        self.pageerrors = []
        self.requests = []
        self.responses = []
        self.failed = []
    def attach(self, page):
        page.on("console", lambda m: self.console.append({"type": m.type, "text": m.text, "location": str(m.location)}))
        page.on("pageerror", lambda e: self.pageerrors.append({"message": str(e), "stack": getattr(e, "stack", None)}))
        page.on("request", lambda r: self.requests.append(r.url))
        page.on("response", lambda r: self.responses.append({"url": r.url, "status": r.status, "ct": r.headers.get("content-type")}))
        page.on("requestfailed", lambda r: self.failed.append({"url": r.url, "failure": r.failure}))
    def dump(self):
        errs = [c for c in self.console if c["type"] == "error"]
        warns = [c for c in self.console if c["type"] == "warning"]
        fav_req = [u for u in self.requests if "favicon" in u.lower()]
        fav_resp = [r for r in self.responses if "favicon" in r["url"].lower()]
        fav_404 = [r for r in fav_resp if r["status"] == 404]
        fav_console = [c for c in self.console if "favicon" in (c["text"] + " " + c["location"]).lower()]
        fav_404_console = [c for c in (errs + warns) if "favicon" in (c["text"] + " " + c["location"]).lower()]
        return {
            "console_all": self.console,
            "console_error": errs,
            "console_warning": warns,
            "pageerrors": self.pageerrors,
            "requests": self.requests,
            "external_requests": [u for u in self.requests if not u.startswith(URL)],
            "responses": self.responses,
            "non_200_responses": [r for r in self.responses if r["status"] != 200],
            "requestfailed": self.failed,
            "favicon_requests": fav_req,
            "favicon_responses": fav_resp,
            "favicon_404_responses": fav_404,
            "favicon_console_mentions": fav_console,
            "favicon_404_console": fav_404_console,
            "favicon_404_present": bool(fav_404) or bool(fav_404_console),
            "total_errors": len(errs) + len(self.pageerrors),
            "total_warnings": len(warns),
            "pageerror_count": len(self.pageerrors)
        }

def snapshot(page, width, height):
    page.set_viewport_size({"width": width, "height": height})
    page.wait_for_timeout(250)
    return page.evaluate(rec_rect_js())

def sha256_file(p):
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 16), b""):
            h.update(chunk)
    return h.hexdigest()

def http_get(url):
    try:
        with urllib.request.urlopen(url, timeout=15) as r:
            return {"status": r.status, "content_type": r.headers.get("Content-Type"),
                    "content_length": r.headers.get("Content-Length"), "bytes": r.read(),
                    "last_modified": r.headers.get("Last-Modified")}
    except urllib.error.HTTPError as e:
        return {"status": e.code, "content_type": e.headers.get("Content-Type"), "content_length": None,
                "bytes": b"", "last_modified": None, "error": str(e)}
    except Exception as e:
        return {"status": None, "error": repr(e), "bytes": b""}

result = {
    "meta": {
        "target_url": URL,
        "file": FILE,
        "generated_at_utc": datetime.now(timezone.utc).isoformat(),
        "chrome": CHROME,
        "headless": True,
        "viewport_desktop": "1440x1000",
        "viewport_mobile": "390x844 (dpr 3, is_mobile, has_touch, iPhone UA)",
        "note": "Re-verification after fixes. Server NOT restarted, files NOT edited. Observation only.",
        "file_size_bytes": os.path.getsize(FILE),
        "file_sha256": sha256_file(FILE)
    },
    "runs": {},
    "checks": {},
    "defects_fixed": {},
    "new_issues": [],
    "pass": False
}

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=CHROME, headless=True, args=["--no-sandbox"])

    # ---------------- DESKTOP ----------------
    log("=" * 78)
    log("DESKTOP 1440x1000")
    log("=" * 78)
    ctx_d = browser.new_context(viewport={"width": 1440, "height": 1000}, device_scale_factor=1,
                                color_scheme="light", locale="en-US")
    page_d = ctx_d.new_page()
    rd = Rec(); rd.attach(page_d)
    page_d.goto(URL, wait_until="load")
    page_d.wait_for_timeout(800)

    d1440 = snapshot(page_d, 1440, 1000)
    log("title                : %r" % d1440["title"])
    log("innerWidth           : %s  scrollWidth: %s  clientWidth: %s" % (d1440["innerWidth"], d1440["scrollWidth"], d1440["clientWidth"]))
    log("h1 rect              : left=%s right=%s" % (d1440["h1"]["left"], d1440["h1"]["right"]))
    log("first card rect      : left=%s right=%s" % (d1440["card"]["left"], d1440["card"]["right"]))
    log("brand rect           : left=%s right=%s" % (d1440["brand"]["left"], d1440["brand"]["right"]))
    log("hero rect            : left=%s right=%s w=%s" % (d1440["hero"]["left"], d1440["hero"]["right"], d1440["hero"]["width"]))
    log("features rect        : left=%s right=%s w=%s" % (d1440["features"]["left"], d1440["features"]["right"], d1440["features"]["width"]))
    log("generator rect       : left=%s right=%s w=%s" % (d1440["generator"]["left"], d1440["generator"]["right"], d1440["generator"]["width"]))
    log("how rect             : left=%s right=%s w=%s" % (d1440["how"]["left"], d1440["how"]["right"], d1440["how"]["width"]))
    log("themeToggle rect     : w=%s h=%s" % (d1440["themeToggle"]["width"], d1440["themeToggle"]["height"]))
    log("computed paddings    : header-inner=%r hero=%r features=%r how=%r generator=%r" % (
        d1440["computed"]["headerInnerPadding"], d1440["computed"]["heroPadding"],
        d1440["computed"]["featuresPadding"], d1440["computed"]["howPadding"],
        d1440["computed"]["generatorPadding"]))
    log("computed margins     : generator=%r hero=%r features=%r how=%r header-inner=%r" % (
        d1440["computed"]["generatorMargin"], d1440["computed"]["heroMargin"],
        d1440["computed"]["featuresMargin"], d1440["computed"]["howMargin"],
        d1440["computed"]["headerInnerMargin"]))
    log("overflowing elements : %s (count=%s)" % (d1440["overflowing"], d1440["overflowCount"]))

    # screenshots light (desktop viewport + full page)
    page_d.screenshot(path=os.path.join(EVID, "site-desktop.png"), full_page=False)
    page_d.screenshot(path=os.path.join(EVID, "site-light.png"), full_page=True)

    # ---- Regression: 5 generate clicks ----
    ideas = []
    for i in range(5):
        page_d.click("#generateBtn")
        page_d.wait_for_timeout(120)
        ideas.append(page_d.text_content("#ideaOutput").strip())
    distinct = sorted(set(ideas))
    log("generate 5 texts     : distinct=%d" % len(distinct))
    for i, t in enumerate(ideas, 1):
        log("   [%d] %s" % (i, t))

    # ---- Regression: theme toggle + persistence ----
    bg_before = page_d.evaluate("getComputedStyle(document.body).backgroundColor")
    theme_before = page_d.evaluate("document.documentElement.getAttribute('data-theme')")
    lsm_before = page_d.evaluate("localStorage.getItem('monkeycode-theme')")
    page_d.click("#themeToggle")
    page_d.wait_for_timeout(500)
    bg_after = page_d.evaluate("getComputedStyle(document.body).backgroundColor")
    theme_after = page_d.evaluate("document.documentElement.getAttribute('data-theme')")
    lsm_after = page_d.evaluate("localStorage.getItem('monkeycode-theme')")
    pressed_after = page_d.get_attribute("#themeToggle", "aria-pressed")
    label_after = page_d.text_content("#themeLabel").strip()
    page_d.evaluate("window.scrollTo(0, 0)")
    page_d.wait_for_timeout(150)
    page_d.screenshot(path=os.path.join(EVID, "site-dark.png"), full_page=True)
    log("theme bg             : %s -> %s (differs=%s)" % (bg_before, bg_after, bg_before != bg_after))
    log("data-theme           : %s -> %s ; localStorage %r -> %r" % (theme_before, theme_after, lsm_before, lsm_after))

    page_d.reload(wait_until="load")
    page_d.wait_for_timeout(700)
    bg_reload = page_d.evaluate("getComputedStyle(document.body).backgroundColor")
    theme_reload = page_d.evaluate("document.documentElement.getAttribute('data-theme')")
    lsm_reload = page_d.evaluate("localStorage.getItem('monkeycode-theme')")
    persisted = (theme_reload == "dark" and lsm_reload == "dark" and bg_reload == bg_after)
    log("after reload         : data-theme=%s localStorage=%r bg=%s persisted=%s" % (
        theme_reload, lsm_reload, bg_reload, persisted))

    runs_d = rd.dump()
    log("console errors       : %d ; warnings: %d ; pageerrors: %d" % (
        runs_d["total_errors"], runs_d["total_warnings"], runs_d["pageerror_count"]))
    log("favicon 404 present  : %s" % runs_d["favicon_404_present"])
    log("favicon requests     : %r" % runs_d["favicon_requests"])
    log("non-200 responses    : %r" % runs_d["non_200_responses"])
    if runs_d["console_all"]:
        log("console messages     :")
        for c in runs_d["console_all"]:
            log("   [%s] %s | %s" % (c["type"], c["text"], c["location"]))
    ctx_d.close()

    # ---------------- MOBILE ----------------
    log("")
    log("=" * 78)
    log("MOBILE (390x844 dpr3, then 360/320/768/1024)")
    log("=" * 78)
    mobile_ua = ("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 "
                 "(KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1")
    ctx_m = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=3,
                                is_mobile=True, has_touch=True, color_scheme="light", locale="en-US",
                                user_agent=mobile_ua)
    page_m = ctx_m.new_page()
    rm = Rec(); rm.attach(page_m)
    page_m.goto(URL, wait_until="load")
    page_m.wait_for_timeout(800)

    m390 = snapshot(page_m, 390, 844)
    log("390: scrollWidth=%s innerWidth=%s bodyScrollWidth=%s overflow=%s" % (
        m390["scrollWidth"], m390["innerWidth"], m390["bodyScrollWidth"], m390["overflowCount"]))
    log("390: h1 left=%s | card left=%s | brand left=%s | brandMark left=%s" % (
        m390["h1"]["left"], m390["card"]["left"], m390["brand"]["left"], m390["brandMark"]["left"]))
    log("390: header-inner rect=%r padding=%r margin=%r" % (
        m390["headerInner"], m390["computed"]["headerInnerPadding"], m390["computed"]["headerInnerMargin"]))
    log("390: hero left=%s right=%s padding=%r" % (m390["hero"]["left"], m390["hero"]["right"], m390["computed"]["heroPadding"]))
    log("390: features left=%s right=%s padding=%r" % (m390["features"]["left"], m390["features"]["right"], m390["computed"]["featuresPadding"]))
    log("390: generator left=%s right=%s w=%s padding=%r margin=%r" % (
        m390["generator"]["left"], m390["generator"]["right"], m390["generator"]["width"],
        m390["computed"]["generatorPadding"], m390["computed"]["generatorMargin"]))
    log("390: gen h2 left=%s | ideaOutput left=%s right=%s" % (
        m390["genH2"]["left"], m390["ideaOutput"]["left"], m390["ideaOutput"]["right"]))
    log("390: themeToggle w=%s h=%s | generateBtn w=%s h=%s" % (
        m390["themeToggle"]["width"], m390["themeToggle"]["height"],
        m390["generateBtn"]["width"], m390["generateBtn"]["height"]))
    log("390: overflow list=%r" % m390["overflowing"])
    page_m.screenshot(path=os.path.join(EVID, "site-mobile.png"), full_page=True)

    m360 = snapshot(page_m, 360, 780)
    m320 = snapshot(page_m, 320, 700)
    m768 = snapshot(page_m, 768, 1024)
    m1024 = snapshot(page_m, 1024, 900)

    for lbl, snap in (("360", m360), ("320", m320), ("768", m768), ("1024", m1024)):
        log("%s: scrollWidth=%s innerWidth=%s overflow=%s | h1.left=%s card.left=%s brand.left=%s | gen.left=%s gen.right=%s | toggle w=%s h=%s" % (
            lbl, snap["scrollWidth"], snap["innerWidth"], snap["overflowCount"],
            snap["h1"]["left"], snap["card"]["left"], snap["brand"]["left"],
            snap["generator"]["left"], snap["generator"]["right"],
            snap["themeToggle"]["width"], snap["themeToggle"]["height"]))

    # mobile theme toggle sanity
    page_m.set_viewport_size({"width": 390, "height": 844})
    page_m.wait_for_timeout(200)
    mbg_before = page_m.evaluate("getComputedStyle(document.body).backgroundColor")
    page_m.click("#themeToggle")
    page_m.wait_for_timeout(450)
    mbg_after = page_m.evaluate("getComputedStyle(document.body).backgroundColor")
    log("mobile theme bg      : %s -> %s (changed=%s)" % (mbg_before, mbg_after, mbg_before != mbg_after))

    runs_m = rm.dump()
    log("mobile console errors: %d ; warnings: %d ; pageerrors: %d ; favicon404=%s" % (
        runs_m["total_errors"], runs_m["total_warnings"], runs_m["pageerror_count"], runs_m["favicon_404_present"]))
    if runs_m["console_all"]:
        for c in runs_m["console_all"]:
            log("   [%s] %s | %s" % (c["type"], c["text"], c["location"]))
    ctx_m.close()
    browser.close()

# ---------------- HTTP / HASH ----------------
log("")
log("=" * 78)
log("SERVER + SERVED vs DISK")
log("=" * 78)
resp = http_get(URL)
served_sha = hashlib.sha256(resp.get("bytes", b"")).hexdigest()
disk_sha = sha256_file(FILE)
log("GET /            status=%s ct=%s bytes=%s" % (resp.get("status"), resp.get("content_type"), len(resp.get("bytes", b""))))
log("disk sha256      %s" % disk_sha)
log("served sha256    %s" % served_sha)
log("hash match       %s" % (served_sha == disk_sha))
fav = http_get(URL + "favicon.ico")
log("GET /favicon.ico status=%s (probe only; page must not request it)" % fav.get("status"))

# ---------------- ASSEMBLE ----------------
def near(a, b, tol=2.0):
    return abs(a - b) <= tol

# D1
d1_console = {
    "desktop": runs_d,
    "mobile": runs_m,
}
d1 = (not runs_d["favicon_404_present"]) and (not runs_m["favicon_404_present"]) \
     and runs_d["total_errors"] == 0 and runs_m["total_errors"] == 0 \
     and runs_d["pageerror_count"] == 0 and runs_m["pageerror_count"] == 0

# D2
def d2_eval(snap):
    return {
        "width": snap["innerWidth"],
        "h1_left": snap["h1"]["left"],
        "card_left": snap["card"]["left"],
        "brand_left": snap["brand"]["left"],
        "brandMark_left": snap["brandMark"]["left"],
        "scrollWidth": snap["scrollWidth"],
        "innerWidth": snap["innerWidth"],
        "no_h_overflow": snap["scrollWidth"] <= snap["innerWidth"] + 1,
        "h1_inset_ok": snap["h1"]["left"] > 0,
        "card_inset_ok": snap["card"]["left"] > 0,
        "brand_inset_ok": snap["brand"]["left"] > 0,
    }
d2_map = {"390": d2_eval(m390), "320": d2_eval(m320), "360": d2_eval(m360),
          "768": d2_eval(m768), "1024": d2_eval(m1024)}
d2_pass_at = lambda k: (d2_map[k]["h1_inset_ok"] and d2_map[k]["card_inset_ok"]
                        and d2_map[k]["brand_inset_ok"] and d2_map[k]["no_h_overflow"])
d2_pass = d2_pass_at("390") and d2_pass_at("320")

# D3
gen, hero, feats, how = d1440["generator"], d1440["hero"], d1440["features"], d1440["how"]
d3 = (near(gen["left"], hero["left"]) and near(gen["right"], hero["right"])
      and near(gen["left"], feats["left"]) and near(gen["right"], feats["right"])
      and near(gen["left"], how["left"]) and near(gen["right"], how["right"]))
d3_detail = {
    "hero": {"left": hero["left"], "right": hero["right"], "width": hero["width"]},
    "features": {"left": feats["left"], "right": feats["right"], "width": feats["width"]},
    "generator": {"left": gen["left"], "right": gen["right"], "width": gen["width"]},
    "how": {"left": how["left"], "right": how["right"], "width": how["width"]},
    "tolerance_px": 2,
    "generator_vs_hero": {"left_delta": round(gen["left"] - hero["left"], 2), "right_delta": round(gen["right"] - hero["right"], 2)},
    "generator_vs_features": {"left_delta": round(gen["left"] - feats["left"], 2), "right_delta": round(gen["right"] - feats["right"], 2)},
    "generator_vs_how": {"left_delta": round(gen["left"] - how["left"], 2), "right_delta": round(gen["right"] - how["right"], 2)},
    "pass": d3
}

# D4
def tap(snap):
    t = snap["themeToggle"]
    return {"width": t["width"], "height": t["height"], "height_ok": t["height"] >= 44}
d4_map = {"desktop_1440": tap(d1440), "mobile_390": tap(m390), "mobile_360": tap(m360),
          "mobile_320": tap(m320), "tablet_768": tap(m768), "laptop_1024": tap(m1024)}
d4 = all(v["height_ok"] for v in d4_map.values())

# Regression
regression = {
    "title": {"expected": "MonkeyCode Live Demo", "desktop": d1440["title"], "mobile": m390["title"],
              "pass": d1440["title"] == "MonkeyCode Live Demo" and m390["title"] == "MonkeyCode Live Demo"},
    "feature_cards": {"expected": 3, "desktop_features": d1440["cardsFeatures"], "mobile_features": m390["cardsFeatures"],
                      "all_cards_desktop": d1440["cardsAll"], "titles": d1440["cardTitles"],
                      "pass": d1440["cardsFeatures"] == 3 and m390["cardsFeatures"] == 3 and d1440["cardsAll"] == 3},
    "idea_generator": {"clicks": 5, "texts": ideas, "distinct_count": len(distinct), "distinct": distinct,
                       "ok_ge_2": len(distinct) >= 2, "pass": len(set(ideas)) >= 2},
    "theme": {"bg_before": bg_before, "bg_after": bg_after, "bg_differs": bg_before != bg_after,
              "data_theme_before": theme_before, "data_theme_after": theme_after,
              "localStorage_before": lsm_before, "localStorage_after": lsm_after,
              "aria_pressed_after": pressed_after, "label_after": label_after,
              "bg_after_reload": bg_reload, "data_theme_after_reload": theme_reload,
              "localStorage_after_reload": lsm_reload, "persisted": persisted,
              "mobile_bg_before": mbg_before, "mobile_bg_after": mbg_after,
              "mobile_changed": mbg_before != mbg_after,
              "pass": (bg_before != bg_after) and persisted and (mbg_before != mbg_after)},
    "served_vs_disk": {"file_size": os.path.getsize(FILE), "served_size": len(resp.get("bytes", b"")),
                       "size_match": os.path.getsize(FILE) == len(resp.get("bytes", b"")),
                       "file_sha256": disk_sha, "served_sha256": served_sha,
                       "hash_match": served_sha == disk_sha,
                       "status": resp.get("status"), "content_type": resp.get("content_type"),
                       "pass": resp.get("status") == 200 and served_sha == disk_sha},
}
regression["pass"] = all(v["pass"] for v in regression.values())

# Screenshot metadata
shots = {}
for name in ("site-desktop.png", "site-mobile.png", "site-light.png", "site-dark.png"):
    pth = os.path.join(EVID, name)
    shots[name] = {"path": pth, "exists": os.path.exists(pth),
                   "bytes": os.path.getsize(pth) if os.path.exists(pth) else 0,
                   "sha256": sha256_file(pth) if os.path.exists(pth) else None}

# New/residual issues (adversarial)
new_issues = []
if not d2_map["390"]["brand_inset_ok"]:
    new_issues.append({
        "id": "R1-header-gutter",
        "severity": "moderate (visual)",
        "summary": ".header-inner still overrides .wrap horizontal padding with `padding: 14px 0`, so the header brand/toggle are flush to the viewport edges at every width below 1080px.",
        "measured": {"390_brand_left": m390["brand"]["left"], "390_toggle_right": m390["themeToggle"]["right"],
                     "320_brand_left": m320["brand"]["left"], "768_brand_left": m768["brand"]["left"],
                     "1024_brand_left": m1024["brand"]["left"], "1440_brand_left": d1440["brand"]["left"]},
        "root_cause": "CSS source order: `.wrap{padding:0 20px}` then `.header-inner{padding:14px 0}` (equal specificity, later wins). The patch added 20px shorthand to .hero/.features/.how but did not touch .header-inner."
    })
if m390["generator"]["left"] <= 0 or m390["generator"]["right"] >= m390["innerWidth"]:
    new_issues.append({
        "id": "R2-generator-full-bleed",
        "severity": "minor (visual/consistency)",
        "summary": ".generator is a .wrap whose own `padding: 34px 26px` replaces the .wrap gutter; below 1080px the panel box is full-bleed (rounded card border/shadow touches the screen edge) while its content is inset 26px.",
        "measured": {"390_generator_left": m390["generator"]["left"], "390_generator_right": m390["generator"]["right"],
                     "390_content_h2_left": m390["genH2"]["left"],
                     "768_generator_left": m768["generator"]["left"], "768_generator_right": m768["generator"]["right"],
                     "1024_generator_left": m1024["generator"]["left"], "1024_generator_right": m1024["generator"]["right"],
                     "1440_generator_left": d1440["generator"]["left"], "1440_generator_right": d1440["generator"]["right"]},
        "note": "Desktop 1440 alignment itself is correct (generator 180..1260). This is a residual consistency issue, not a D2 assertion failure."
    })

defects_fixed = {
    "D1": bool(d1),
    "D2": bool(d2_pass),
    "D3": bool(d3),
    "D4": bool(d4),
}
overall = all(defects_fixed.values()) and regression["pass"]

result["runs"] = {"desktop_1440": d1440, "mobile_390": m390, "mobile_360": m360, "mobile_320": m320,
                  "tablet_768": m768, "laptop_1024": m1024}
del result["runs"]["desktop_1440"]["overflowing"]  # keep JSON lean; summary below
result["checks"] = {
    "1_console": {
        "desktop": runs_d,
        "mobile": runs_m,
        "favicon_404_present": runs_d["favicon_404_present"] or runs_m["favicon_404_present"],
        "desktop_total_errors": runs_d["total_errors"],
        "mobile_total_errors": runs_m["total_errors"],
        "pageerrors_total": runs_d["pageerror_count"] + runs_m["pageerror_count"],
        "icon_is_data_uri": d1440["iconIsDataUri"],
        "icon_href_prefix": (d1440["iconHref"] or "")[:60],
    },
    "2_mobile_gutter": {
        "assertions": "h1.left>0 AND first .card.left>0 AND .brand.left>0 AND scrollWidth<=innerWidth+1",
        "390": d2_map["390"],
        "320": d2_map["320"],
        "adversarial_360": d2_map["360"],
        "adversarial_768": d2_map["768"],
        "adversarial_1024": d2_map["1024"],
        "pass_at_390": d2_pass_at("390"),
        "pass_at_320": d2_pass_at("320"),
        "computed_paddings_390": {
            "header_inner": m390["computed"]["headerInnerPadding"],
            "hero": m390["computed"]["heroPadding"],
            "features": m390["computed"]["featuresPadding"],
            "how": m390["computed"]["howPadding"],
            "generator": m390["computed"]["generatorPadding"],
            "footer_wrap": m390["computed"]["wrapPadding_footer"],
        },
        "pass": bool(d2_pass),
    },
    "3_desktop_alignment": d3_detail,
    "4_tap_target": {"measurements": d4_map, "requirement": "height >= 44", "pass": bool(d4)},
    "5_regression": regression,
    "screenshots": shots,
}
result["defects_fixed"] = defects_fixed
result["new_issues"] = new_issues
result["note_on_D2"] = (
    "D2 is PARTIALLY fixed: h1 and .card now have the 20px gutter (.hero/.features/.how got the 20px shorthand), "
    "but the header brand/toggle still have left=0 because .header-inner's `padding: 14px 0` still overrides .wrap. "
    "The task's D2 assertion explicitly includes the header brand, so D2 is false."
) if not d2_pass else "D2 fully fixed."
result["pass"] = bool(overall)

with open(OUT, "w", encoding="utf-8") as f:
    json.dump(result, f, indent=2, ensure_ascii=False)

log("")
log("=" * 78)
log("SUMMARY")
log("=" * 78)
log("D1 favicon 404 fixed        : %s (desktop errors=%d, mobile errors=%d, favicon404=%s)" % (
    defects_fixed["D1"], runs_d["total_errors"], runs_m["total_errors"], result["checks"]["1_console"]["favicon_404_present"]))
log("D2 mobile gutter fixed      : %s (390 h1=%s card=%s brand=%s ; 320 h1=%s card=%s brand=%s)" % (
    defects_fixed["D2"], m390["h1"]["left"], m390["card"]["left"], m390["brand"]["left"],
    m320["h1"]["left"], m320["card"]["left"], m320["brand"]["left"]))
log("D3 generator aligned @1440  : %s (gen %s..%s vs hero %s..%s / features %s..%s / how %s..%s)" % (
    defects_fixed["D3"], gen["left"], gen["right"], hero["left"], hero["right"],
    feats["left"], feats["right"], how["left"], how["right"]))
log("D4 tap target >=44          : %s (mobile h=%s, desktop h=%s)" % (
    defects_fixed["D4"], m390["themeToggle"]["height"], d1440["themeToggle"]["height"]))
log("Regression suite            : %s (title=%s cards=%d distinct=%d theme=%s persisted=%s hash=%s status=%s)" % (
    regression["pass"], regression["title"]["pass"], d1440["cardsFeatures"], len(distinct),
    regression["theme"]["bg_differs"], persisted, regression["served_vs_disk"]["hash_match"], resp.get("status")))
log("New issues                  : %s" % ([i["id"] for i in new_issues] if new_issues else "none"))
log("OVERALL PASS                : %s" % overall)
log("evidence                    : %s" % OUT)

with open(LOG, "w", encoding="utf-8") as f:
    f.write("\n".join(LOG_LINES) + "\n")
print("\nWROTE", OUT)
print("WROTE", LOG)
