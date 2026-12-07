import re
from pathlib import Path

p = Path(r"C:\Users\rishu\Desktop\MonkeyCode\.install-logs\backend.log")
text = re.sub(r"\x1b\[[0-9;]*m", "", p.read_text(encoding="utf-8", errors="ignore"))
lines = text.splitlines()
print("total lines:", len(lines))
# lines since the console sweep started (approx last 2000 lines)
tail = lines[-2000:]
warn_err = [l for l in tail if "WARN" in l or "ERROR" in l or "panic" in l.lower()]
print("warn/err lines in tail:", len(warn_err))
seen = set()
for l in warn_err[-40:]:
    key = l[:80]
    if key in seen:
        continue
    seen.add(key)
    print(l[:260])
