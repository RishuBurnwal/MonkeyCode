"""Generate a single-page website via MonkeyCode's own /v1/chat/completions proxy.

Self-contained: copies the PoW captcha solver logic. Does NOT import verify_new_key.py.
"""
import hashlib
import http.cookiejar
import json
import os
import re
import subprocess
import time
import urllib.error
import urllib.request

BASE = "http://[::1]:8888"
EMAIL = "admin@monkeycode.local"
PASSWORD = "MonkeyCode123!"
MODEL_ID = "620376e5-9098-413b-b720-cbff435bc39a"
MODEL = "deepseek-v4.1-flash:free"
MASK = 0xFFFFFFFF

ROOT = r"C:\Users\rishu\Desktop\MonkeyCode"
ART = os.path.join(ROOT, "audit-report", "artifacts", "mc-site")
EVID = os.path.join(ROOT, "audit-report", "evidence")
OUT_HTML = os.path.join(ART, "index.html")
OUT_JSON = os.path.join(EVID, "mc-site-gen.json")
OUT_LOG = os.path.join(EVID, "mc-site-gen.log")

log_lines = []


def log(msg):
    print(msg)
    log_lines.append(str(msg))


jar = http.cookiejar.CookieJar()
opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar))


def call(method, path, payload=None, base=BASE, timeout=120):
    data = json.dumps(payload).encode() if payload is not None else None
    headers = {"Content-Type": "application/json", "Connection": "close"} if data else {"Connection": "close"}
    last = None
    for _ in range(3):
        req = urllib.request.Request(base + path, data=data, headers=headers, method=method)
        try:
            with opener.open(req, timeout=timeout) as r:
                return r.status, json.loads(r.read() or b"{}")
        except urllib.error.HTTPError as e:
            return e.code, e.read().decode("utf-8", "replace")
        except (ConnectionResetError, ConnectionAbortedError) as e:
            last = e
            time.sleep(1)
    raise last


def prng(seed, length):
    state = 2166136261
    for byte in seed.encode():
        state ^= byte
        state = (state * 16777619) & MASK
    out = []
    while len("".join(out)) < length:
        state ^= (state << 13) & MASK
        state ^= state >> 17
        state ^= (state << 5) & MASK
        state &= MASK
        out.append(f"{state:08x}")
    return "".join(out)[:length]


def solve_captcha():
    _, data = call("POST", "/api/v1/public/captcha/challenge", {})
    token = data["token"]
    count, size, diff = data["challenge"]["c"], data["challenge"]["s"], data["challenge"]["d"]
    solutions = []
    for i in range(count):
        target = prng(f"{token}{i + 1}d", diff)
        salt = prng(f"{token}{i + 1}", size)
        n = 0
        while True:
            if hashlib.sha256(f"{salt}{n}".encode()).hexdigest().startswith(target):
                solutions.append(n)
                break
            n += 1
    _, redeem = call("POST", "/api/v1/public/captcha/redeem", {"token": token, "solutions": solutions})
    assert redeem.get("success"), redeem
    return redeem["token"]


def fetch_runtime_key():
    env = dict(os.environ, PGPASSWORD="monkeycode")
    sql = ("SELECT api_key FROM model_api_keys WHERE model_id='%s' "
           "ORDER BY created_at DESC LIMIT 1;" % MODEL_ID)
    p = subprocess.run(
        ["psql", "-w", "-t", "-A", "-c", sql, "postgresql://monkeycode:monkeycode@localhost:5433/monkeycode"],
        capture_output=True, text=True, env=env,
    )
    return p.stdout.strip()


PROMPT = """You are a senior front-end engineer. Write a COMPLETE, self-contained single-page website as ONE HTML file.

Hard requirements:
- Document title (in <title> and as a hero <h1>): "MonkeyCode Live Demo"
- Hero section: a headline plus a short subtext paragraph.
- Exactly 3 feature cards, each with a real title and 1-2 sentences of genuine copy.
- A "How it works" section with exactly 3 numbered steps and real descriptions.
- A footer that includes the year 2026 and a copyright line.
- A button labeled "Generate idea" that, when clicked, picks a random entry from a JavaScript array of at least 6 project ideas and renders it visibly on the page.
- A dark/light theme toggle that switches the visual theme and PERSISTS the choice in localStorage; the page must respect the saved preference on load.
- All CSS and JavaScript must be INLINE in this single file (a <style> block and a <script> block). No external stylesheets, fonts, or JS libraries.
- Responsive layout (works on mobile and desktop) and accessible (semantic HTML, labels/aria where appropriate, keyboard usable).
- Visually polished: use CSS variables for theming, good spacing, and readable contrast.

Output rules:
- Return ONLY the raw HTML document, starting with <!DOCTYPE html> and ending with </html>.
- Do NOT wrap it in markdown code fences. Do NOT add any commentary, explanation, or text before or after the HTML.
"""

STRICT_PROMPT = """Output ONLY a raw, complete HTML5 document. Start immediately with "<!DOCTYPE html>" and end with "</html>". No markdown, no code fences, no backticks, no explanation.

The page must:
1. Have the title "MonkeyCode Live Demo" (<title> and a hero <h1>).
2. Include a hero headline + subtext, exactly 3 feature cards with real copy, a "How it works" section with exactly 3 steps, and a footer containing the year 2026.
3. Contain a button with the text "Generate idea" that renders a random project idea from a JS array (>=6 ideas) into the page.
4. Contain a light/dark theme toggle persisted in localStorage and applied on load.
5. Put all CSS in one inline <style> block and all JS in one inline <script> block. Be responsive and accessible.
Return the HTML and nothing else.
"""


def strip_fences(text):
    t = text.strip()
    t = re.sub(r"^\s*```[a-zA-Z0-9_-]*\s*\n?", "", t)
    t = re.sub(r"\n?```\s*$", "", t)
    return t.strip()


def is_valid(html):
    low = html.lower()
    checks = {
        "has_html": "<html" in low,
        "has_title": "monkeycode live demo" in low,
        "has_button": "generate idea" in low,
        "size_gt_3kb": len(html.encode("utf-8")) > 3072,
    }
    return all(checks.values()), checks


def do_proxy(prompt, max_tokens=8000, timeout=300):
    payload = {
        "model": MODEL,
        "messages": [{"role": "user", "content": prompt}],
        "max_tokens": max_tokens,
        "temperature": 0.7,
        "stream": False,
    }
    data = json.dumps(payload).encode()
    headers = {"Authorization": "Bearer " + RUNTIME_KEY, "Content-Type": "application/json", "Connection": "close"}
    last = None
    for _ in range(3):
        req = urllib.request.Request(BASE + "/v1/chat/completions", data=data, headers=headers, method="POST")
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                raw = r.read()
                return r.status, json.loads(raw or b"{}"), raw.decode("utf-8", "replace")
        except urllib.error.HTTPError as e:
            body = e.read().decode("utf-8", "replace")
            return e.code, None, body
        except (ConnectionResetError, ConnectionAbortedError) as e:
            last = e
            time.sleep(2)
    raise last


RUNTIME_KEY = ""


def main():
    global RUNTIME_KEY
    os.makedirs(ART, exist_ok=True)
    os.makedirs(EVID, exist_ok=True)

    result = {
        "generated_by": "MonkeyCode /v1/chat/completions",
        "model_configured": MODEL,
        "model_id": MODEL_ID,
        "pass": False,
    }

    # ---- 1) login + health check ----
    log("== Step 1: login + model health check ==")
    tok = solve_captcha()
    status, login = call("POST", "/api/v1/users/password-login",
                         {"email": EMAIL, "password": PASSWORD, "captcha_token": tok})
    log("login HTTP %s code=%s" % (status, login.get("code") if isinstance(login, dict) else login))
    result["login"] = {"http": status, "code": login.get("code") if isinstance(login, dict) else str(login)}

    hstatus, hcheck = call("GET", "/api/v1/users/models/%s/health-check" % MODEL_ID)
    log("health-check HTTP %s body=%s" % (hstatus, json.dumps(hcheck)[:600]))
    result["health_check"] = {"http": hstatus, "body": hcheck}

    # ---- 2) runtime key ----
    RUNTIME_KEY = fetch_runtime_key()
    if not RUNTIME_KEY:
        result["error"] = "no runtime key found in model_api_keys"
        log("ERROR: no runtime key found")
        return finalize(result)
    masked = RUNTIME_KEY[:6] + "..." + RUNTIME_KEY[-4:]
    log("runtime key: %s (len=%d)" % (masked, len(RUNTIME_KEY)))
    result["runtime_key_masked"] = masked

    # ---- 3) generation attempt 1 ----
    log("== Step 2/3: proxy generation (attempt 1) ==")
    status, obj, rawbody = do_proxy(PROMPT)
    log("proxy attempt 1 HTTP %s" % status)
    attempt1 = {"http": status}
    result["attempt_1"] = attempt1

    content = ""
    if obj and obj.get("choices"):
        content = obj["choices"][0]["message"]["content"]
        result["model_returned"] = obj.get("model")
        if obj.get("usage"):
            result["usage"] = obj["usage"]
        log("model_returned=%s content_len=%d" % (obj.get("model"), len(content)))
    else:
        attempt1["raw_body"] = rawbody[:2000]
        log("attempt 1 non-usable body: %s" % rawbody[:800])

    html = strip_fences(content)
    ok, checks = is_valid(html)
    attempt1["content_length"] = len(content)
    attempt1["checks"] = checks
    attempt1["valid"] = ok
    attempt1["response_excerpt_4kb"] = content[:4096]

    # ---- retry once if invalid ----
    if not ok:
        log("attempt 1 invalid; retrying once with stricter prompt")
        log("attempt 1 head: %s" % content[:300].replace("\n", " "))
        status2, obj2, raw2 = do_proxy(STRICT_PROMPT)
        log("proxy attempt 2 HTTP %s" % status2)
        attempt2 = {"http": status2, "prompt": STRICT_PROMPT}
        result["attempt_2"] = attempt2
        content2 = ""
        if obj2 and obj2.get("choices"):
            content2 = obj2["choices"][0]["message"]["content"]
            result["model_returned"] = obj2.get("model")
            if obj2.get("usage"):
                result["usage"] = obj2["usage"]
            log("attempt2 model_returned=%s content_len=%d" % (obj2.get("model"), len(content2)))
        else:
            attempt2["raw_body"] = raw2[:2000]
        html2 = strip_fences(content2)
        ok2, checks2 = is_valid(html2)
        attempt2["content_length"] = len(content2)
        attempt2["checks"] = checks2
        attempt2["valid"] = ok2
        attempt2["response_excerpt_4kb"] = content2[:4096]
        if ok2:
            html = html2
            ok = True
        else:
            html = html2

    # ---- save ----
    with open(OUT_HTML, "w", encoding="utf-8") as f:
        f.write(html if html else "")
    size = os.path.getsize(OUT_HTML)
    log("wrote %s size=%d bytes" % (OUT_HTML, size))
    result["file_size_bytes"] = size
    result["file"] = r"audit-report\artifacts\mc-site\index.html"

    # record chosen prompt and full response used
    if result.get("attempt_2"):
        result["prompt_used"] = STRICT_PROMPT
        result["response_used_excerpt_4kb"] = result["attempt_2"]["response_excerpt_4kb"]
        result["response_used_length"] = result["attempt_2"]["content_length"]
    else:
        result["prompt_used"] = PROMPT
        result["response_used_excerpt_4kb"] = attempt1["response_excerpt_4kb"]
        result["response_used_length"] = attempt1["content_length"]

    ok, checks = is_valid(html)
    result["checks"] = checks
    result["pass"] = bool(ok)
    return finalize(result)


def finalize(result):
    with open(OUT_JSON, "w", encoding="utf-8") as f:
        json.dump(result, f, indent=2)
    with open(OUT_LOG, "w", encoding="utf-8") as f:
        f.write("\n".join(log_lines))
    print("\n== RESULT ==")
    print(json.dumps({k: result.get(k) for k in
                      ["pass", "model_returned", "file_size_bytes", "runtime_key_masked", "checks"]}, indent=2))


if __name__ == "__main__":
    main()
