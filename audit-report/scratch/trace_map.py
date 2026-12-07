import json
import re
from pathlib import Path

ROOT = Path(r"C:\Users\rishu\Desktop\MonkeyCode")
data = json.loads((ROOT / "audit-report/evidence/console-errors.json").read_text(encoding="utf-8"))

print("== /manager route heads with USER session ==")
for r in data["routes"]:
    if str(r.get("path", "")).startswith("/manager") or str(r.get("path", "")).startswith("/console"):
        print(" ", r.get("path"), "|", str(r.get("head", r.get("error", "")))[:160])

logp = ROOT / ".install-logs/backend.log"
text = re.sub(r"\x1b\[[0-9;]*m", "", logp.read_text(encoding="utf-8", errors="ignore"))
lines = text.splitlines()

targets = ["d250a86d48a2bf7ff871037254ba392e", "a2b4a5525eee2dfe85c93c31d07d3802",
           "d9321d57f632207ba618bf12476bacf7", "6e773762a849ef9fa0da9f71a753de36"]
print("\n== trace -> surrounding context ==")
for i, line in enumerate(lines):
    for t in targets:
        if t in line:
            for j in range(max(0, i - 6), min(len(lines), i + 2)):
                print(lines[j][:240])
            print("---")
            targets.remove(t)
            break
