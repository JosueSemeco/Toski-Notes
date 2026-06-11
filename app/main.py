import webview
from api import TosquiAPI

api = TosquiAPI()

window = webview.create_window(
    "Toski Notes",
    "http://localhost:5173",
    js_api=api,
)
## hola esto es un comentario de prueba
webview.start(gui="qt")
