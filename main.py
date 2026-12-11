#!/usr/bin/env python3
"""MonkeyCode unified launcher.

Starts the whole project with one command:

    python main.py                free old ports, start native Postgres/Redis + backend + frontend, open the browser
    python main.py --full         also run the production builds of backend and frontend
    python main.py --quick        skip install/build, just start what is already there
    python main.py --frontend-only  only the web dev server (no backend)
    python main.py --docker       use Docker containers for Postgres/Redis (native services are the default)
    python main.py --offline      run the frontend in offline mode
    python main.py --no-clean     do not stop old processes or free project ports first
    python main.py --no-open      do not open the browser automatically
    python main.py --no-verify    skip the post-start demo checks
    python main.py --desktop      also launch the Electron desktop shell
    python main.py --stop         stop everything this script started
    python main.py --status       show what is running

The script is dependency free (Python 3.9+ standard library only) and works on
Windows, macOS and Linux. Logs and the process registry live in .install-logs/.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import socket
import subprocess
import sys
import time
import urllib.error
import urllib.request
import webbrowser
from pathlib import Path

ROOT = Path(__file__).resolve().parent
LOGS = ROOT / ".install-logs"
STATE_FILE = LOGS / "run-state.json"
FRONTEND_DIR = ROOT / "frontend"
BACKEND_DIR = ROOT / "backend"
DESKTOP_DIR = ROOT / "desktop"
MOBILE_DIR = ROOT / "mobile"
COMPOSE_FILE = BACKEND_DIR / "docker-compose.yml"
COMPOSE_OVERRIDE = LOGS / "docker-compose.dev.yml"

FRONTEND_PORT = 11180
BACKEND_PORT = 8888
REDIS_PORT = 6381          # Docker Redis host port
POSTGRES_PORT = 5434       # Docker Postgres host port
NATIVE_REDIS_PORT = 6379
NATIVE_POSTGRES_PORT = 5433
PROJECT_PORTS = (FRONTEND_PORT, BACKEND_PORT, NATIVE_REDIS_PORT, REDIS_PORT, POSTGRES_PORT)
KILLABLE_PROCESSES = {"node.exe", "server.exe", "go.exe", "main.exe", "redis-server.exe"}
FRONTEND_URL = f"http://localhost:{FRONTEND_PORT}"
BACKEND_PROBE = f"http://localhost:{BACKEND_PORT}/api/v1/server/config"

IS_WINDOWS = os.name == "nt"


# --------------------------------------------------------------------------- #
# helpers
# --------------------------------------------------------------------------- #
def log(message: str) -> None:
    print(f"[monkeycode] {message}", flush=True)


def step(message: str) -> None:
    print(f"\n=== {message} ===", flush=True)


def which(command: str) -> str | None:
    return shutil.which(command)


def run(command: str, cwd: Path | None = None) -> int:
    """Run a command in the foreground, streaming its output."""
    log(f"$ {command}  ({cwd or ROOT})")
    result = subprocess.run(command, cwd=str(cwd or ROOT), shell=True)
    return result.returncode


def port_open(port: int, host: str = "127.0.0.1", timeout: float = 0.4) -> bool:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.settimeout(timeout)
        return sock.connect_ex((host, port)) == 0


def wait_port(port: int, timeout: int, label: str) -> bool:
    deadline = time.time() + timeout
    while time.time() < deadline:
        if port_open(port):
            log(f"{label} is listening on port {port}")
            return True
        time.sleep(1)
    return False


def http_ok(url: str, timeout: float = 2.0) -> bool:
    try:
        with urllib.request.urlopen(url, timeout=timeout) as response:
            return response.status < 500
    except urllib.error.HTTPError as error:
        # A 4xx still proves the server is answering.
        return error.code < 500
    except Exception:
        return False


def wait_http(url: str, timeout: int, label: str) -> bool:
    deadline = time.time() + timeout
    while time.time() < deadline:
        if http_ok(url):
            log(f"{label} answers on {url}")
            return True
        time.sleep(1)
    return False


def load_state() -> dict:
    if not STATE_FILE.exists():
        return {}
    try:
        return json.loads(STATE_FILE.read_text(encoding="utf-8"))
    except (json.JSONDecodeError, OSError):
        return {}


def save_state(state: dict) -> None:
    LOGS.mkdir(exist_ok=True)
    STATE_FILE.write_text(json.dumps(state, indent=2), encoding="utf-8")


def spawn(name: str, command: str, cwd: Path, env: dict | None = None) -> int:
    """Start a long running process detached from this console, logging to a file."""
    LOGS.mkdir(exist_ok=True)
    log_path = LOGS / f"{name}.log"
    handle = open(log_path, "a", encoding="utf-8", buffering=1)
    handle.write(f"\n--- {time.strftime('%Y-%m-%d %H:%M:%S')} : {command} ---\n")

    options: dict = {
        "cwd": str(cwd),
        "stdout": handle,
        "stderr": subprocess.STDOUT,
        "stdin": subprocess.DEVNULL,
        "shell": True,
        "env": {**os.environ, **(env or {})},
    }
    if IS_WINDOWS:
        options["creationflags"] = subprocess.CREATE_NEW_PROCESS_GROUP
    else:
        options["start_new_session"] = True

    process = subprocess.Popen(command, **options)
    state = load_state()
    state[name] = {"pid": process.pid, "command": command, "log": str(log_path)}
    save_state(state)
    log(f"{name} started (pid {process.pid}, log {log_path})")
    return process.pid


def pid_alive(pid: int) -> bool:
    """Best-effort check that a recorded process is still running."""
    if IS_WINDOWS:
        result = subprocess.run(
            ["tasklist", "/FI", f"PID eq {pid}", "/NH"],
            capture_output=True,
            text=True,
        )
        # tasklist rows look like: name.exe  1234  Console  1  12,345 K
        for line in result.stdout.splitlines():
            fields = line.split()
            if len(fields) > 1 and fields[1] == str(pid):
                return True
        return False
    try:
        os.kill(pid, 0)
        return True
    except OSError:
        return False


def stop_pid(pid: int) -> None:
    if IS_WINDOWS:
        subprocess.run(f"taskkill /PID {pid} /T /F", shell=True, capture_output=True)
        return
    try:
        os.killpg(os.getpgid(pid), 15)
    except OSError:
        try:
            os.kill(pid, 15)
        except OSError:
            pass


SERVICE_PORTS = {"redis": NATIVE_REDIS_PORT, "backend": BACKEND_PORT, "frontend": FRONTEND_PORT}


def service_port(name: str) -> int | None:
    return SERVICE_PORTS.get(name)


def reconcile_listener(name: str, port: int) -> None:
    """Record the real listener pid when the spawned command forked a child."""
    pids = sorted(listening_pids(port))
    state = load_state()
    if name not in state or not pids:
        return
    state[name]["listening_pid"] = pids[0]
    if not pid_alive(int(state[name].get("pid") or -1)):
        state[name]["pid"] = pids[0]
    save_state(state)


def stop_all() -> None:
    state = load_state()
    if not state:
        log("nothing recorded as running")
    for name, info in state.items():
        pid = info.get("pid")
        if isinstance(pid, int):
            stop_pid(pid)
            log(f"stopped {name} (pid {pid})")
    # A spawned wrapper may have forked or died; make the ports really free.
    for name, port in SERVICE_PORTS.items():
        if port_open(port):
            free_port(port)
            if not port_open(port):
                log(f"freed {name} port {port}")
    save_state({})


def listening_pids(port: int) -> set[int]:
    """Return the PIDs listening on a TCP port (best effort, cross platform)."""
    pids: set[int] = set()
    try:
        if IS_WINDOWS:
            output = subprocess.run(
                ["netstat", "-ano"], capture_output=True, text=True, encoding="utf-8", errors="ignore"
            ).stdout
            for line in output.splitlines():
                parts = line.split()
                if len(parts) >= 5 and parts[0].upper() == "TCP" and parts[3].upper() == "LISTENING":
                    if re.search(rf":{port}$", parts[1]):
                        try:
                            pids.add(int(parts[4]))
                        except ValueError:
                            pass
        else:
            output = subprocess.run(
                ["lsof", "-ti", f"tcp:{port}", "-sTCP:LISTEN"], capture_output=True, text=True
            ).stdout
            pids = {int(x) for x in output.split() if x.isdigit()}
    except Exception:
        pass
    return pids


def pid_name(pid: int) -> str:
    try:
        if IS_WINDOWS:
            output = subprocess.run(
                ["tasklist", "/FI", f"PID eq {pid}", "/FO", "CSV", "/NH"],
                capture_output=True, text=True, encoding="utf-8", errors="ignore",
            ).stdout
            first = output.strip().splitlines()[0] if output.strip() else ""
            return first.split(",")[0].strip('"').lower()
        output = subprocess.run(["ps", "-p", str(pid), "-o", "comm="], capture_output=True, text=True).stdout
        return output.strip().lower()
    except Exception:
        return ""


def free_port(port: int) -> bool:
    for pid in listening_pids(port):
        name = pid_name(pid)
        if name in KILLABLE_PROCESSES:
            log(f"closing port {port} (pid {pid}, {name})")
            stop_pid(pid)
        else:
            log(f"port {port} is held by {name or pid} - leaving it untouched")
    return not port_open(port)


def clean_environment() -> None:
    """Stop previously started app processes and free the project's host ports."""
    step("Cleaning project ports")
    stop_all()
    # Docker containers from older launcher versions may still hold 5434/6381.
    # Only touch them when they actually exist; Docker stays fully optional.
    if which("docker"):
        existing = subprocess.run(
            ["docker", "ps", "-a", "--filter", "name=mc-db", "--filter", "name=mc-cache", "--format", "{{.Names}}"],
            capture_output=True, text=True,
        ).stdout.split()
        if existing:
            subprocess.run(["docker", "stop", *existing], capture_output=True, text=True)
    for port in (FRONTEND_PORT, BACKEND_PORT, NATIVE_REDIS_PORT, REDIS_PORT, POSTGRES_PORT):
        free_port(port)
    time.sleep(1)
    busy = [port for port in PROJECT_PORTS if port_open(port)]
    if busy:
        log(f"ports still busy: {', '.join(map(str, busy))} (continuing)")
    else:
        log("project ports are free")


# --------------------------------------------------------------------------- #
# install / build
# --------------------------------------------------------------------------- #
def ensure_pnpm() -> bool:
    if which("pnpm"):
        return True
    if which("corepack"):
        log("pnpm not found, enabling it through corepack")
        return run("corepack enable && corepack prepare pnpm@latest --activate") == 0
    log("pnpm is required (https://pnpm.io) - install Node.js 20+ and retry")
    return False


def install_dependencies() -> bool:
    step("Installing dependencies")
    if not which("node"):
        log("Node.js is required - install it from https://nodejs.org and retry")
        return False
    if not which("go"):
        log("Go is required - install it from https://go.dev and retry")
        return False
    if not ensure_pnpm():
        return False

    commands = [
        ("frontend", "pnpm install --frozen-lockfile", FRONTEND_DIR),
        ("desktop", "pnpm install", DESKTOP_DIR),
        ("mobile", "npm install --no-audit --no-fund", MOBILE_DIR),
        ("backend", "go mod download", BACKEND_DIR),
    ]
    for name, command, cwd in commands:
        if not cwd.exists():
            log(f"skipping {name}: {cwd} does not exist")
            continue
        if run(command, cwd) != 0:
            log(f"dependency installation failed for {name}")
            return False
    return True


def build_project() -> bool:
    step("Building project")
    ok = True
    if run("go build ./...", BACKEND_DIR) != 0:
        log("backend build failed")
        ok = False
    if run("pnpm build:online", FRONTEND_DIR) != 0:
        log("frontend build failed")
        ok = False
    return ok


# --------------------------------------------------------------------------- #
# infrastructure + services
# --------------------------------------------------------------------------- #
COMPOSE_ENV_DEFAULTS = {
    "POSTGRES_IMAGE": "postgres:16-alpine",
    "POSTGRES_DB": "monkeycode",
    "POSTGRES_USER": "monkeycode",
    "POSTGRES_PASSWORD": "monkeycode",
    "REDIS_IMAGE": "redis:7-alpine",
    "REDIS_PASSWORD": "monkeycode",
    "CLICKHOUSE_IMAGE": "clickhouse/clickhouse-server:24.8-alpine",
    "CLICKHOUSE_DB": "monkeycode",
    "CLICKHOUSE_USER": "monkeycode",
    "CLICKHOUSE_PASSWORD": "monkeycode",
    "RUSTFS_IMAGE": "rustfs/rustfs:latest",
    "RUSTFS_ACCESS_KEY": "monkeycode",
    "RUSTFS_SECRET_KEY": "monkeycode123",
    "SUBNET_PREFIX": "10.100.50",
    "NGINX_PORT": "80",
    "REMOTE_IP": "127.0.0.1",
    "INSTALL_DIR": str(LOGS / "docker-data"),
}

# Host ports the backend config expects (see backend/config/server/config.yaml.example).
COMPOSE_OVERRIDE_CONTENT = """\
# Generated by main.py for local development: exposes the infra containers on
# the host so a backend running outside Docker can reach them.
services:
  db:
    ports:
      - "5432:5432"
  redis:
    ports:
      - "6379:6379"
  clickhouse:
    ports:
      - "8123:8123"
  rustfs:
    ports:
      - "9000:9000"
      - "9001:9001"
"""


def compose_env() -> dict:
    env = dict(COMPOSE_ENV_DEFAULTS)
    env.update({key: value for key, value in os.environ.items() if key.isupper()})
    return env


DOCKER_DB = ("mc-db", "postgres:16-alpine", POSTGRES_PORT, 5432)
DOCKER_REDIS = ("mc-cache", "redis:7-alpine", REDIS_PORT, 6379)


def docker_running(name: str) -> bool:
    result = subprocess.run(
        ["docker", "ps", "--filter", f"name={name}", "--format", "{{.Names}}"],
        capture_output=True, text=True,
    )
    return name in result.stdout.split()


def ensure_container(name: str, image: str, host_port: int, container_port: int) -> bool:
    if docker_running(name):
        log(f"container {name} already running")
        return True
    exists = subprocess.run(
        ["docker", "ps", "-a", "--filter", f"name={name}", "--format", "{{.Names}}"],
        capture_output=True, text=True,
    )
    if name in exists.stdout.split():
        if run(f"docker start {name}") != 0:
            return False
    else:
        args = ["docker", "run", "-d", "--name", name, "-p", f"{host_port}:{container_port}"]
        if name == "mc-db":
            args += ["-e", "POSTGRES_DB=monkeycode", "-e", "POSTGRES_USER=monkeycode", "-e", "POSTGRES_PASSWORD=monkeycode"]
        args.append(image)
        if run(" ".join(args)) != 0:
            return False
    return wait_port(host_port, 90, name)


def start_infra(with_storage: bool) -> bool:
    step("Starting infrastructure (docker)")
    if not which("docker"):
        log("docker not found - install Docker Desktop or use --no-docker")
        return False
    if run("docker info > /dev/null 2>&1" if not IS_WINDOWS else "docker info > NUL 2>&1") != 0:
        log("docker daemon is not reachable - starting Docker Desktop")
        run("docker desktop start")
        if run("docker info > /dev/null 2>&1" if not IS_WINDOWS else "docker info > NUL 2>&1") != 0:
            log("docker daemon still unreachable - falling back to native Redis")
            return False
    if not ensure_container(*DOCKER_DB):
        log("postgres container failed to start")
        return False
    if not ensure_container(*DOCKER_REDIS):
        log("redis container failed to start")
        return False
    return True


def prepare_backend_config() -> bool:
    config_dir = BACKEND_DIR / "config" / "server"
    target = config_dir / "config.yaml"
    example = config_dir / "config.yaml.example"
    if target.exists():
        return True
    if not example.exists():
        log("backend config example is missing")
        return False
    target.write_text(example.read_text(encoding="utf-8"), encoding="utf-8")
    log(f"created {target} from config.yaml.example")
    return True


def find_redis_server() -> str | None:
    for name in ("redis-server", "redis-server.exe"):
        path = which(name)
        if path:
            return path
    return None


def ensure_native_redis() -> bool:
    step(f"Starting Redis (native, port {NATIVE_REDIS_PORT})")
    if port_open(NATIVE_REDIS_PORT):
        log(f"redis already listening on {NATIVE_REDIS_PORT}")
        return True
    redis = find_redis_server()
    if not redis:
        log("redis-server not found - install Redis or run with --docker")
        return False
    spawn(
        "redis",
        f'"{redis}" --port {NATIVE_REDIS_PORT} --save "" --appendonly no --dir "{LOGS}"',
        ROOT,
    )
    if wait_port(NATIVE_REDIS_PORT, 30, "redis"):
        reconcile_listener("redis", NATIVE_REDIS_PORT)
        return True
    log("redis did not start - see .install-logs/redis.log")
    return False


def ensure_native_postgres() -> bool:
    step(f"Checking PostgreSQL (native, port {NATIVE_POSTGRES_PORT})")
    if port_open(NATIVE_POSTGRES_PORT):
        log(f"postgres already listening on {NATIVE_POSTGRES_PORT}")
        return ensure_database()
    if IS_WINDOWS:
        for service in ("postgresql-x64-16", "postgresql-x64-17"):
            subprocess.run(["sc", "start", service], capture_output=True, text=True)
    if wait_port(NATIVE_POSTGRES_PORT, 45, "postgres"):
        return ensure_database()
    log(f"postgres is not reachable on {NATIVE_POSTGRES_PORT} - start your local instance or run with --docker")
    return False


def find_psql() -> str | None:
    """Locate psql, including the usual Windows install directories."""
    found = which("psql")
    if found:
        return found
    if IS_WINDOWS:
        roots = [os.environ.get("ProgramFiles", r"C:\Program Files"),
                 os.environ.get("ProgramFiles(x86)", r"C:\Program Files (x86)")]
        for root in filter(None, roots):
            pg = Path(root) / "PostgreSQL"
            if pg.is_dir():
                for version in sorted(pg.iterdir(), reverse=True):
                    candidate = version / "bin" / "psql.exe"
                    if candidate.exists():
                        return str(candidate)
    return None


def psql(args: list[str], password: str | None = None) -> subprocess.CompletedProcess:
    psql_bin = find_psql() or "psql"
    env = dict(os.environ)
    if password is not None:
        env["PGPASSWORD"] = password
    return subprocess.run(
        [psql_bin, "-h", "localhost", "-p", str(NATIVE_POSTGRES_PORT), *args],
        capture_output=True, text=True, env=env, timeout=30,
    )


def ensure_database() -> bool:
    """Make sure the monkeycode role/database exist so the backend can boot."""
    probe = psql(["-U", "monkeycode", "-d", "monkeycode", "-tAc", "select 1"], password="monkeycode")
    if probe.returncode == 0:
        log("database monkeycode is reachable")
        return True
    if not find_psql():
        log("psql not found - create the role/database manually: "
            "CREATE ROLE monkeycode LOGIN PASSWORD 'monkeycode'; CREATE DATABASE monkeycode OWNER monkeycode;")
        return False

    log("database is not reachable yet - trying to create role and database")
    for user, password in (("postgres", None), ("postgres", "postgres")):
        create_role = psql(
            ["-U", user, "-d", "postgres", "-v", "ON_ERROR_STOP=1", "-c",
             "DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='monkeycode') "
             "THEN CREATE ROLE monkeycode LOGIN PASSWORD 'monkeycode'; END IF; END $$;"],
            password=password,
        )
        if create_role.returncode != 0:
            continue
        psql(["-U", user, "-d", "postgres", "-c",
              "SELECT 'CREATE DATABASE monkeycode OWNER monkeycode' "
              "WHERE NOT EXISTS (SELECT 1 FROM pg_database WHERE datname='monkeycode')\\gexec"],
             password=password)
        probe = psql(["-U", "monkeycode", "-d", "monkeycode", "-tAc", "select 1"], password="monkeycode")
        if probe.returncode == 0:
            log("created role monkeycode and database monkeycode")
            return True
    log("could not create the database automatically - create it manually: "
        "CREATE ROLE monkeycode LOGIN PASSWORD 'monkeycode'; CREATE DATABASE monkeycode OWNER monkeycode;")
    return False


def native_backend_env() -> dict:
    """Point the backend at the local Postgres/Redis instead of the Docker defaults."""
    return {
        "MCAI_DATABASE_MASTER": (
            f"postgres://monkeycode:monkeycode@localhost:{NATIVE_POSTGRES_PORT}/monkeycode?sslmode=disable"
        ),
        "MCAI_REDIS_HOST": "localhost",
        "MCAI_REDIS_PORT": str(NATIVE_REDIS_PORT),
        "MCAI_REDIS_PASS": "",
        "MCAI_REDIS_DB": "0",
    }


def start_backend(native: bool = True) -> bool:
    step("Starting backend")
    if port_open(BACKEND_PORT):
        log(f"backend already listening on {BACKEND_PORT}")
        return True
    if not prepare_backend_config():
        return False
    pid = spawn("backend", "go run ./cmd/server", BACKEND_DIR, env=native_backend_env() if native else None)
    if wait_http(BACKEND_PROBE, 180, "backend"):
        return True
    log("backend did not start - see .install-logs/backend.log")
    stop_pid(pid)
    return False


def start_frontend(offline: bool = False) -> bool:
    step("Starting frontend")
    if port_open(FRONTEND_PORT):
        log(f"frontend already listening on {FRONTEND_PORT}")
        return True
    spawn("frontend", "pnpm dev:offline" if offline else "pnpm dev:online", FRONTEND_DIR)
    if wait_http(FRONTEND_URL, 180, "frontend"):
        return True
    log("frontend did not start - see .install-logs/frontend.log")
    return False


def read_init_team() -> tuple[str, str]:
    """Read the seeded admin credentials from the backend config (best effort)."""
    config = BACKEND_DIR / "config" / "server" / "config.yaml"
    if not config.exists():
        return "", ""
    try:
        text = config.read_text(encoding="utf-8")
    except OSError:
        return "", ""
    block = text.split("init_team:", 1)
    if len(block) != 2:
        return "", ""
    section = block[1].split("\n\n", 1)[0]
    email = re.search(r"^\s*email:\s*[\"']?([^\"'\n]+)", section, re.MULTILINE)
    password = re.search(r"^\s*password:\s*[\"']?([^\"'\n]+)", section, re.MULTILINE)
    return (email.group(1).strip() if email else "", password.group(1).strip() if password else "")


def start_desktop() -> None:
    step("Starting desktop shell")
    spawn("desktop", "pnpm electron:dev", DESKTOP_DIR)


def lan_ip() -> str:
    """Best-effort LAN address so the console can be opened from other devices."""
    sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        sock.connect(("8.8.8.8", 80))
        return sock.getsockname()[0]
    except OSError:
        return "127.0.0.1"
    finally:
        sock.close()


def verify_stack() -> bool:
    """Run a small end-to-end demo check against the started stack."""
    step("Demo checks")
    ok = True
    if http_ok(FRONTEND_URL, timeout=5):
        log(f"web    : OK  {FRONTEND_URL}")
    else:
        log(f"web    : FAIL {FRONTEND_URL}")
        ok = False

    try:
        with urllib.request.urlopen(BACKEND_PROBE, timeout=8) as response:
            body = response.read(400).decode("utf-8", errors="ignore").replace("\n", " ").strip()
        log(f"api    : OK  {BACKEND_PROBE} -> {body[:120]}")
    except Exception as error:
        log(f"api    : FAIL {BACKEND_PROBE} ({error})")
        ok = False

    if port_open(NATIVE_REDIS_PORT) or port_open(REDIS_PORT):
        log("redis  : OK")
    else:
        log("redis  : FAIL")
        ok = False
    if port_open(NATIVE_POSTGRES_PORT) or port_open(POSTGRES_PORT):
        log("postgres: OK")
    else:
        log("postgres: FAIL")
        ok = False
    return ok


# --------------------------------------------------------------------------- #
# entry point
# --------------------------------------------------------------------------- #
def main() -> int:
    parser = argparse.ArgumentParser(
        description="Install and start every part of MonkeyCode with one command.",
    )
    parser.add_argument("--full", action="store_true", help="also run the production builds")
    parser.add_argument("--install", action="store_true", help="install dependencies even if they exist")
    parser.add_argument("--quick", action="store_true", help="skip install and build")
    parser.add_argument("--offline", action="store_true", help="start the frontend in offline mode")
    parser.add_argument("--frontend-only", action="store_true", help="only start the web dev server")
    parser.add_argument("--docker", action="store_true", help="use Docker containers for Postgres/Redis instead of native services")
    parser.add_argument("--no-docker", action="store_true", help="deprecated: native services are the default")
    parser.add_argument("--no-clean", action="store_true", help="do not stop old processes or free project ports first")
    parser.add_argument("--no-verify", action="store_true", help="skip the post-start demo checks")
    parser.add_argument("--no-infra", action="store_true", help="do not start Redis/Postgres containers")
    parser.add_argument("--with-storage", action="store_true", help="also start clickhouse and rustfs")
    parser.add_argument("--desktop", action="store_true", help="also start the Electron app")
    parser.add_argument("--no-open", action="store_true", help="do not open a browser")
    parser.add_argument("--stop", action="store_true", help="stop everything this script started")
    parser.add_argument("--status", action="store_true", help="show what is running")
    args = parser.parse_args()

    if args.stop:
        stop_all()
        for port in (FRONTEND_PORT, BACKEND_PORT, NATIVE_REDIS_PORT):
            free_port(port)
        return 0

    if args.status:
        state = load_state()
        if not state:
            log("nothing recorded as running")
        for name, info in state.items():
            pid = info.get("pid")
            alive = pid_alive(pid) if isinstance(pid, int) else False
            port = service_port(name)
            pids = sorted(listening_pids(port)) if port else []
            detail = f", listening pid {pids[0]}" if pids else ""
            log(f"{name}: pid {pid} ({'alive' if alive else 'stopped'}{detail}) - {info.get('command')}")
        log(f"frontend: {'up' if port_open(FRONTEND_PORT) else 'down'} on {FRONTEND_URL}")
        log(f"backend:  {'up' if port_open(BACKEND_PORT) else 'down'} on http://localhost:{BACKEND_PORT}")
        return 0

    started = time.time()
    use_docker = args.docker
    if not args.no_clean:
        clean_environment()

    if not args.frontend_only and not args.quick:
        if args.install or not (FRONTEND_DIR / "node_modules").exists():
            if not install_dependencies():
                return 1
        if args.full and not build_project():
            return 1

    if not args.frontend_only:
        if use_docker:
            if not args.no_infra:
                if not start_infra(args.with_storage):
                    log("infrastructure is not ready")
                    return 1
        else:
            if not ensure_native_postgres():
                return 1
            if not ensure_native_redis():
                return 1
        if not start_backend(native=not use_docker):
            return 1
    if not start_frontend(offline=args.offline):
        return 1
    if args.desktop:
        start_desktop()

    if not args.no_open:
        webbrowser.open(FRONTEND_URL)

    network_url = f"http://{lan_ip()}:{FRONTEND_PORT}"
    step("MonkeyCode is running")
    log(f"LIVE URL : {network_url}")
    log(f"local    : {FRONTEND_URL}")
    if not args.frontend_only:
        log(f"api      : http://localhost:{BACKEND_PORT}")
        log(f"console  : {FRONTEND_URL}/console")
        current_user, current_pass = read_init_team()
        if current_user:
            log(f"login    : {current_user} / {current_pass}")
        if not os.environ.get("TASKFLOW_SERVER"):
            log("taskflow : not configured - tasks need a taskflow runner "
                "(set TASKFLOW_SERVER=http://host:7000)")
    log(f"logs     : {LOGS}")
    log(f"stop     : python main.py --stop")
    log(f"started in {time.time() - started:.0f}s")

    if not args.no_verify and not verify_stack():
        log("demo checks failed")
        return 1
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except KeyboardInterrupt:
        log("interrupted")
        sys.exit(130)
