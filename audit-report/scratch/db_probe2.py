import subprocess

PSQL = r"C:\Program Files\PostgreSQL\16\bin\psql.exe"
DSN = "postgres://monkeycode:monkeycode@localhost:5433/monkeycode?sslmode=disable"

def run(sql):
    p = subprocess.run([PSQL, "-c", sql, DSN], capture_output=True, text=True)
    print("$", sql)
    print(p.stdout + ("\n" + p.stderr if p.stderr.strip() else ""))
    return p.stdout

run("select current_database(), current_user;")
run("select tablename from pg_tables where schemaname='public' order by tablename;")
run("select count(*) from users;")