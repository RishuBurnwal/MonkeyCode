@echo off
cd /d C:\Users\rishu\Desktop\MonkeyCode
python -m http.server 8099 --bind 127.0.0.1 --directory audit-report\artifacts\ai-site > audit-report\artifacts\ai-site\server.log 2>&1
