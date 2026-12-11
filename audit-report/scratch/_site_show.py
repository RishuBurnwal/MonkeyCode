import json
d = json.load(open(r"C:\Users\rishu\Desktop\MonkeyCode\audit-report\evidence\site-verify.json", encoding="utf-8"))
print(json.dumps(d["raw_values"], indent=2, ensure_ascii=False))
