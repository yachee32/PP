require('dotenv').config();
const path = require('path');
const express = require('express');
const session = require('express-session');
const mysql = require('mysql2/promise');

const app = express();
const db = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  charset: 'utf8mb4'
});
app.locals.db = db;

app.use(express.json());
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', maxAge: 1000 * 60 * 60 * 8 }
}));

const requireAuth = (req, res, next) =>
  req.session.user ? next() : res.status(401).json({ error: 'Требуется вход' });
const requireAdmin = (req, res, next) =>
  req.session.user && req.session.user.role === 'admin'
    ? next() : res.status(403).json({ error: 'Доступ запрещён' });
app.locals.requireAuth = requireAuth;
app.locals.requireAdmin = requireAdmin;

app.get('/api/health', async (req, res) => {
  try { await db.query('SELECT 1'); res.json({ ok: true }); }
  catch (e) { res.status(500).json({ ok: false }); }
});

app.use('/api/auth', require('./routes/auth'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api', require('./routes/public'));

app.use(express.static(path.join(__dirname, 'public')));
app.use('/api', (req, res) => res.status(404).json({ error: 'Не найдено' }));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Ошибка сервера' });
});

app.listen(process.env.PORT || 3000, () =>
  console.log(`Kuzovok: http://localhost:${process.env.PORT || 3000}`));
