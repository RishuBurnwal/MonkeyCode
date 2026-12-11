import sys, urllib.request

def head(name, url):
    try:
        r = urllib.request.urlopen(url, timeout=5)
        print(f"{name}: HTTP {r.status}")
    except Exception as e:
        print(f"{name}: ERR {e!r}")

head("backend", "http://localhost:8888/api/v1/public/captcha/challenge")
head("web", "http://localhost:11180/")

try:
    import psycopg2
    print("psycopg2: ok", psycopg2.__version__)
except Exception as e:
    print("psycopg2: MISSING", repr(e))

try:
    import requests
    print("requests: ok", requests.__version__)
except Exception as e:
    print("requests: MISSING", repr(e))
