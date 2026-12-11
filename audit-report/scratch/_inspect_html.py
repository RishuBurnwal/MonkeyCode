import io
t = io.open(r"audit-report\artifacts\mc-site\index.html", encoding="utf-8").read()
print("LEN", len(t))
print("--- first 700 ---")
print(t[:700])
print("--- key markers ---")
for k in ["<!doctype html>", "<style", "<script", "localstorage", "generate idea",
          "how it works", "monkeycode live demo", "2026", "feature", "localStorage"]:
    print(k, (k in t.lower()))
print("--- tail 250 ---")
print(t[-250:])
