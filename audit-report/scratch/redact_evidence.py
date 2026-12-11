"""Redact runtime bearer tokens from committed evidence before pushing."""
import re
from pathlib import Path

ROOT = Path(r"C:\Users\rishu\Desktop\MonkeyCode")
jsonl = ROOT / "audit-report" / "evidence" / "taskflow-requests.jsonl"
text = jsonl.read_text(encoding="utf-8")

tokens = set(re.findall(r"Bearer\s+([A-Za-z0-9_\-]{20,})", text))
print("tokens found:", len(tokens))


def mask(tok: str) -> str:
    return f"{tok[:6]}...{tok[-4:]}"


for tok in tokens:
    text = text.replace(tok, mask(tok))

jsonl.write_text(text, encoding="utf-8")

# Redact the same values anywhere else in the evidence directory.
for path in (ROOT / "audit-report" / "evidence").glob("*"):
    if path.is_file() and path.suffix in {".json", ".log", ".jsonl"} and path != jsonl:
        body = path.read_text(encoding="utf-8", errors="replace")
        new = body
        for tok in tokens:
            new = new.replace(tok, mask(tok))
        if new != body:
            path.write_text(new, encoding="utf-8")
            print("redacted", path.name)

left = re.findall(r"Bearer\s+([A-Za-z0-9_\-]{20,})", jsonl.read_text(encoding="utf-8"))
print("remaining unmasked bearers:", [t[:4] for t in left])
print("done")
