import subprocess

PSQL = r"C:\Program Files\PostgreSQL\16\bin\psql.exe"
DSN = "postgres://monkeycode:monkeycode@localhost:5433/monkeycode?sslmode=disable"

def run(sql):
    p = subprocess.run([PSQL, "-A", "-t", "-c", sql, DSN], capture_output=True, text=True)
    print("$", sql)
    print(p.stdout + ("\n" + p.stderr if p.stderr.strip() else ""))

run("select id, provider, model, base_url, remark, interface_type from models;")
run("select id, model_id, user_id, left(api_key,8)||'...'||right(api_key,4) as key_masked from model_api_keys;")
run("select id, name, is_system, is_default from agent_souls;")