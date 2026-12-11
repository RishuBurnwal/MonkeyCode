import subprocess

PSQL = r"C:\Program Files\PostgreSQL\16\bin\psql.exe"
DSN = "postgres://monkeycode:monkeycode@localhost:5433/monkeycode?sslmode=disable"

def run(sql):
    p = subprocess.run([PSQL, "-c", sql, DSN], capture_output=True, text=True)
    print("$", sql)
    print(p.stdout + ("\n" + p.stderr if p.stderr.strip() else ""))

run("\\d model_api_keys")
run("select * from model_api_keys;")
run("select id, email, role, name from users;")
run("select id, provider, model, interface_type, user_id from models;")