require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

const env = (name, ...alts) => process.env[name] || alts.map(k => process.env[k]).find(Boolean);

(async () => {
  const database = env('DB_NAME', 'MYSQLDATABASE') || 'kuzovok';
  const c = await mysql.createConnection({
    host: env('DB_HOST', 'MYSQLHOST') || 'localhost',
    port: Number(env('DB_PORT', 'MYSQLPORT')) || 3306,
    user: env('DB_USER', 'MYSQLUSER') || 'root',
    password: env('DB_PASSWORD', 'MYSQLPASSWORD') || '',
    multipleStatements: true
  });

  await c.query('CREATE DATABASE IF NOT EXISTS ?? CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci', [database]);
  await c.query('USE ??', [database]);
  await c.query(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));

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
