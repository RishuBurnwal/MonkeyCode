"""Local taskflow stub on 127.0.0.1:7000.

Captures every request MonkeyCode's taskflow client sends and appends it to
audit-report/evidence/taskflow-requests.jsonl. Returns the taskflow response
envelope {"code":0,"message":"ok","data":...} for every path.

Only used for evidence collection; nothing here is production.
"""
import json
import os
import sys
import time
import uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, parse_qs

ROOT = r"C:\Users\rishu\Desktop\MonkeyCode"
OUT = os.path.join(ROOT, "audit-report", "evidence", "taskflow-requests.jsonl")
LOG = os.path.join(ROOT, "audit-report", "evidence", "taskflow-stub.log")
os.makedirs(os.path.dirname(OUT), exist_ok=True)


def log(line):
    with open(LOG, "a", encoding="utf-8") as f:
        f.write(line + "\n")
    print(line, flush=True)


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def _read_body(self):
        length = int(self.headers.get("Content-Length") or 0)
        raw = self.rfile.read(length) if length else b""
        return raw

    def _record(self, method, path, query, body_raw, body_json):
        rec = {
            "ts": time.strftime("%Y-%m-%dT%H:%M:%S"),
            "ts_unix": time.time(),
            "method": method,
            "path": path,
            "query": query,
            "headers": {
                k: self.headers.get(k)
                for k in (
                    "X-Taskflow-Capability",
                    "X-Taskflow-Target-Id",
                    "X-Taskflow-Request-Id",
                    "X-Taskflow-Request-Scope",
                    "Content-Type",
                )
            },
            "body_raw_len": len(body_raw),
            "body": body_json if body_json is not None else body_raw.decode("utf-8", "replace"),
        }
        with open(OUT, "a", encoding="utf-8") as f:
            f.write(json.dumps(rec, ensure_ascii=False) + "\n")

    def _respond(self, data, code=0, message="ok", status=200):
        payload = json.dumps({"code": code, "message": message, "data": data}).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)

    def _handle(self, method):
        parsed = urlparse(self.path)
        path = parsed.path
        query = {k: v for k, v in parse_qs(parsed.query).items()}
        raw = self._read_body()
        body = None
        if raw:
            try:
                body = json.loads(raw)
            except Exception:
                body = None
        self._record(method, path, query, raw, body)

        # VM create: echo requested id back (taskflow contract). The access
        # token must be unique per VM: MonkeyCode stores it in a UNIQUE column,
        # so a constant token makes the second task creation fail.
        if method == "POST" and path == "/internal/vm":
            vid = (body or {}).get("id") or ""
            self._respond({
                "id": vid,
                "environment_id": "env-" + vid,
                "host_id": (body or {}).get("host_id", ""),
                "hostname": (body or {}).get("hostname", ""),
                "arch": "amd64",
                "os": "linux",
                "name": "stub-vm",
                "status": "online",
                "cores": 2,
                "memory": 8589934592,
                "access_token": "stub-token-" + uuid.uuid4().hex,
                "external_ip": "127.0.0.1",
                "created_at": int(time.time()),
                "version": "stub",
            })
            return

        # is-online endpoints: mark requested ids online.
        if path in ("/internal/vm/is-online", "/internal/host/is-online"):
            ids = (body or {}).get("ids") or []
            self._respond({"online_map": {str(i): True for i in ids}})
            return

        # host list: empty map is a valid response shape.
        if method == "GET" and path == "/internal/host/list":
            self._respond({})
            return

        # vm list: empty slice.
        if method == "GET" and path == "/internal/vm/list":
            self._respond([])
            return

        # vm info: a minimal vm.
        if method == "GET" and path == "/internal/vm/info":
            q = query
            vid = (q.get("id") or [""])[0]
            self._respond({"id": vid, "status": "online", "environment_id": "env-" + vid})
            return

        if method == "GET" and path == "/internal/stats":
            self._respond({
                "online_host_count": 1,
                "online_task_count": 0,
                "online_vm_count": 0,
                "online_terminal_count": 0,
                "using_terminal_user_count": 0,
            })
            return

        # task / control / everything else: empty object success.
        self._respond({})

    def do_GET(self):
        self._handle("GET")

    def do_POST(self):
        self._handle("POST")

    def do_DELETE(self):
        self._handle("DELETE")

    def do_PUT(self):
        self._handle("PUT")

    def log_message(self, fmt, *args):
        pass


if __name__ == "__main__":
    open(OUT, "a").close()
    srv = ThreadingHTTPServer(("127.0.0.1", 7000), Handler)
    log(f"taskflow stub listening on 127.0.0.1:7000, evidence -> {OUT}")
    srv.serve_forever()