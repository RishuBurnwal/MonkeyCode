import json, os
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:8099/"
CHROME = r"C:\Users\rishu\AppData\Local\ms-playwright\chromium-1255\chrome-win64\chrome.exe"

MEASURE = r"""
() => {
  const q = s => document.querySelector(s);
  const px = el => el ? getComputedStyle(el).padding : null;
  const rect = el => { if (!el) return null; const r = el.getBoundingClientRect();
      return {x: Math.round(r.x), right: Math.round(r.right), w: Math.round(r.width)}; };
  return {
    viewport: window.innerWidth,
    wrap_padding: q('.wrap') ? getComputedStyle(q('.wrap')).padding : null,
    hero: { padding: px(q('.hero')), rect: rect(q('.hero')), h1_rect: rect(q('#hero-title')),
            h1_font: q('#hero-title') ? getComputedStyle(q('#hero-title')).fontSize : null,
            sub_rect: rect(q('.subtext')) },
    features: { padding: px(q('.features')), rect: rect(q('.features')), card_rect: rect(q('.features .card')) },
    how: { padding: px(q('.how')), rect: rect(q('.how')) },
    generator: { padding: px(q('.generator')), rect: rect(q('.generator')), btn_rect: rect(q('#generateBtn')) },
    header_inner: { padding: px(q('.header-inner')), rect: rect(q('.header-inner')), brand_rect: rect(q('.brand')),
                    toggle_rect: rect(q('#themeToggle')), toggle_h: q('#themeToggle') ? Math.round(q('#themeToggle').getBoundingClientRect().height) : null },
    footer_inner: { padding: px(q('footer .wrap')), rect: rect(q('footer .wrap')) },
    scrollWidth: document.documentElement.scrollWidth
  };
}
"""

out = {}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, headless=True)
    for w, h, mobile in [(1440, 1000, False), (768, 1024, False), (390, 844, True), (360, 780, True), (320, 700, True)]:
        ctx = b.new_context(viewport={"width": w, "height": h}, is_mobile=mobile, has_touch=mobile)
        page = ctx.new_page()
        page.goto(URL, wait_until="networkidle")
        page.wait_for_timeout(200)
        out[f"{w}x{h}"] = page.evaluate(MEASURE)
        ctx.close()

    # prefers-color-scheme: dark with no saved preference
    ctx = b.new_context(viewport={"width": 1440, "height": 1000}, color_scheme="dark")
    page = ctx.new_page()
    page.goto(URL, wait_until="networkidle")
    page.wait_for_timeout(300)
    out["prefers_dark_no_saved"] = page.evaluate(
        "() => ({dataTheme: document.documentElement.getAttribute('data-theme'), "
        "bg: getComputedStyle(document.body).backgroundColor, "
        "lsm: localStorage.getItem('monkeycode-theme')})"
    )
    ctx.close()
    b.close()

for k, v in out.items():
    print("===", k)
    print(json.dumps(v, indent=1))
json.dump(out, open(r"C:\Users\rishu\Desktop\MonkeyCode\audit-report\scratch\_site_layout.json", "w", encoding="utf-8"), indent=2)
