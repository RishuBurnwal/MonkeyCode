"""Apply the 4 verifier-reported defects to the MonkeyCode-generated site."""
from pathlib import Path

p = Path(r"C:\Users\rishu\Desktop\MonkeyCode\audit-report\artifacts\mc-site\index.html")
with p.open(encoding="utf-8", newline="") as fh:
    text = fh.read()

edits = [
    # D1: inline favicon so Chromium never requests /favicon.ico (404 console error)
    ('<meta charset="UTF-8">',
     '<meta charset="UTF-8">\r\n'
     '<link rel="icon" href="data:image/svg+xml,'
     "%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E"
     "%3Crect width='32' height='32' rx='8' fill='%236c5ce7'/%3E"
     "%3Ctext x='16' y='23' font-family='Arial,sans-serif' font-size='19' "
     "font-weight='bold' fill='white' text-anchor='middle'%3EM%3C/text%3E%3C/svg%3E\">"),
    # D4: 44px minimum tap target
    ('    padding: 8px 14px;\r\n    font-size: 0.85rem;',
     '    padding: 8px 14px;\r\n    min-height: 44px;\r\n    min-width: 44px;\r\n    font-size: 0.85rem;'),
    # D2: .wrap gutter was overridden by these shorthands
    ('  .hero {\r\n    padding: 72px 0 56px;',
     '  .hero {\r\n    padding: 72px 20px 56px;'),
    ('    gap: 22px;\r\n    padding: 8px 0 24px;',
     '    gap: 22px;\r\n    padding: 8px 20px 24px;'),
    ('  .how {\r\n    padding: 56px 0 40px;',
     '  .how {\r\n    padding: 56px 20px 40px;'),
    ('    .hero { padding: 52px 0 40px; }',
     '    .hero { padding: 52px 20px 40px; }'),
    # D3: generator panel lost its auto-centering
    ('  .generator {\r\n    margin: 32px 0 64px;',
     '  .generator {\r\n    margin: 32px auto 64px;'),
    # D4 (small viewport override)
    ('.theme-toggle { padding: 7px 12px; font-size: 0.8rem; }',
     '.theme-toggle { padding: 7px 12px; min-height: 44px; font-size: 0.8rem; }'),
]

for old, new in edits:
    count = text.count(old)
    assert count == 1, f"expected 1 occurrence, got {count}: {old[:60]!r}"
    text = text.replace(old, new)

p.write_text(text, encoding="utf-8", newline="")
print("patched", p, p.stat().st_size, "bytes")
