"""Run: python booking.py serve. All schedule times are local to Nakhodka."""
import argparse
import json
import mimetypes
import os
import re
import sqlite3
from contextlib import closing
from datetime import datetime, timedelta, timezone
from pathlib import Path
from wsgiref.simple_server import make_server

ROOT = Path(__file__).resolve().parent
DB = Path(os.environ.get("FAMDOC_DB", Path.home() / ".famdoc" / "booking.sqlite3"))
BRANCHES = ("ул. Пирогова, 48", "проспект Мира, 22/1")
LOCAL = timezone(timedelta(hours=10))


def now():
    return datetime.now(LOCAL).strftime("%Y-%m-%dT%H:%M")


def connect():
    DB.parent.mkdir(parents=True, exist_ok=True)
    db = sqlite3.connect(DB, timeout=10)
    db.row_factory = sqlite3.Row
    db.execute("""CREATE TABLE IF NOT EXISTS slots (
        id INTEGER PRIMARY KEY, branch TEXT NOT NULL, doctor TEXT NOT NULL,
        start TEXT NOT NULL, name TEXT, phone TEXT, UNIQUE(doctor,start))""")
    return db


def app(env, reply):
    path = env["PATH_INFO"]
    method = env["REQUEST_METHOD"]

    def send(code, obj, mime="application/json; charset=utf-8"):
        data = obj if isinstance(obj, bytes) else json.dumps(obj, ensure_ascii=False).encode()
        reply(code, [("Content-Type", mime), ("Cache-Control", "no-store"),
                     ("Content-Length", str(len(data))), ("X-Content-Type-Options", "nosniff")])
        return [data]

    if path == "/api/slots" and method == "GET":
        with closing(connect()) as db:
            rows = db.execute("SELECT id,branch,doctor,start FROM slots WHERE start>? AND name IS NULL ORDER BY start,doctor", (now(),))
            return send("200 OK", [dict(row) for row in rows])
    if path == "/api/book" and method == "POST":
        try:
            n = int(env.get("CONTENT_LENGTH") or 0)
            if env.get("CONTENT_TYPE", "").split(";")[0] != "application/json" or not 0 < n <= 2048:
                raise ValueError()
            obj = json.loads(env["wsgi.input"].read(n))
            slot, name, phone = obj["slot"], obj["name"].strip(), obj["phone"]
            if type(slot) is not int or not 1 <= slot < 2**63 or not 2 <= len(name) <= 100 or not re.fullmatch(r"[+][78][0-9]{10}", phone) or obj.get("consent") is not True:
                raise ValueError()
        except (KeyError, AttributeError, TypeError, ValueError):
            return send("400 Bad Request", {"error": "Проверьте имя, телефон и выбранное время."})
        with closing(connect()) as db, db:
            changed = db.execute("UPDATE slots SET name=?,phone=? WHERE id=? AND start>? AND name IS NULL", (name, phone, slot, now()))
            if not changed.rowcount:
                return send("409 Conflict", {"error": "Это время уже недоступно. Выберите другое."})
        return send("201 Created", {"booked": True})
    file = (ROOT / (path.lstrip("/") or "index.html")).resolve()
    if method == "GET" and file.is_file() and (file in ROOT.glob("*.html") or (file.is_relative_to(ROOT / "assets") and file.suffix in (".css", ".js", ".svg", ".webp"))):
        return send("200 OK", file.read_bytes(), mimetypes.guess_type(file)[0] or "application/octet-stream")
    return send("404 Not Found", {})


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    sub = parser.add_subparsers(dest="cmd", required=True)
    serve = sub.add_parser("serve")
    serve.add_argument("--port", type=int, default=8765)
    add = sub.add_parser("open")
    add.add_argument("branch", choices=["1", "2"])
    add.add_argument("doctor")
    add.add_argument("start", nargs="+", help="YYYY-MM-DDTHH:MM")
    sub.add_parser("list")
    close = sub.add_parser("close")
    close.add_argument("id", type=int)
    args = parser.parse_args()
    if args.cmd == "serve":
        with make_server("127.0.0.1", args.port, app) as server:
            print(f"http://127.0.0.1:{args.port}", flush=True)
            server.serve_forever()
    else:
        with closing(connect()) as db, db:
            if args.cmd == "open":
                for value in args.start:
                    if datetime.strptime(value, "%Y-%m-%dT%H:%M").strftime("%Y-%m-%dT%H:%M") != value or value <= now():
                        parser.error("Нужно будущее время в Находке")
                    db.execute("INSERT INTO slots(branch,doctor,start) VALUES(?,?,?)", (BRANCHES[int(args.branch)-1], args.doctor.strip(), value))
            elif args.cmd == "close":
                if not db.execute("DELETE FROM slots WHERE id=? AND name IS NULL", (args.id,)).rowcount:
                    parser.error("Нет такого свободного интервала")
            else:
                for row in db.execute("SELECT * FROM slots ORDER BY start"):
                    print(*[v or "—" for v in row], sep=" | ")
