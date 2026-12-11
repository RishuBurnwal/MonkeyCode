import re

FILE = r"C:\Users\rishu\Desktop\MonkeyCode\audit-report\artifacts\mc-site\index.html"
raw = open(FILE, "rb").read()
print("bytes:", len(raw))
print("first64:", raw[:64])
print("lf:", raw.count(b"\n"), "crlf:", raw.count(b"\r\n"))
print("contains 'script':", raw.count(b"script"))
text = raw.decode("utf-8")
lines = text.splitlines()
print("lines:", len(lines))

pats = {
    "src_http": r'src\s*=\s*["\']?\s*https?://',
    "href_http": r'href\s*=\s*["\']?\s*https?://',
    "at_import": r'@import',
    "url_http": r'url\(\s*["\']?\s*(https?:)?//',
    "any_http": r'https?://',
    "protocol_rel": r'(src|href)\s*=\s*["\']//',
    "link_tag": r'<link\b',
    "script_src": r'<script[^>]*\bsrc\s*=',
    "iframe": r'<iframe\b',
    "fonts": r'fonts\.(googleapis|gstatic)',
    "cdn": r'\b(cdn|unpkg|jsdelivr|cdnjs)\b',
    "img_tag": r'<img\b',
    "svg_use": r'<use\b',
}

print("\n=== pattern hits (line numbers) ===")
for name, p in pats.items():
    hits = [(i + 1, ln.strip()[:160]) for i, ln in enumerate(lines) if re.search(p, ln, re.I)]
    print(f"{name}: {len(hits)} hits")
    for ln_no, ln in hits:
        print(f"   L{ln_no}: {ln}")

print("\n=== all tags that can load resources ===")
for i, ln in enumerate(lines):
    if re.search(r'<(link|script|img|iframe|video|audio|source|object|embed|use|image)\b', ln, re.I):
        print(f"  L{i+1}: {ln.strip()[:200]}")
