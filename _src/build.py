#!/usr/bin/env python3
"""Сборщик страниц: берёт шапку/подвал из index.html и вставляет в них контент страниц.
Запуск: python3 build.py  (перегенерирует services/prices/doctors/about/contacts)
"""
import re
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
index_html = (ROOT / "index.html").read_text(encoding="utf-8")

# --- вырезаем общие блоки из главной ---
HEADER = index_html[index_html.index("<!-- ======================= ХЕДЕР"): index_html.index("</header>") + len("</header>")]
FOOTER_START = index_html.index("<!-- ======================= ФУТЕР")
FOOTER = index_html[FOOTER_START:]

HEAD_TOP = """<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{description}">
<link rel="canonical" href="https://semeynyy-doktor.ru/{slug}">
<meta property="og:type" content="website">
<meta property="og:title" content="{og_title}">
<meta property="og:description" content="{description}">
<meta property="og:locale" content="ru_RU">
<meta name="theme-color" content="#0b2c52">
<link rel="icon" href="assets/img/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/css/style.css">
{extra}
</head>
<body>

"""

PAGES = [
    ("services.html", "Услуги", "Услуги стоматологии «Семейный доктор» в Находке — лечение зубов, имплантация, протезирование, ортодонтия, детская стоматология, гигиена. Цены и запись онлайн."),
    ("prices.html", "Цены", "Прайс-лист стоматологии «Семейный доктор» в Находке: лечение, имплантация, протезирование, отбеливание, детский приём. Рассрочка 0%."),
    ("doctors.html", "Врачи", "Врачи стоматологии «Семейный доктор» в Находке: терапевты, хирурги-имплантологи, ортопеды, ортодонт и детский стоматолог. Стаж, специализация, запись."),
    ("about.html", "О клинике", "О стоматологической клинике «Семейный доктор» в Находке: 16 лет работы, оборудование, лицензии, гарантии, стандарты стерилизации."),
    ("contacts.html", "Контакты", "Контакты стоматологии «Семейный доктор»: г. Находка, ул. Пирогова, 48. Телефон, часы работы, схема проезда, запись на приём онлайн."),
    ("zapis.html", "Запись", "Запись на приём в стоматологию «Семейный доктор» в Находке: выберите филиал, врача и свободное время в календаре. Подтверждение по телефону."),
]

for slug, nav_name, description in PAGES:
    body_path = ROOT / "_src" / "_parts" / slug.replace(".html", ".body.html")
    if not body_path.exists():
        print("skip (нет контента):", slug)
        continue
    body = body_path.read_text(encoding="utf-8")

    header = HEADER.replace('<a class="nav__link is-active" href="index.html">Главная</a>',
                            '<a class="nav__link" href="index.html">Главная</a>')
    header = header.replace('<a class="nav__link" href="%s">%s</a>' % (slug, nav_name),
                            '<a class="nav__link is-active" href="%s">%s</a>' % (slug, nav_name))
    header = header.replace('id="hero-name"', 'id="x-name"')  # на всякий случай

    title_map = {
        "services.html": "Услуги стоматологии в Находке — «Семейный доктор»",
        "prices.html": "Цены на лечение зубов в Находке — прайс-лист клиники «Семейный доктор»",
        "doctors.html": "Врачи стоматологии «Семейный доктор» — Находка, Пирогова, 48",
        "about.html": "О клинике «Семейный доктор» — стоматология в Находке с 2009 года",
        "contacts.html": "Контакты и запись — стоматология «Семейный доктор», Находка, Пирогова, 48",
        "zapis.html": "Запись на приём онлайн — стоматология «Семейный доктор», Находка",
    }

    html = HEAD_TOP.format(
        title=title_map[slug],
        description=description,
        og_title=title_map[slug],
        slug="" if slug == "index.html" else slug,
        extra="",
    ) + header + "\n\n<main>\n" + body + "\n</main>\n\n" + FOOTER

    (ROOT / slug).write_text(html, encoding="utf-8")
    print("собрано:", slug, len(html), "байт")
