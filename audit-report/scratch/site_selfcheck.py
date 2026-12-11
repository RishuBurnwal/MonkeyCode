"""Quick self-check of the fixed site with Playwright."""
import json
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:8099/"
CHROME = r"C:\Users\rishu\AppData\Local\ms-playwright\chromium-1255\chrome-win64\chrome.exe"
out = {}

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=CHROME, headless=True)

    def measure(width, height):
        ctx = browser.new_context(viewport={"width": width, "height": height})
        page = ctx.new_page()
        errors, pageerrors = [], []
        page.on("console", lambda m: errors.append(f"{m.type}:{m.text}") if m.type in ("error", "warning") else None)
        page.on("pageerror", lambda e: pageerrors.append(str(e)))
        page.goto(URL, wait_until="networkidle")
        r = page.evaluate("""() => {
          const rect = s => { const e = document.querySelector(s); if (!e) return null;
            const b = e.getBoundingClientRect(); return {l:+b.left.toFixed(1), r:+b.right.toFixed(1), w:+b.width.toFixed(1), h:+b.height.toFixed(1)}; };
          return {
            vw: window.innerWidth,
            scrollW: document.documentElement.scrollWidth,
            brand: rect('.brand'),
            hero: rect('.hero'),
            features: rect('.features'),
            generator: rect('.generator'),
            how: rect('.how'),
            toggle: rect('#themeToggle'),
            cards: document.querySelectorAll('.card').length,
            title: document.title,
            headerPad: getComputedStyle(document.querySelector('.header-inner')).padding,
            genPad: getComputedStyle(document.querySelector('.generator')).padding,
            genMaxW: getComputedStyle(document.querySelector('.generator')).maxWidth,
            bg: getComputedStyle(document.body).backgroundColor,
            theme: document.documentElement.getAttribute('data-theme'),
          };
        }""")
        ideas = []
        for _ in range(5):
            page.click("#generateBtn")
            ideas.append(page.inner_text("#ideaOutput").strip())
        r["ideas"] = ideas
        r["console"] = errors
        r["pageerrors"] = pageerrors
        # theme toggle + persistence
        if width == 1440:
            page.click("#themeToggle")
            r["bg_after"] = page.evaluate("getComputedStyle(document.body).backgroundColor")
            r["stored"] = page.evaluate("localStorage.getItem('monkeycode-theme')")
            page.reload(wait_until="networkidle")
            r["bg_reload"] = page.evaluate("getComputedStyle(document.body).backgroundColor")
            r["theme_reload"] = page.evaluate("document.documentElement.getAttribute('data-theme')")
        ctx.close()
        return r

    out["desktop"] = measure(1440, 1000)
    out["mobile"] = measure(390, 844)
    out["small"] = measure(320, 700)
    out["tablet"] = measure(768, 900)
    browser.close()

print(json.dumps(out, indent=2, ensure_ascii=False))
with open(r"C:\Users\rishu\Desktop\MonkeyCode\audit-report\evidence\site-selfcheck.json", "w", encoding="utf-8") as f:
    json.dump(out, f, indent=2, ensure_ascii=False)
