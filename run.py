"""Запуск API и собранного клиента одним процессом."""
import sys
import threading
import time
import webbrowser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import uvicorn

from backend.main import app

ROOT = Path(__file__).resolve().parent
SITE = "http://127.0.0.1:5173"


def launch():
    config = uvicorn.Config(app, host="127.0.0.1", port=8000)
    server = uvicorn.Server(config)
    handler = partial(SimpleHTTPRequestHandler, directory=str(ROOT / "frontend" / "dist"))
    with ThreadingHTTPServer(("127.0.0.1", 5173), handler) as http:
        def serve():
            while not server.started:
                time.sleep(0.1)
            print("Полка:", SITE, "\nSwagger UI: http://127.0.0.1:8000/docs", flush=True)
            if "--no-browser" not in sys.argv:
                webbrowser.open(SITE)
            http.serve_forever()

        threading.Thread(target=serve, daemon=True).start()
        server.run()


if __name__ == "__main__":
    launch()
