# Kuzovok

Kuzovok — веб-приложение для грузоперевозок.

## Состав

- `server.js` — точка входа сервера
- `routes/auth.js`, `routes/public.js`, `routes/admin.js` — API-маршруты
- `db/schema.sql`, `db/init.js` — схема и инициализация базы данных
- `public/` — клиентские страницы, скрипты, стили и изображения

## Запуск

1. Создайте файл `.env` с переменными `PORT`, `SESSION_SECRET`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`.
2. Установите зависимости: `npm install`.
3. Создайте базу данных и заполните её: `npm run db:init`.
4. Запустите сервер: `npm start` и откройте http://localhost:3000.

Учётные записи: `admin@kuzovok.ru` / `admin123`, `ivan@mail.ru` / `user123`.

## Деплой на Railway

1. Зайдите на https://railway.com через GitHub и нажмите **New Project → Deploy from GitHub repo**, выберите репозиторий с проектом.
2. В проекте нажмите **New → Database → Add MySQL**.
3. В сервисе приложения откройте вкладку **Variables** и добавьте переменные (значения через ссылку на сервис MySQL, например `${{MySQL.MYSQLHOST}}`):
   - `DB_HOST` = `${{MySQL.MYSQLHOST}}`
   - `DB_PORT` = `${{MySQL.MYSQLPORT}}`
   - `DB_USER` = `${{MySQL.MYSQLUSER}}`
   - `DB_PASSWORD` = `${{MySQL.MYSQLPASSWORD}}`
   - `DB_NAME` = `${{MySQL.MYSQLDATABASE}}`
   - `SESSION_SECRET` = любая длинная строка

   Переменную `PORT` задавать не нужно, Railway задаёт её сам.
4. Заполните базу: в сервисе MySQL откройте **Settings → Networking → Public Networking** (TCP Proxy) и скопируйте адрес и порт. Затем выполните на своём компьютере из папки проекта (подставьте свои значения):

   ```bash
   DB_HOST=<хост> DB_PORT=<порт> DB_USER=root DB_PASSWORD=<пароль> DB_NAME=railway npm run db:init
   ```

   Хост, порт, пользователя и пароль также можно посмотреть в переменных сервиса MySQL.
5. В сервисе приложения откройте **Settings → Networking → Generate Domain** и откройте полученный адрес.
