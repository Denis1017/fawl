"""Интеграционные проверки на временной базе без изменения каталога пользователя."""
import json
import socket
import tempfile
import threading
import time
import unittest
from contextlib import contextmanager
from datetime import date
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

import uvicorn

from backend import main

ORIGIN = "http://127.0.0.1:5173"


@contextmanager
def serve():
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        server = uvicorn.Server(uvicorn.Config(main.app, log_level="error"))
        thread = threading.Thread(target=server.run, kwargs={"sockets": [sock]}, daemon=True)
        thread.start()
        try:
            for _ in range(100):
                if server.started:
                    break
                time.sleep(.05)
            if not server.started:
                raise RuntimeError("API не запустился")
            yield f"http://127.0.0.1:{sock.getsockname()[1]}"
        finally:
            server.should_exit = True
            thread.join(5)


def call(base, method="GET", path="/api/books", data=None, status=200, **params):
    body = json.dumps(data).encode() if data is not None else None
    headers = {"Content-Type": "application/json", "Origin": ORIGIN}
    if method == "OPTIONS":
        headers.update({"Access-Control-Request-Method": "PUT",
                        "Access-Control-Request-Headers": "content-type"})
    req = Request(base + path + "?" + urlencode(params), data=body, method=method, headers=headers)
    try:
        response = urlopen(req, timeout=5)
    except HTTPError as exc:
        response = exc
    with response:
        raw = response.read()
        if response.status != status:
            raise AssertionError((method, path, response.status, raw))
        if response.headers.get("Access-Control-Allow-Origin") != ORIGIN:
            raise AssertionError("CORS")
        if method == "OPTIONS":
            return response.headers["Access-Control-Allow-Methods"]
        return json.loads(raw) if raw else None


class LibraryTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.addCleanup(setattr, main, "DB", main.DB)
        main.DB = Path(tmp.name) / "test.sqlite3"
        self.book = dict(title="Метель", author="Александр Пушкин", genre="Повесть", year=2020)

    def test_crud(self):
        with serve() as url:
            created = call(url, "POST", data=self.book, status=201)
            self.assertEqual(created["id"], 17)
            path = "/api/books/17"
            self.assertEqual(call(url, "GET", path), created)
            updated = call(url, "PUT", path, dict(self.book, year=2024))
            self.assertEqual(updated["year"], 2024)
            self.assertEqual(updated["id"], created["id"])
            self.assertIsNone(call(url, "DELETE", path, status=204))
            for method in ["GET", "DELETE", "PUT"]:
                call(url, method, path, self.book if method == "PUT" else None, status=404)
            self.assertEqual(call(url)["total"], 16)

    def test_persistence(self):
        with serve() as url:
            call(url, "POST", data=self.book, status=201)
        with serve() as url:
            self.assertEqual(call(url, q="метель")["total"], 1)
            for item in call(url, limit=100)["items"]:
                call(url, "DELETE", "/api/books/"+str(item["id"]), status=204)
        with serve() as url:
            self.assertEqual(call(url)["total"], 0)

    def test_search(self):
        with serve() as url:
            self.assertEqual(call(url, q="ПУШКИН")["total"], 3)
            items = call(url, author="александр ПУШКИН", genre="повесть")["items"]
            self.assertEqual([x["title"] for x in items], ["Пиковая дама"])
            self.assertEqual(call(url, q="%")["total"], 0)
            self.assertIn("Роман", call(url, path="/api/genres"))
            self.assertIn("Антон Чехов", call(url, path="/api/authors"))

    def test_validation(self):
        with serve() as url:
            for invalid in [dict(title="   "), dict(year=date.today().year+1), dict(year=0),
                            dict(year=1.5), dict(id=19), dict(genre="а"*51)]:
                call(url, "POST", data={**self.book, **invalid}, status=422)
            for params in [dict(page=0), dict(limit=101), dict(sort="unknown")]:
                call(url, status=422, **params)
            self.assertEqual(call(url)["total"], 16)

    def test_sort_pages(self):
        with serve() as url:
            first = call(url, sort="year", limit=8)
            second = call(url, sort="year", limit=8, page=2)
            items = first["items"] + second["items"]
            self.assertEqual(len({x["id"] for x in items}), 16)
            years = [x["year"] for x in items]
            self.assertEqual(years, sorted(years, reverse=True))

    def test_favorite(self):
        with serve() as url:
            path = "/api/books/15/favorite"
            for flag, count in [(True, 5), (True, 5), (False, 4)]:
                call(url, "PUT", path, favorite=flag)
                self.assertEqual(call(url, favorite=True)["total"], count)

    def test_cors_and_schema(self):
        with serve() as url:
            self.assertIn("PUT", call(url, "OPTIONS", "/api/books/1"))
            schema = call(url, path="/openapi.json")
            self.assertEqual(sum(len(x) for x in schema["paths"].values()), 8)


if __name__ == "__main__":
    unittest.main(verbosity=2)
