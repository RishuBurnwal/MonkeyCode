import sys, os, glob
print("python", sys.version)
try:
    import playwright
    print("playwright pkg", playwright.__file__)
except Exception as e:
    print("playwright import failed", e)
try:
    from playwright.sync_api import sync_playwright
    print("sync_api ok")
except Exception as e:
    print("sync_api failed", e)
base = os.path.expandvars(r"%LOCALAPPDATA%\ms-playwright")
print("ms-playwright base", base, os.path.isdir(base))
print("entries", os.listdir(base) if os.path.isdir(base) else None)
for p in glob.glob(os.path.join(base, "**", "chrome.exe"), recursive=True):
    print("chrome", p)
