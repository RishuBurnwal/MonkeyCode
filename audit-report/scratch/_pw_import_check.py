import sys
try:
    import playwright
    print("playwright", playwright.__file__)
    from playwright.sync_api import sync_playwright
    print("sync_api ok")
except Exception as e:
    print("FAIL", repr(e))
print("python", sys.version)
