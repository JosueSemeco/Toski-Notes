import webview
from api import TosquiAPI

api = TosquiAPI()

window = webview.create_window(
    "Toski Notes",
    "http://localhost:5173",
    js_api=api,
)

webview.start(gui="qt")
