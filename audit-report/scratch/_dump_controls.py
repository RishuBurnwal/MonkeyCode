import json
p = r"C:\Users\rishu\Desktop\MonkeyCode\audit-report\evidence\soul-wiring.json"
ev = json.load(open(p, encoding="utf-8"))
cc = ev["chat_control"]
for k in ("continue", "auto_approve", "restart", "cancel", "stop"):
    v = cc.get(k)
    if k == "stop":
        print("stop:", json.dumps(v, ensure_ascii=False))
    else:
        print(k + ":", json.dumps(v, ensure_ascii=False))
print("stream frames:")
for s in cc.get("stream") or []:
    print(" ", json.dumps(s, ensure_ascii=False)[:500])
print("control_ws frames:")
for s in cc.get("control_ws") or []:
    print(" ", json.dumps(s, ensure_ascii=False)[:500])
