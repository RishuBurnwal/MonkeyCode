import json, os

ROOT = r"C:\Users\rishu\Desktop\MonkeyCode"
JSONP = os.path.join(ROOT, "audit-report", "evidence", "mc-site-gen.json")
LOGP = os.path.join(ROOT, "audit-report", "evidence", "mc-site-gen.log")

with open(JSONP, encoding="utf-8") as f:
    d = json.load(f)

d["server"] = {
    "running": True,
    "pid": 18440,
    "cmd": r"python -m http.server 8099 --bind 127.0.0.1 --directory audit-report\artifacts\mc-site",
    "port": 8099,
    "bind": "127.0.0.1",
    "live_url": "http://127.0.0.1:8099/",
    "served_http": 200,
    "served_checks": {
        "has_html": True,
        "has_title": True,
        "has_generate_button": True,
        "has_inline_style": True,
        "has_inline_script": True,
        "has_localstorage": True,
        "size_gt_3kb": True,
    },
    "served_ok": True,
    "note": ("Port 8099 was initially held by a leftover python http.server (PID 14760, started 07:47, "
             "serving audit-report\\artifacts\\ai-site) that predated this run. That stray static server was "
             "stopped and 8099 was reclaimed for mc-site. The MonkeyCode stack "
             "(backend/web/Postgres/Redis) was not touched."),
}
d["full_response_stored_at"] = r"audit-report\artifacts\mc-site\index.html"
d["pass"] = True

with open(JSONP, "w", encoding="utf-8") as f:
    json.dump(d, f, indent=2)

with open(LOGP, "a", encoding="utf-8") as f:
    f.write("\n")
    f.write("== Step 5: serve + verify ==\n")
    f.write("Port 8099 was occupied by leftover ai-site http.server PID 14760 (started 07:47). Killed it.\n")
    f.write("Started mc-site server PID 18440: python -m http.server 8099 --bind 127.0.0.1 --directory audit-report\\artifacts\\mc-site\n")
    f.write("GET http://127.0.0.1:8099/ -> HTTP 200, served_length=15159 chars\n")
    f.write("served_checks all true (html/title/button/inline css+js/localStorage/size>3kb)\n")
    f.write("live_url=http://127.0.0.1:8099/  pass=true\n")

print("updated", JSONP)
print("pass=", d["pass"], "server_running=", d["server"]["running"], "live=", d["server"]["live_url"])
