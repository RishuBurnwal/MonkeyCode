import re
F = r"C:\Users\rishu\Desktop\MonkeyCode\audit-report\artifacts\mc-site\index.html"
lines = open(F, encoding="utf-8").read().splitlines()
targets = [
    r"^\s*\.wrap\s*\{",
    r"^\s*\.hero\s*\{",
    r"^\s*\.features\s*\{",
    r"^\s*\.how\s*\{",
    r"^\s*\.generator\s*\{",
    r"^\s*\.header-inner\s*\{",
    r"^\s*header\.site-header\s*\{",
    r"^\s*\.theme-toggle\s*\{",
    r"^\s*footer\.site-footer\s*\{",
    r"^\s*@media \(max-width: 820px\)",
    r"^\s*@media \(max-width: 420px\)",
    r"^\s*<script>",
    r"^\s*<button id=\"generateBtn\"",
    r"^\s*<button id=\"themeToggle\"",
]
for t in targets:
    for i, ln in enumerate(lines):
        if re.match(t, ln):
            # print the whole rule block (until closing brace at same indent)
            block = []
            depth = 0
            for j in range(i, min(i + 8, len(lines))):
                block.append(f"L{j+1}: {lines[j]}")
                depth += lines[j].count("{") - lines[j].count("}")
                if depth <= 0 and j > i:
                    break
            print("\n".join(block))
            print("-" * 60)
            break
