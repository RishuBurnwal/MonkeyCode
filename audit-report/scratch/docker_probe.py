import subprocess

DOCKER = r"C:\Program Files\Docker\Docker\resources\bin\docker.exe"

def run(*args):
    p = subprocess.run([DOCKER, *args], capture_output=True, text=True)
    print("$ docker", *args)
    print(p.stdout)
    if p.stderr.strip():
        print("STDERR:", p.stderr.strip())

run("ps", "-a", "--format", "{{.Names}}\t{{.Status}}\t{{.Ports}}")
