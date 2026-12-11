for m in ["psycopg2", "psycopg", "asyncpg", "sqlalchemy", "requests"]:
    try:
        __import__(m)
        print(m, "OK")
    except Exception as e:
        print(m, "NO", type(e).__name__)
