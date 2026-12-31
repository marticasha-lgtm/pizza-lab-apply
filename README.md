# PizzaLab — Универсален QR код и форма за кандидатстване

Отделен проект за дизайна, UX-а и готовия продукционен пакет на публичната мобилна страница за кандидатстване в **PizzaLab** (по официалната визия на `pizzalab.bg`), подготвена за вграждане като папка **`/karieri/`** на текущия домейн.

## Жив преглед (GitHub Pages)
- **Чиста финална страница за кандидат (`karieri/` — Бърз диалог):** https://marticasha-lgtm.github.io/pizza-lab-apply/karieri/
- **Студио с 3-те оформления + HR симулатор + QR генератор:** https://marticasha-lgtm.github.io/pizza-lab-apply/
- Алтернативни варианти в студиото:
  - **2 · 4 стъпки с червени кръгови икони:** https://marticasha-lgtm.github.io/pizza-lab-apply/?v=craft&clean=1
  - **3 · 1 страница със скрол:** https://marticasha-lgtm.github.io/pizza-lab-apply/?v=dark&clean=1

## Какво е готово
- **Финален дизайн (`karieri/`):** **PizzaLab Бърз диалог** — 6-стъпков картов поток с редактируеми балончета, 6-сегментен прогрес, реална официална снимка от кухнята на `pizzalab.bg`, официални цветове (`#FFFFFF` / `#FBCB31` / `#CC1C22`) и жълт футър с `0700 42 888` *(без ваучери за храна — заменени с „Безплатна консумация“)*.
- **Динамични обекти от MasterHub + разпределение по HR профили (`karieri/apply_api.php`):** взима активните и предстоящите (`Скоро отваря`) обекти от `oer_stores`, санитизира публичния списък, насочва заявките по HR профили (`direct_store_hr`, `city_single_hr`, `city_shared_pool`, `multi_store_shared`, `unassigned_admin` fallback) и прави вътрешни проверки за дубликати / бивши служители / предишни откази само в HR.
- **Сигурност и анти-спам:** `.htaccess`, honeypot (`website`), проверка за минимално време за попълване, IP лимит (3/час), телефон лимит (1/24 ч.) и magic-byte MIME проверка на снимка и CV (до 5 MB) в защитена папка `hr_uploads/qr_apply/`.
- **Универсален QR код (ISO 18004 без външни библиотеки):** сваляне като **PNG (1200 px)** и **векторен SVG** за плакати и реклами.

## Структура на репото
- `karieri/` — **готовият продукционен пакет** за директно копиране в основния проект (`index.html`, `apply.css`, `apply.js`, `apply_api.php`, `.htaccess`, `assets/`)
- `INTEGRATION_CHECKLIST.md` — точни стъпки за вграждане в `api.php` и `hr.php`
- `index.html`, `styles.css`, `app.js`, `data.js`, `routing.js`, `qr.js` — интерактивно студио с 3-те варианта, QR генератор и HR симулатор
- `backend/` — алтернативен сървърен мост с HMAC-SHA256 (`public_bridge.php`, `hr_receiver_spec.php`) за бъдещо изнасяне на отделен домейн
- `ARCHITECTURE.md` — пълна архитектура и логика за разпределение
- `STATUS.md` — обща памет между Мартин, Antigravity и Claude
