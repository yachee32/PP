require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

const env = (name, ...alts) => process.env[name] || alts.map(k => process.env[k]).find(Boolean);

const options = {
  host: env('DB_HOST', 'MYSQLHOST') || 'localhost',
  port: Number(env('DB_PORT', 'MYSQLPORT')) || 3306,
  user: env('DB_USER', 'MYSQLUSER') || 'root',
  password: env('DB_PASSWORD', 'MYSQLPASSWORD') || '',
  charset: 'utf8mb4',
  allowPublicKeyRetrieval: true,
  multipleStatements: true
};

async function connectWithRetry(tries = 10, delay = 2000) {
  for (let i = 1; i <= tries; i++) {
    try {
      return await mysql.createConnection(options);
    } catch (e) {
      if (i === tries) throw e;
      console.log(`MySQL пока не готов (${e.code || e.message}), попытка ${i + 1}/${tries}...`);
      await new Promise(r => setTimeout(r, delay));
    }
  }
}

(async () => {
  const database = env('DB_NAME', 'MYSQLDATABASE') || 'kuzovok';
  const c = await connectWithRetry();

  await c.query('CREATE DATABASE IF NOT EXISTS ?? CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci', [database]);
  await c.query('USE ??', [database]);

  const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  const seedStart = sql.indexOf('INSERT INTO roles');
  const ddl = seedStart === -1 ? sql : sql.slice(0, seedStart);
  const seed = seedStart === -1 ? '' : sql.slice(seedStart);

  await c.query(ddl);

  const [[{ n }]] = await c.query('SELECT COUNT(*) AS n FROM roles');
  if (n === 0 && seed) {
    await c.query(seed);
    console.log('Демо-данные вставлены.');
  } else {
    console.log('База уже заполнена, демо-данные не перезаписываются.');
  }

  const admin = await bcrypt.hash('admin123', 10);
  const user = await bcrypt.hash('user123', 10);
  await c.execute("UPDATE users SET password_hash = ? WHERE password_hash = 'x' AND role_id = 2", [admin]);
  await c.execute("UPDATE users SET password_hash = ? WHERE password_hash = 'x' AND role_id = 1", [user]);

  console.log('БД готова. admin@kuzovok.ru / admin123, ivan@mail.ru / user123');
  await c.end();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
