import sys
print(sys.version)
try:
    import websockets
    print("websockets", websockets.__version__)
except Exception as e:
    print("websockets import failed:", repr(e))
