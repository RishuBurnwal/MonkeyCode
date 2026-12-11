import inspect
import websockets
print(websockets.__version__)
print(inspect.signature(websockets.connect))
