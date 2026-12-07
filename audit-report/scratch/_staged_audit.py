import subprocess, os
out = subprocess.run(["git", "diff", "--cached", "--name-only", "-z"],
                     capture_output=True).stdout.decode("utf-8", "replace")
files = [f for f in out.split("\0") if f]
print("STAGED_FILES", len(files))
big = []
for f in files:
    if os.path.isfile(f):
        s = os.path.getsize(f)
        if s > 20 * 1024 * 1024:
            big.append((s, f))
big.sort(reverse=True)
print("BIG_OVER_20MB", len(big))
for s, f in big[:20]:
    print(round(s / 1048576, 1), "MB", f)
