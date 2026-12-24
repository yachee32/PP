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


   ```

   Хост, порт, пользователя и пароль также можно посмотреть в переменных сервиса MySQL.
5. В сервисе приложения откройте **Settings → Networking → Generate Domain** и откройте полученный адрес.
