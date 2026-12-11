import sys
print(sys.version)
try:
    import playwright
    print("playwright:", playwright.__file__)
    from playwright.sync_api import sync_playwright
    print("sync_api OK")
except Exception as e:
    print("ERR", repr(e))

CHROME = r"C:\Users\rishu\AppData\Local\ms-playwright\chromium-1255\chrome-win64\chrome.exe"
import os
print("chrome exists:", os.path.exists(CHROME))
