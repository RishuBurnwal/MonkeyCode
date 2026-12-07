from pathlib import Path

root = Path(r"C:\Users\rishu\Desktop\MonkeyCode")
before = (root / "audit-report/evidence/git-status-before.txt").read_text(encoding="utf-8", errors="ignore").splitlines()
after = (root / "audit-report/evidence/git-status-after.txt").read_text(encoding="utf-8", errors="ignore").splitlines()
print("before:", len(before), "after:", len(after))
new = [l for l in after if l.strip() and l not in before]
print("new lines vs baseline:", len(new))
for line in new[:20]:
    print(" ", line[:120])
print("root tmp leftovers:", [p.name for p in root.glob(".tmp-*")])
