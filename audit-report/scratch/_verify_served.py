import json, os, urllib.request

URL = "http://127.0.0.1:8099/"
out = {}
try:
    with urllib.request.urlopen(URL, timeout=15) as r:
        body = r.read().decode("utf-8", "replace")
        out["served_http"] = r.status
except Exception as e:
    body = ""
    out["served_http"] = None
    out["served_error"] = repr(e)

low = body.lower()
out["served_url"] = URL
out["served_length"] = len(body)
out["served_checks"] = {
    "has_html": "<html" in low,
    "has_title": "monkeycode live demo" in low,
    "has_generate_button": "generate idea" in low,
    "has_inline_style": "<style" in low,
    "has_inline_script": "<script" in low,
    "has_localstorage": "localstorage" in low,
    "size_gt_3kb": len(body.encode("utf-8")) > 3072,
}
out["served_ok"] = all(out["served_checks"].values())

with open(os.path.join(r"C:\Users\rishu\Desktop\MonkeyCode\audit-report\scratch", "_served_verify.html"),
          "w", encoding="utf-8") as f:
    f.write(body)

print(json.dumps(out, indent=2))
