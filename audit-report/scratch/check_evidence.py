import json
import re
d = json.load(open(r"C:\Users\rishu\Desktop\MonkeyCode\audit-report\evidence\chat-layer.json", encoding="utf-8"))
print("valid json; passed =", d["passed"])
print("model_id =", d["model_id"])
print("runtime_key_masked =", d["runtime_key_masked"])
print("steps =", {k: v["ok"] for k, v in d["steps"].items()})
print("requests recorded =", len(d["requests"]))
raw = open(r"C:\Users\rishu\Desktop\MonkeyCode\audit-report\evidence\chat-layer.json", encoding="utf-8").read()
print("contains full upstream key:", bool(re.search(r"thk_live_[A-Za-z0-9_]{40,}", raw)))
