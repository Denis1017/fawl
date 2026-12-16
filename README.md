# Полка

Лабораторные работы № 1 и № 2. Вариант 1, библиотека. Сервер хранит каталог в SQLite. Приложение на React обращается к нему через fetch.

## Запуск в Windows

1. Установите Python 3.10–3.13 с pip, если его нет. Для первого запуска нужен интернет, чтобы получить пакеты из backend/requirements.txt.
2. Распакуйте архив полностью и дважды нажмите «Запустить.cmd». Откроется http://127.0.0.1:5173/. Оставьте окно консоли открытым на время работы.
3. Откройте http://127.0.0.1:8000/docs для проверки запросов. У каждого маршрута есть кнопки Try it out и Execute. Схема доступна по адресу http://127.0.0.1:8000/openapi.json.
4. Для остановки нажмите Ctrl+C в консоли. При повторном запуске установка не нужна.

Сборка React, шрифты и Swagger UI включены. Node.js для демонстрации не нужен. Если порт 8000 или 5173 занят, завершите предыдущий запуск приложения.

## Ручной запуск и проверка

Из каталога проекта в PowerShell выполните команды по порядку.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
.\.venv\Scripts\python.exe test_api.py
.\.venv\Scripts\python.exe run.py
```

В Linux или macOS замените python на python3, а путь к интерпретатору в окружении на .venv/bin/python. Если браузер открывать не нужно, передайте run.py параметр --no-browser.

## Устройство проекта

- backend/main.py содержит модели Pydantic, обработчики FastAPI, SQL и правила CORS.
- backend/seed.py содержит 16 демонстрационных книг. Годы обозначают учебные примеры изданий, а не даты первой публикации.
- backend/library.sqlite3 создаётся при первом запуске. Удалённые книги не восстанавливаются автоматически. Для отдельной базы укажите путь к файлу в переменной LIBRARY_DB.
- backend/swagger содержит локальные файлы swagger-ui-dist 5.25.3.
- frontend/src/main.jsx содержит каталог, форму, карточку и вызовы API. Cover.jsx отвечает за обложки, style.css за вёрстку.
- frontend/dist содержит готовую версию приложения и index.html.
- run.py запускает обе части локально. test_api.py выполняет семь проверок на временных базах.

## Маршруты

| Метод и путь | Назначение |
|---|---|
| GET /api/books | Поиск q по заглавию и автору, фильтры author, genre, favorite, сортировка sort, страница page и размер limit |
| POST /api/books | Добавление книги, код 201 |
| GET /api/books/{book_id} | Чтение одной записи |
| PUT /api/books/{book_id} | Полная замена данных, кроме идентификатора |
| DELETE /api/books/{book_id} | Удаление, код 204 |
| PUT /api/books/{book_id}/favorite?favorite=true | Установка отметки, false снимает её |
| GET /api/authors | Список авторов |
| GET /api/genres | Список жанров |

Сортировка recent выводит последние добавления первыми. Значения title и author задают порядок по названию и автору, year выводит новые издания первыми. Сервер возвращает объект с массивом items и общим числом совпадений total. По умолчанию page=1 и limit=8. Несуществующий идентификатор даёт 404, ошибка проверки данных даёт 422.

## Примеры в PowerShell

При запущенном сервере первый запрос найдёт «Пиковую даму» в исходных данных. Остальные команды создадут тестовую книгу, изменят её и удалят только созданную запись.

```powershell
$books = 'http://127.0.0.1:8000/api/books'
(Invoke-RestMethod "${books}?author=Александр%20Пушкин&genre=Повесть").items
$data = @{title='Метель';author='Александр Пушкин';genre='Повесть';year=2020}
$type = 'application/json; charset=utf-8'
$new = Invoke-RestMethod $books -Method Post -ContentType $type -Body ($data | ConvertTo-Json)
$url = "$books/$($new.id)"
$data.year = 2024
Invoke-RestMethod $url -Method Put -ContentType $type -Body ($data | ConvertTo-Json)
Invoke-RestMethod $url
Invoke-RestMethod $url -Method Delete
```

## Изменение интерфейса

Для пересборки нужен Node.js с npm. Перейдите в frontend, выполните npm ci и npm run build. Обновите страницу приложения. Для разработки можно вместо run.py запустить из корня проекта .venv\Scripts\python.exe -m uvicorn backend.main:app и отдельно из frontend выполнить npm run dev.

Приложение рассчитано на одного пользователя за локальным компьютером. Все вкладки видят один и тот же каталог и избранное.
