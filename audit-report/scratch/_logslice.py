import sys
path = r"C:\Users\rishu\Desktop\MonkeyCode\.install-logs\backend.log"
needles = ["6338ad0b-981d-47af-a4fd-74c1c8503e9f", "task.stream", "task.control", "push task content"]
with open(path, "r", encoding="utf-8", errors="replace") as f:
    for line in f:
        if "2026-12-11T07:25:4" in line or "2026-12-11T07:25:5" in line or "2026-12-11T07:26:0" in line:
            if any(n in line for n in needles):
                print(line.rstrip()[:1600])
