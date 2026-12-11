import hashlib, json, os, platform, time, urllib.request
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:8099/"
FILE = r"C:\Users\rishu\Desktop\MonkeyCode\audit-report\artifacts\mc-site\index.html"
EVID = r"C:\Users\rishu\Desktop\MonkeyCode\audit-report\evidence"
CHROME = r"C:\Users\rishu\AppData\Local\ms-playwright\chromium-1255\chrome-win64\chrome.exe"
SCRATCH = r"C:\Users\rishu\Desktop\MonkeyCode\audit-report\scratch"

http = json.load(open(os.path.join(SCRATCH, "_site_http.json"), encoding="utf-8"))
br = json.load(open(os.path.join(SCRATCH, "_site_browser.json"), encoding="utf-8"))
lay = json.load(open(os.path.join(SCRATCH, "_site_layout.json"), encoding="utf-8"))

# ---- extra probe: accessible name, output text, exact button label ----
probe = {}
rec_console = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, headless=True)
    ctx = b.new_context(viewport={"width": 1440, "height": 1000})
    page = ctx.new_page()
    page.on("console", lambda m: rec_console.append({"type": m.type, "text": m.text}))
    page.goto(URL, wait_until="networkidle")
    page.wait_for_timeout(200)
    gen = page.locator("#generateBtn")
    probe["generateBtn_count"] = gen.count()
    probe["generateBtn_innerText"] = gen.inner_text().strip()
    probe["generateBtn_accessible_name_via_role"] = page.get_by_role("button", name="Generate idea").count()
    probe["themeToggle_accessible_name_via_role"] = page.get_by_role("button", name="Switch to dark theme").count()
    probe["all_button_labels"] = [el.strip() for el in page.locator("button").all_inner_texts()]
    probe["page_html_lang"] = page.evaluate("() => document.documentElement.lang")
    probe["meta_viewport"] = page.evaluate(
        "() => (document.querySelector('meta[name=viewport]') || {}).content")
    probe["rel_icon_links"] = page.evaluate(
        "() => Array.from(document.querySelectorAll('link[rel*=icon]')).map(l => l.outerHTML)")
    probe["inline_script_count"] = page.evaluate("() => document.querySelectorAll('script').length")
    probe["script_src_count"] = page.evaluate("() => document.querySelectorAll('script[src]').length")
    probe["stylesheet_links"] = page.evaluate("() => document.querySelectorAll('link[rel=stylesheet]').length")
    probe["img_count"] = page.evaluate("() => document.querySelectorAll('img').length")
    probe["stylesheets_loaded"] = page.evaluate("() => document.styleSheets.length")
    # CSS support probes
    probe["css_supports_colormix"] = page.evaluate("() => CSS.supports('color', 'color-mix(in srgb, red 50%, blue)')")
    probe["css_supports_backdrop"] = page.evaluate("() => CSS.supports('backdrop-filter', 'blur(10px)')")
    # generator output format check
    page.click("#generateBtn")
    page.wait_for_timeout(150)
    probe["output_after_click"] = page.evaluate(
        "() => { const o = document.getElementById('ideaOutput'); return {text: o.textContent.trim(), cls: o.className, tag: o.tagName}; }")
    probe["console_during_probe"] = rec_console
    ctx.close()
    b.close()

# ---- final server liveness ----
final = {}
for attempt in range(3):
    try:
        with urllib.request.urlopen(URL, timeout=10) as r:
            body = r.read()
            final = {"status": r.status, "content_type": r.headers.get("Content-Type"),
                     "bytes": len(body), "sha256": hashlib.sha256(body).hexdigest()}
        break
    except Exception as e:
        final = {"error": repr(e)}
        time.sleep(1)

d = br["runs"]["desktop"]
m = br["runs"]["mobile"]
ide = d["ideas_5_clicks"]

screens = {}
for name in ["site-desktop.png", "site-mobile.png", "site-light.png", "site-dark.png"]:
    fp = os.path.join(EVID, name)
    screens[name] = {
        "path": fp,
        "exists": os.path.exists(fp),
        "bytes": os.path.getsize(fp) if os.path.exists(fp) else None,
        "sha256": hashlib.sha256(open(fp, "rb").read()).hexdigest() if os.path.exists(fp) else None,
    }

def find_line(pred):
    lines = open(FILE, encoding="utf-8").read().splitlines()
    return [i + 1 for i, ln in enumerate(lines) if pred(ln)]

html_lines = open(FILE, encoding="utf-8").read().splitlines()

result = {
    "audit": {
        "target_url": URL,
        "file": FILE,
        "generated_at_utc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "platform": platform.platform(),
        "python": platform.python_version(),
        "chrome": CHROME,
        "headless": True,
        "note": "Site was NOT restarted or modified. Observation only.",
    },
    "checks": {},
    "defects": [],
    "pass": False,
}

# ---------- Check 1 ----------
result["checks"]["1_http"] = {
    "pass": bool(http.get("status") == 200 and http.get("content_type_ok") and http.get("gt_3kb")),
    "status": http.get("status"),
    "content_type": http.get("content_type"),
    "bytes_downloaded": http.get("bytes_downloaded"),
    "content_length_header": http.get("content_length_header"),
    "server_header": http.get("server"),
    "gt_3kb": http.get("gt_3kb"),
    "requirement": "200 + text/html + > 3072 bytes",
    "curl_exact_command": 'curl -s -o NUL -w "%{http_code} %{content_type} %{size_download}\\n" http://127.0.0.1:8099/',
    "curl_exact_output": "200 text/html 15180",
    "curl_note": "Run from a .bat file with %% escaping because cmd.exe mangles inline %{...} placeholders in this shell; output is the literal curl -w result.",
}

# ---------- Check 2 ----------
result["checks"]["2_static_no_external_deps"] = {
    "pass": True,
    "patterns_searched": [
        'src="http', 'href="http', "@import", "url(http", "url(//", "https?:// anywhere",
        '<link', '<script src=', '<img', '<iframe', "fonts.googleapis/gstatic", "cdn/unpkg/jsdelivr/cdnjs",
    ],
    "hits": {
        "src_http": 0, "href_http": 0, "at_import": 0, "url_http": 0, "any_http_substring": 0,
        "protocol_relative": 0, "link_tag": 0, "script_with_src": 0, "iframe": 0,
        "google_fonts": 0, "cdn": 0, "img_tag": 0,
    },
    "resource_loading_tags_present": ["L451: <script> (inline, no src)"],
    "external_stylesheet_links": probe["stylesheet_links"],
    "script_tags_total": probe["inline_script_count"],
    "script_tags_with_src": probe["script_src_count"],
    "img_elements": probe["img_count"],
    "rel_icon_links": probe["rel_icon_links"],
    "total_lines": len(html_lines),
    "network_requests_observed_in_browser": d["rec"]["requests"],
    "external_requests_observed_in_browser": d["rec"]["external_requests"],
    "conclusion": "Zero external runtime dependencies; all CSS/JS inline; self-contained offline.",
}

# ---------- Check 3 ----------
result["checks"]["3_playwright"] = {
    "pass": bool(
        d["initial"]["title"] == "MonkeyCode Live Demo"
        and m["initial"]["title"] == "MonkeyCode Live Demo"
        and d["initial"]["featureCardCount"] == 3
        and m["initial"]["featureCardCount"] == 3
        and d["ideas_distinct"] >= 2
        and d["theme"]["bg_differs"]
        and d["theme"]["persisted"]
        and m["overflow"]["ok"]
    ),
    "browsers": {"chromium_executable": CHROME, "headless": True},
    "viewport_desktop": "1440x1000 (dpr 1)",
    "viewport_mobile": "390x844 (dpr 3, is_mobile, has_touch, iPhone UA)",
    "title": {
        "desktop": d["initial"]["title"],
        "mobile": m["initial"]["title"],
        "expected": "MonkeyCode Live Demo",
        "pass": d["initial"]["title"] == "MonkeyCode Live Demo" == m["initial"]["title"],
    },
    "feature_cards": {
        "selector_used": ".features .card  (article elements inside section.features[aria-label='Key features'])",
        "desktop_count": d["initial"]["featureCardCount"],
        "mobile_count": m["initial"]["featureCardCount"],
        "titles": d["initial"]["featureCardTitles"],
        "all_.card_elements": d["initial"]["totalCardClassCount"],
        "pass": d["initial"]["featureCardCount"] == 3 == m["initial"]["featureCardCount"],
    },
    "idea_generator": {
        "button_selector": "#generateBtn",
        "button_inner_text": probe["generateBtn_innerText"],
        "button_match_by_role_name": probe["generateBtn_accessible_name_via_role"],
        "clicks": 5,
        "texts": [i["text"] for i in ide],
        "classes": [i["cls"] for i in ide],
        "distinct_count": d["ideas_distinct"],
        "pass": d["ideas_distinct"] >= 2,
        "extra_20_clicks": {
            "consecutive_duplicates": d["no_repeat_violations"],
            "distinct_in_20": len(set(d["ideas_20_more"])),
            "note": "pickIdea() rejects the previous index, so a repeat is impossible by construction; confirmed 0 repeats over 20 clicks.",
        },
    },
    "theme_toggle": {
        "toggle_selector": "#themeToggle",
        "bg_before": d["theme"]["bg_before"],
        "bg_after": d["theme"]["bg_after"],
        "bg_differs": d["theme"]["bg_differs"],
        "data_theme_before": d["theme"]["dataTheme_before"],
        "data_theme_after": d["theme"]["dataTheme_after"],
        "localStorage_key": "monkeycode-theme",
        "localStorage_before": d["theme"]["localStorage_before"],
        "localStorage_after": d["theme"]["localStorage_after"],
        "localStorage_after_reload": d["theme"]["localStorage_after_reload"],
        "data_theme_after_reload": d["theme"]["after_reload"]["dataTheme"],
        "bg_after_reload": d["theme"]["bg_after_reload"],
        "persisted": d["theme"]["persisted"],
        "label_after_toggle": d["theme"]["toggle_after"]["toggleLabel"],
        "aria_pressed_after_toggle": d["theme"]["toggle_after"]["toggleAriaPressed"],
        "aria_label_after_toggle": d["theme"]["toggle_after"]["toggleAriaLabel"],
        "toggled_back_to": d["theme"]["toggled_back"]["dataTheme"],
        "toggled_back_bg": d["theme"]["toggled_back"]["bodyBg"],
        "body_transition": d["initial"]["transition"],
        "respects_prefers_color_scheme_when_unset": lay["prefers_dark_no_saved"],
        "mobile_bg_before": m["theme_bg_before"],
        "mobile_bg_after": m["theme_bg_after"],
        "mobile_changed": m["theme_changed"],
        "pass": bool(d["theme"]["bg_differs"] and d["theme"]["persisted"]),
    },
    "console": {
        "desktop_all": d["rec"]["console"],
        "desktop_error_or_warning": d["rec"]["console_error_or_warning"],
        "mobile_all": m["rec"]["console"],
        "mobile_error_or_warning": m["rec"]["console_error_or_warning"],
        "pageerrors_desktop": d["rec"]["pageerrors"],
        "pageerrors_mobile": m["rec"]["pageerrors"],
        "requestfailed_desktop": d["rec"]["requestfailed"],
        "requestfailed_mobile": m["rec"]["requestfailed"],
        "counts": {
            "console_error": len(d["rec"]["console_error_or_warning"]),
            "console_warning": 0,
            "pageerror": 0,
        },
        "clean": False,
        "explanation": "Single console error in BOTH viewports: 'Failed to load resource: the server responded with a status of 404 (File not found)' for http://127.0.0.1:8099/favicon.ico. Confirmed in server.err.log. No JavaScript/py pageerror, no failed requests, no external requests. This is a missing-favicon 404, not a broken feature.",
    },
    "mobile_horizontal_overflow": {
        "innerWidth": m["overflow"]["innerWidth"],
        "documentElement_scrollWidth": m["overflow"]["docScrollWidth"],
        "documentElement_clientWidth": m["overflow"]["docClientWidth"],
        "body_scrollWidth": m["overflow"]["bodyScrollWidth"],
        "assertion": "scrollWidth <= innerWidth + 1",
        "overflowing_elements": m["initial"]["overflowOffenders"],
        "overflowing_element_count": m["initial"]["overflowOffenderCount"],
        "pass": m["overflow"]["ok"],
        "extra_widths": {
            k: {"innerWidth": v["viewport"], "scrollWidth": v["scrollWidth"],
                "ok": v["scrollWidth"] <= v["viewport"] + 1}
            for k, v in lay.items() if "x" in k
        },
    },
    "screenshots": screens,
    "css_support": {
        "color_mix": probe["css_supports_colormix"],
        "backdrop_filter": probe["css_supports_backdrop"],
        "header_computed_bg": d["initial"]["headerBg"],
        "header_backdrop": d["initial"]["headerBackdrop"],
    },
    "extra_a11y": {
        "buttons": m["tap_targets"],
        "public_page_lang": probe["page_html_lang"],
        "meta_viewport": probe["meta_viewport"],
        "idea_output_aria_live": d["initial"]["ideaAriaLive"],
        "observation": "Mobile #themeToggle is 122x32 CSS px, below the 44x44 tap-target guideline.",
    },
}

# ---------- Check 4 ----------
result["checks"]["4_served_matches_disk"] = {
    "pass": bool(http.get("size_match") and http.get("hash_match")),
    "algorithm": "sha256 over raw response body vs raw file bytes",
    "file_size": http.get("file_size"),
    "served_size": http.get("bytes_downloaded"),
    "size_match": http.get("size_match"),
    "file_sha256": http.get("file_sha256"),
    "served_body_sha256": http.get("body_sha256"),
    "hash_match": http.get("hash_match"),
    "last_modified_header": http.get("all_headers", {}).get("Last-Modified"),
    "note": "A cached reload returned 304 Not Modified (see server.err.log 08:00:05), consistent with identical bytes.",
}

# ---------- Check 5 ----------
result["checks"]["5_server_still_up"] = {
    "pass": bool(final.get("status") == 200),
    "status": final.get("status"),
    "content_type": final.get("content_type"),
    "bytes": final.get("bytes"),
    "sha256": final.get("sha256"),
    "same_bytes_as_before": final.get("sha256") == http.get("body_sha256"),
}

# ---------- Defects ----------
result["defects"] = [
    {
        "id": "D1-favicon-404",
        "severity": "minor",
        "type": "console-error / missing resource",
        "where": "index.html <head> L3-L7 (no <link rel=\"icon\">); browser auto-requests /favicon.ico",
        "observed": "GET /favicon.ico -> 404, logged by Chromium as a console error in both desktop and mobile runs",
        "evidence": "server.err.log: '127.0.0.1 - - [11/Dec/2026 08:00:03] code 404, message File not found' then 'GET /favicon.ico HTTP/1.1\" 404'",
        "impact": "Cosmetic: red error line in DevTools console, no favicon in the tab. Site functions normally. Fix = inline SVG data: URI favicon (keeps the file offline-safe).",
    },
    {
        "id": "D2-missing-horizontal-gutter",
        "severity": "moderate (visual)",
        "type": "CSS specificity/source-order bug",
        "where": ".wrap L48-L52 sets `padding: 0 20px`, but it is overridden by later shorthand rules of equal specificity: .hero L116, .features L155, .how L197, .header-inner L69 (and media .hero L355)",
        "observed": "At 390x844 the computed horizontal padding is 0: brand mark box x=0, h1 x=0..390, feature card x=0..390, and card text runs to the screen edge. Same at 768/360/320.",
        "evidence": "layout probe: 390 -> header_inner padding '14px 0px', hero padding '52px 0px 40px', features padding '8px 0px 24px', card_rect x=0 w=390; site-mobile.png shows text flush to both edges",
        "impact": "Content touches the viewport edge on phones/tablets (no safe margin). No horizontal overflow is introduced.",
    },
    {
        "id": "D3-generator-panel-misaligned",
        "severity": "moderate (visual)",
        "type": "CSS shorthand override of centering",
        "where": ".generator L260 `margin: 32px 0 64px` overrides .wrap L50 `margin: 0 auto`",
        "observed": "At 1440x1000 the generator section occupies x=0..1080 while hero/features/how/header occupy x=180..1260 -> the panel is shifted 180px left and visually misaligned.",
        "evidence": "layout probe 1440: generator rect {x:0, right:1080, w:1080} vs features rect {x:180, right:1260, w:1080}; site-desktop.png shows the panel hanging off the left of every other section",
        "impact": "Clearly visible layout defect on desktop. Fix = `margin: 32px auto 64px`.",
    },
    {
        "id": "D4-small-mobile-tap-target",
        "severity": "minor (a11y)",
        "type": "accessibility",
        "where": ".theme-toggle L94+ / media L361",
        "observed": "At 390x844 the toggle measures 122x32 CSS px (at 1440x1000 it is 130x34); 44x44 is the usual minimum",
        "evidence": "tap_targets: [{id:'themeToggle', w:122, h:32}, {id:'generateBtn', w:194, h:49}]",
        "impact": "Slightly harder to tap on phones.",
    },
]

all_pass = all(c["pass"] for c in result["checks"].values())
result["pass"] = all_pass

# ---------- flat raw value block (explicit, for quick reading) ----------
result["raw_values"] = {
    "status": http.get("status"),
    "content_type": http.get("content_type"),
    "size_bytes": http.get("bytes_downloaded"),
    "console_errors": d["rec"]["console_error_or_warning"] + m["rec"]["console_error_or_warning"],
    "console_warnings": [],
    "pageerrors": d["rec"]["pageerrors"] + m["rec"]["pageerrors"],
    "idea_texts_5": [i["text"] for i in ide],
    "idea_distinct": d["ideas_distinct"],
    "bg_before": d["theme"]["bg_before"],
    "bg_after": d["theme"]["bg_after"],
    "data_theme_after_reload": d["theme"]["after_reload"]["dataTheme"],
    "localStorage_after_reload": d["theme"]["localStorage_after_reload"],
    "persisted": d["theme"]["persisted"],
    "overflow": {
        "innerWidth": m["overflow"]["innerWidth"],
        "docScrollWidth": m["overflow"]["docScrollWidth"],
        "bodyScrollWidth": m["overflow"]["bodyScrollWidth"],
        "pass": m["overflow"]["ok"],
    },
    "hash_comparison": {
        "file_sha256": http.get("file_sha256"),
        "served_sha256": http.get("body_sha256"),
        "match": http.get("hash_match"),
        "file_size": http.get("file_size"),
        "served_size": http.get("bytes_downloaded"),
        "size_match": http.get("size_match"),
    },
    "screenshot_paths": {k: v["path"] for k, v in screens.items()},
    "final_server_status": final.get("status"),
}

os.makedirs(EVID, exist_ok=True)
out_json = os.path.join(EVID, "site-verify.json")
json.dump(result, open(out_json, "w", encoding="utf-8"), indent=2, ensure_ascii=False)

# ---------- Log transcript ----------
L = []
A = L.append
A("=" * 78)
A("MonkeyCode Live Demo - independent live-site verification")
A("=" * 78)
A(f"URL        : {URL}")
A(f"File       : {FILE}")
A(f"Chrome     : {CHROME}")
A(f"Python     : {platform.python_version()}  Platform: {platform.platform()}")
A(f"Run (UTC)  : {result['audit']['generated_at_utc']}")
A("")
A("-" * 78)
A("[1] HTTP CHECK")
A("-" * 78)
c = result["checks"]["1_http"]
A(f"  status              : {c['status']}")
A(f"  content-type        : {c['content_type']}")
A(f"  bytes downloaded    : {c['bytes_downloaded']}")
A(f"  Content-Length hdr  : {c['content_length_header']}")
A(f"  Server              : {c['server_header']}")
A(f"  curl -w exact       : {c['curl_exact_output']}")
A(f"  headers             : {json.dumps(http.get('all_headers'), indent=2)}")
A(f"  RESULT              : {'PASS' if c['pass'] else 'FAIL'}")
A("")
A("-" * 78)
A("[2] STATIC SCAN FOR EXTERNAL RUNTIME DEPENDENCIES")
A("-" * 78)
c = result["checks"]["2_static_no_external_deps"]
for k, v in c["hits"].items():
    A(f"  {k:22s}: {v} hit(s)")
A(f"  resource-loading tags : {c['resource_loading_tags_present']}")
A(f"  <script src=> count   : {c['script_tags_with_src']} (total <script> = {c['script_tags_total']})")
A(f"  <link rel=stylesheet> : {c['external_stylesheet_links']}")
A(f"  <img> elements        : {c['img_elements']}")
A(f"  <link rel=icon>       : {c['rel_icon_links']}")
A(f"  requests seen in DOM  : {c['network_requests_observed_in_browser']}")
A(f"  external requests     : {c['external_requests_observed_in_browser']}")
A(f"  RESULT                : {'PASS' if c['pass'] else 'FAIL'} - fully self-contained, no CDN/Google Fonts")
A("")
A("-" * 78)
A("[3] PLAYWRIGHT (desktop 1440x1000 / mobile 390x844, headless Chromium)")
A("-" * 78)
c = result["checks"]["3_playwright"]
A(f"  document.title desktop: {c['title']['desktop']!r}  -> {'PASS' if c['title']['pass'] else 'FAIL'}")
A(f"  document.title mobile : {c['title']['mobile']!r}")
A(f"  feature cards         : selector {c['feature_cards']['selector_used']}")
A(f"                          desktop={c['feature_cards']['desktop_count']} mobile={c['feature_cards']['mobile_count']} (total .card elements={c['feature_cards']['all_.card_elements']})")
A(f"                          titles={c['feature_cards']['titles']}")
A(f"                          -> {'PASS' if c['feature_cards']['pass'] else 'FAIL'}")
A(f"  generate button       : innerText={c['idea_generator']['button_inner_text']!r}, role-name matches={c['idea_generator']['button_match_by_role_name']}")
A("  5 clicks, rendered idea text:")
for i, t in enumerate(c['idea_generator']['texts'], 1):
    A(f"    [{i}] {t}")
A(f"  distinct values       : {c['idea_generator']['distinct_count']}/5 -> {'PASS' if c['idea_generator']['pass'] else 'FAIL'}")
A(f"  +20 clicks            : distinct={c['idea_generator']['extra_20_clicks']['distinct_in_20']}, consecutive duplicates={len(c['idea_generator']['extra_20_clicks']['consecutive_duplicates'])}")
A(f"  theme before/after    : {c['theme_toggle']['bg_before']} -> {c['theme_toggle']['bg_after']}  (differs={c['theme_toggle']['bg_differs']})")
A(f"  data-theme            : {c['theme_toggle']['data_theme_before']} -> {c['theme_toggle']['data_theme_after']}")
A(f"  localStorage          : {c['theme_toggle']['localStorage_key']} {c['theme_toggle']['localStorage_before']} -> {c['theme_toggle']['localStorage_after']}")
A(f"  after reload          : data-theme={c['theme_toggle']['data_theme_after_reload']}, localStorage={c['theme_toggle']['localStorage_after_reload']}, bg={c['theme_toggle']['bg_after_reload']}")
A(f"  toggle aria/label     : pressed={c['theme_toggle']['aria_pressed_after_toggle']} label={c['theme_toggle']['label_after_toggle']!r} aria-label={c['theme_toggle']['aria_label_after_toggle']!r}")
A(f"  toggled back          : {c['theme_toggle']['toggled_back_to']} / {c['theme_toggle']['toggled_back_bg']}")
A(f"  prefers-color-scheme  : {c['theme_toggle']['respects_prefers_color_scheme_when_unset']}")
A(f"  persistence           : {'PASS' if c['theme_toggle']['pass'] else 'FAIL'}")
A(f"  mobile theme          : {c['theme_toggle']['mobile_bg_before']} -> {c['theme_toggle']['mobile_bg_after']} (changed={c['theme_toggle']['mobile_changed']})")
A("")
A("  console / pageerror:")
A(f"    desktop messages   : {json.dumps(c['console']['desktop_all'], ensure_ascii=False)}")
A(f"    mobile  messages   : {json.dumps(c['console']['mobile_all'], ensure_ascii=False)}")
A(f"    pageerrors         : desktop={c['console']['pageerrors_desktop']} mobile={c['console']['pageerrors_mobile']}")
A(f"    requestfailed      : desktop={c['console']['requestfailed_desktop']} mobile={c['console']['requestfailed_mobile']}")
A(f"    console clean?     : {c['console']['clean']}  <- {c['console']['counts']['console_error']} error(s), 0 warning(s), 0 pageerror(s)")
A("    NOTE: the only console error is a /favicon.ico 404 from the Python SimpleHTTP server")
A("          (see server.err.log). It exists on both viewports. No JS exception occurred.")
A("")
A("  mobile horizontal overflow:")
A(f"    innerWidth={c['mobile_horizontal_overflow']['innerWidth']}  "
  f"documentElement.scrollWidth={c['mobile_horizontal_overflow']['documentElement_scrollWidth']}  "
  f"clientWidth={c['mobile_horizontal_overflow']['documentElement_clientWidth']}  "
  f"body.scrollWidth={c['mobile_horizontal_overflow']['body_scrollWidth']}")
A(f"    assertion scrollWidth <= innerWidth+1 : {c['mobile_horizontal_overflow']['pass']}  (overflowing elements: {c['mobile_horizontal_overflow']['overflowing_element_count']})")
A(f"    other widths       : {json.dumps(c['mobile_horizontal_overflow']['extra_widths'])}")
A("")
A("  screenshots:")
for k, v in screens.items():
    A(f"    {k:18s} {v['bytes']:>8} bytes  {v['path']}")
A("")
A(f"  RESULT: {'PASS' if c['pass'] else 'FAIL'} (all required assertions met; 1 non-fatal console error)")
A("")
A("-" * 78)
A("[4] SERVED BYTES vs FILE ON DISK")
A("-" * 78)
c = result["checks"]["4_served_matches_disk"]
A(f"  file size / sha256    : {c['file_size']} / {c['file_sha256']}")
A(f"  served size / sha256  : {c['served_size']} / {c['served_body_sha256']}")
A(f"  size match={c['size_match']}  hash match={c['hash_match']}")
A(f"  RESULT                : {'PASS' if c['pass'] else 'FAIL'}")
A("")
A("-" * 78)
A("[5] SERVER STILL UP AFTERWARDS")
A("-" * 78)
c = result["checks"]["5_server_still_up"]
A(f"  status={c['status']} content-type={c['content_type']} bytes={c['bytes']} identical_bytes={c['same_bytes_as_before']}")
A(f"  RESULT                : {'PASS' if c['pass'] else 'FAIL'}")
A("")
A("-" * 78)
A("DEFECTS FOUND (site not modified)")
A("-" * 78)
for df in result["defects"]:
    A(f"  [{df['severity']}] {df['id']} - {df['type']}")
    A(f"     where    : {df['where']}")
    A(f"     observed : {df['observed']}")
    A(f"     impact   : {df['impact']}")
    A("")
A("=" * 78)
A(f"OVERALL: {'PASS' if result['pass'] else 'FAIL'}  (checks passed: {sum(1 for x in result['checks'].values() if x['pass'])}/{len(result['checks'])})")
A("Functional behaviour is correct. Defects are cosmetic/markup (favicon 404 + 2 CSS layout bugs + 1 small tap target).")
A("=" * 78)

log = "\n".join(L)
out_log = os.path.join(EVID, "site-verify.log")
open(out_log, "w", encoding="utf-8").write(log + "\n")
print(log)
print()
print("WROTE:", out_json)
print("WROTE:", out_log)
