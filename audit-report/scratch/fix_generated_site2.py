"""Second fix pass: header gutter (R1) + generator full-bleed below 1080px (R2)."""
from pathlib import Path

p = Path(r"C:\Users\rishu\Desktop\MonkeyCode\audit-report\artifacts\mc-site\index.html")
with p.open(encoding="utf-8", newline="") as fh:
    text = fh.read()

edits = [
    # R1: .header-inner shorthand padding replaced .wrap's horizontal gutter
    ('    gap: 16px;\r\n    padding: 14px 0;',
     '    gap: 16px;\r\n    padding: 14px 20px;'),
    # R2: the generator is a card (border/shadow), so cap its box width instead of
    # letting .generator's padding shorthand replace the .wrap gutter.
    ('  .generator {\r\n    margin: 32px auto 64px;',
     '  .generator {\r\n    margin: 32px auto 64px;\r\n'
     '    max-width: min(1080px, calc(100% - 40px));'),
]

for old, new in edits:
    count = text.count(old)
    assert count == 1, f"expected 1 occurrence, got {count}: {old[:50]!r}"
    text = text.replace(old, new)

with p.open("w", encoding="utf-8", newline="") as fh:
    fh.write(text)
print("patched", p, p.stat().st_size, "bytes")
