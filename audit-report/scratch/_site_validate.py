import json, os, hashlib
J = r"C:\Users\rishu\Desktop\MonkeyCode\audit-report\evidence\site-verify.json"
d = json.load(open(J, encoding="utf-8"))
print("JSON valid. top keys:", list(d))
print("pass:", d["pass"])
for k, v in d["checks"].items():
    print(f"  {k}: pass={v['pass']}")
print("defects:", [(x['id'], x['severity']) for x in d['defects']])
req = ["status", "content_type", "bytes_downloaded", "console", "ideas", "bg_before", "bg_after",
       "persisted", "overflow", "hash_match", "screenshots", "title", "feature_cards"]
print("required fields present:", all(r in json.dumps(d) for r in req))
print("json bytes:", os.path.getsize(J))
print("log bytes:", os.path.getsize(J.replace(".json", ".log")))

# site file untouched?
F = r"C:\Users\rishu\Desktop\MonkeyCode\audit-report\artifacts\mc-site\index.html"
print("site sha256 now :", hashlib.sha256(open(F,'rb').read()).hexdigest())
print("site mtime      :", os.path.getmtime(F))
print()
print("evidence dir:")
for n in sorted(os.listdir(r"C:\Users\rishu\Desktop\MonkeyCode\audit-report\evidence")):
    p = os.path.join(r"C:\Users\rishu\Desktop\MonkeyCode\audit-report\evidence", n)
    print(f"  {n:28s} {os.path.getsize(p):>9} bytes")
