const router = require('express').Router();
const bcrypt = require('bcryptjs');
const w = fn => (req, res, next) => fn(req, res).catch(next);
const bad = (res, error, code = 400) => res.status(code).json({ error });
const str = (v, max) => String(v ?? '').trim().slice(0, max);
const publicUser = u => ({ id: u.id, name: u.full_name, email: u.email, phone: u.phone, role: u.role });

router.get('/me', (req, res) => {
  const u = req.session.user;
  res.json(u ? { role: u.role, user: u } : { role: 'guest', user: null });
});

router.post('/register', w(async (req, res) => {
  const db = req.app.locals.db;
  const name = str(req.body.full_name, 100), email = str(req.body.email, 100).toLowerCase();
  const phone = str(req.body.phone, 20), pass = String(req.body.password ?? '');
  if (!name || !phone) return bad(res, 'Заполните имя и телефон');
  if (!/^\S+@\S+\.\S+$/.test(email)) return bad(res, 'Некорректный email');
  if (pass.length < 6) return bad(res, 'Пароль — минимум 6 символов');
  const [dup] = await db.execute('SELECT id FROM users WHERE email = ?', [email]);
  if (dup.length) return bad(res, 'Email уже зарегистрирован', 409);
  const hash = await bcrypt.hash(pass, 10);
  const [r] = await db.execute(
    "INSERT INTO users (role_id, full_name, email, phone, password_hash) VALUES ((SELECT id FROM roles WHERE name = 'user'), ?, ?, ?, ?)",
    [name, email, phone, hash]);
  req.session.user = publicUser({ id: r.insertId, full_name: name, email, phone, role: 'user' });
  res.status(201).json({ role: 'user', user: req.session.user });
}));

router.post('/login', w(async (req, res) => {
  const db = req.app.locals.db;
  const email = str(req.body.email, 100).toLowerCase(), pass = String(req.body.password ?? '');
  const [rows] = await db.execute(
    'SELECT u.*, r.name AS role FROM users u JOIN roles r ON r.id = u.role_id WHERE u.email = ?', [email]);
  if (!rows.length || !(await bcrypt.compare(pass, rows[0].password_hash)))
    return bad(res, 'Неверный email или пароль', 401);
  req.session.user = publicUser(rows[0]);
  res.json({ role: rows[0].role, user: req.session.user });
}));

router.post('/logout', (req, res) => req.session.destroy(() => res.json({ ok: true })));

module.exports = router;
