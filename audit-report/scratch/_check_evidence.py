import json
p = r"C:\Users\rishu\Desktop\MonkeyCode\audit-report\evidence\api-agent-souls.json"
d = json.load(open(p, encoding="utf-8"))
print("passed=", d["passed"])
print("requests=", len(d["requests"]))
print("assertions=", sorted(d["assertions"].keys()))
print("methods=", sorted({r["method"] for r in d["requests"]}))
