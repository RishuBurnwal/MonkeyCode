import hashlib, json, os, urllib.request, urllib.error

URL = "http://127.0.0.1:8099/"
FILE = r"C:\Users\rishu\Desktop\MonkeyCode\audit-report\artifacts\mc-site\index.html"
OUT = r"C:\Users\rishu\Desktop\MonkeyCode\audit-report\scratch\_site_http.json"

res = {}
try:
    req = urllib.request.Request(URL, headers={"User-Agent": "verify/1.0"})
    with urllib.request.urlopen(req, timeout=15) as r:
        body = r.read()
        res["status"] = r.status
        res["content_type"] = r.headers.get("Content-Type")
        res["server"] = r.headers.get("Server")
        res["content_length_header"] = r.headers.get("Content-Length")
        res["bytes_downloaded"] = len(body)
        res["body_sha256"] = hashlib.sha256(body).hexdigest()
        res["body_head"] = body[:80].decode("utf-8", "replace")
        res["all_headers"] = dict(r.headers)
except Exception as e:
    res["error"] = repr(e)

with open(FILE, "rb") as f:
    disk = f.read()
res["file_path"] = FILE
res["file_size"] = len(disk)
res["file_sha256"] = hashlib.sha256(disk).hexdigest()
res["size_match"] = res.get("bytes_downloaded") == len(disk)
res["hash_match"] = res.get("body_sha256") == res["file_sha256"]
res["gt_3kb"] = (res.get("bytes_downloaded") or 0) > 3072
res["content_type_ok"] = bool(res.get("content_type", "").startswith("text/html"))

with open(OUT, "w", encoding="utf-8") as f:
    json.dump(res, f, indent=2)

for k, v in res.items():
    if k == "all_headers":
        continue
    print(f"{k}: {v}")
print("ALL_HEADERS:")
for k, v in res.get("all_headers", {}).items():
    print(f"  {k}: {v}")
