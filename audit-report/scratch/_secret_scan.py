import subprocess, re
out = subprocess.run(["git", "diff", "--cached", "--name-only", "-z"],
                     capture_output=True).stdout.decode("utf-8", "replace")
files = [f for f in out.split("\0") if f]
pats = {
    "gh_token": re.compile(rb"gh[posru]_[A-Za-z0-9]{20,}"),
    "aws_ak": re.compile(rb"AKIA[0-9A-Z]{16}"),
    "private_key": re.compile(rb"-----BEGIN [A-Z ]*PRIVATE KEY-----"),
    "slack": re.compile(rb"xox[baprs]-[A-Za-z0-9-]{10,}"),
    "openai": re.compile(rb"sk-[A-Za-z0-9]{32,}"),
    "password_kw": re.compile(rb"MonkeyCode123!"),
}
hits = {k: [] for k in pats}
for f in files:
    try:
        with open(f, "rb") as fh:
            data = fh.read()
    except OSError:
        continue
    if b"\x00" in data[:4096]:
        continue
    for k, p in pats.items():
        if p.search(data):
            hits[k].append(f)
for k, v in hits.items():
    print(k, len(v))
    for f in v[:5]:
        print("   ", f)
