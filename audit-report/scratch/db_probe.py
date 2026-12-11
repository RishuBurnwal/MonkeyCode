import subprocess

PSQL = r"C:\Program Files\PostgreSQL\16\bin\psql.exe"
DSN = "postgres://monkeycode:monkeycode@localhost:5433/monkeycode?sslmode=disable"

def run(sql):
    p = subprocess.run([PSQL, "-c", sql, DSN], capture_output=True, text=True)
    print("$", sql)
    out = p.stdout + ("\n" + p.stderr if p.stderr.strip() else "")
    print(out)
    return out

run("select version();")
run("\\d model_apikeys")
run("select count(*) from model_apikeys;")
run("select count(*) from models;")
run("select id, provider, model, interface_type, user_id from models order by created_at desc limit 5;")