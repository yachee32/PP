require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

(async () => {
  const c = await mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    multipleStatements: true
  });

  await c.query(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));
  await c.query('USE ??', [process.env.DB_NAME || 'kuzovok']);

  const admin = await bcrypt.hash('admin123', 10);
  const user = await bcrypt.hash('user123', 10);

  await c.execute('UPDATE users SET password_hash = ? WHERE role_id = 2', [admin]);
  await c.execute('UPDATE users SET password_hash = ? WHERE role_id = 1', [user]);

  console.log('БД создана. admin@kuzovok.ru / admin123, ivan@mail.ru / user123');
  await c.end();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});