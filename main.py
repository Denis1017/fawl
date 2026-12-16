"""REST API домашней библиотеки. Запуск из корня проекта через run.py."""
import os
import sqlite3
from contextlib import asynccontextmanager, closing
from datetime import date
from pathlib import Path
from typing import Annotated, Literal

from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.openapi.docs import get_swagger_ui_html
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ConfigDict, Field
swagger_ui_path = Path(__file__).with_name("swagger")

from .seed import BOOKS

DB = Path(os.getenv("LIBRARY_DB", Path(__file__).with_name("library.sqlite3")))


class BookInput(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")
    title: str = Field(min_length=1, max_length=150, examples=["Метель"])
    author: str = Field(min_length=1, max_length=100, examples=["Александр Пушкин"])
    genre: str = Field(min_length=1, max_length=50, examples=["Повесть"])
    year: int = Field(ge=1, le=date.today().year, strict=True, examples=[2020])
    description: str = Field(default="", max_length=1500)
    favorite: bool = Field(default=False, strict=True)


class Book(BookInput):
    id: int
    favorite: bool


class Catalog(BaseModel):
    items: list[Book]
    total: int


def connect():
    db = sqlite3.connect(DB, check_same_thread=False)
    db.row_factory = sqlite3.Row
    db.create_function("fold", 1, str.casefold)
    return db


@asynccontextmanager
async def lifespan(app):
    # Начальное заполнение только при создании таблицы. Пустой каталог сохраняется.
    with closing(connect()) as db, db:
        db.execute("BEGIN IMMEDIATE")
        if not db.execute("SELECT 1 FROM sqlite_master WHERE type='table' AND name='books'").fetchone():
            db.execute("""CREATE TABLE books (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL, author TEXT NOT NULL, genre TEXT NOT NULL,
                year INTEGER NOT NULL, description TEXT NOT NULL,
                favorite INTEGER NOT NULL DEFAULT 0 CHECK(favorite IN (0,1))
            )""")
            db.executemany("""INSERT INTO books(title,author,genre,year,description,favorite)
                              VALUES (?,?,?,?,?,?)""", BOOKS)
    yield


app = FastAPI(title="Полка", description="Личный каталог книг", version="1.0.0",
              lifespan=lifespan, docs_url=None, redoc_url=None)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://127.0.0.1:5173", "http://localhost:5173"],
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["Content-Type"],
)
app.mount("/swagger", StaticFiles(directory=swagger_ui_path), name="swagger")


@app.get("/docs", include_in_schema=False)
def docs():
    return get_swagger_ui_html(
        openapi_url="/openapi.json", title="Полка · REST API",
        swagger_js_url="/swagger/swagger-ui-bundle.js",
        swagger_css_url="/swagger/swagger-ui.css",
        swagger_favicon_url="/swagger/favicon-32x32.png",
        swagger_ui_parameters={"defaultModelsExpandDepth": -1, "validatorUrl": None},
    )


def connection():
    with closing(connect()) as db:
        yield db


Database = Annotated[sqlite3.Connection, Depends(connection)]


def get_book(db, book_id):
    row = db.execute("SELECT * FROM books WHERE id=?", (book_id,)).fetchone()
    if row is None:
        raise HTTPException(404, "Книга не найдена")
    return dict(row)


@app.get("/api/books", tags=["Книги"], summary="Поиск и фильтрация книг")
def catalog(db: Database, q: str = Query("", max_length=150),
            author: str = Query("", max_length=100), genre: str = Query("", max_length=50),
            favorite: bool | None = None,
            sort: Literal["recent", "title", "author", "year"] = "recent",
            page: int = Query(1, ge=1, le=1000000), limit: int = Query(8, ge=1, le=100)) -> Catalog:
    clauses, values = [], []
    if q.strip():
        clauses.append("(instr(fold(title), ?) > 0 OR instr(fold(author), ?) > 0)")
        values.extend([q.strip().casefold()] * 2)
    for field, value in [("author", author), ("genre", genre)]:
        if value.strip():
            clauses.append(f"fold({field}) = ?")
            values.append(value.strip().casefold())
    if favorite is not None:
        clauses.append("favorite = ?")
        values.append(favorite)
    where = " WHERE " + " AND ".join(clauses) if clauses else ""
    order = {"recent": "id DESC", "title": "fold(title), id",
             "author": "fold(author), fold(title), id", "year": "year DESC, id DESC"}[sort]
    db.execute("BEGIN")
    total = db.execute("SELECT count(*) FROM books" + where, values).fetchone()[0]
    rows = db.execute(f"SELECT * FROM books{where} ORDER BY {order} LIMIT ? OFFSET ?",
                      [*values, limit, (page - 1) * limit])
    return Catalog(items=[dict(row) for row in rows], total=total)


@app.get("/api/books/{book_id}", tags=["Книги"], summary="Получить карточку книги")
def read(book_id: int, db: Database) -> Book:
    return get_book(db, book_id)


@app.post("/api/books", status_code=201, tags=["Книги"], summary="Добавить книгу")
def create(book: BookInput, db: Database) -> Book:
    with db:
        cursor = db.execute("""INSERT INTO books(title,author,genre,year,description,favorite)
                            VALUES (:title,:author,:genre,:year,:description,:favorite)""",
                            book.model_dump())
        return get_book(db, cursor.lastrowid)


@app.put("/api/books/{book_id}", tags=["Книги"], summary="Заменить данные книги")
def replace(book_id: int, book: BookInput, db: Database) -> Book:
    with db:
        db.execute("""UPDATE books SET title=:title, author=:author, genre=:genre,
                      year=:year, description=:description, favorite=:favorite WHERE id=:id""",
                   dict(book.model_dump(), id=book_id))
        return get_book(db, book_id)


@app.delete("/api/books/{book_id}", status_code=204, tags=["Книги"], summary="Удалить книгу")
def remove(book_id: int, db: Database):
    with db:
        if not db.execute("DELETE FROM books WHERE id=?", (book_id,)).rowcount:
            raise HTTPException(404, "Книга не найдена")


@app.get("/api/authors", tags=["Справочники"], summary="Список авторов")
def authors(db: Database) -> list[str]:
    return [r[0] for r in db.execute("SELECT min(author) FROM books GROUP BY fold(author) ORDER BY fold(author)")]


@app.get("/api/genres", tags=["Справочники"], summary="Список жанров")
def genres(db: Database) -> list[str]:
    return [r[0] for r in db.execute("SELECT min(genre) FROM books GROUP BY fold(genre) ORDER BY fold(genre)")]


@app.put("/api/books/{book_id}/favorite", tags=["Книги"], summary="Установить отметку избранного")
def bookmark(book_id: int, favorite: bool, db: Database) -> Book:
    with db:
        db.execute("UPDATE books SET favorite=? WHERE id=?", (favorite, book_id))
        return get_book(db, book_id)
