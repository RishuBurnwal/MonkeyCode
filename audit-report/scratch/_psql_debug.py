import subprocess, os
sql = "SELECT api_key FROM model_api_keys WHERE model_id='620376e5-9098-413b-b720-cbff435bc39a' ORDER BY created_at DESC LIMIT 1;"
p = subprocess.run(["psql", "-w", "-t", "-A", "-c", sql, "postgresql://monkeycode:monkeycode@localhost:5433/monkeycode"],
                   capture_output=True, text=True, env=dict(os.environ, PGPASSWORD="monkeycode"))
print("rc", p.returncode)
print("OUT", repr(p.stdout))
print("ERR", repr(p.stderr))
