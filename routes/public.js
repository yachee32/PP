const router = require('express').Router();
const w = fn => (req, res, next) => fn(req, res).catch(next);
const bad = (res, error, code = 400) => res.status(code).json({ error });
const str = (v, max) => String(v ?? '').trim().slice(0, max);
const auth = (req, res, next) => req.app.locals.requireAuth(req, res, next);

router.get('/vehicles', w(async (req, res) => {
  const [rows] = await req.app.locals.db.query('SELECT * FROM vehicles WHERE is_active = 1 ORDER BY capacity_kg');
  res.json(rows);
}));

router.get('/tariffs', w(async (req, res) => {
  const [rows] = await req.app.locals.db.query(
    `SELECT t.*, v.name AS vehicle_name, v.capacity_kg FROM tariffs t
     JOIN vehicles v ON v.id = t.vehicle_id WHERE v.is_active = 1 ORDER BY v.capacity_kg, t.price_per_km`);
  res.json(rows);
}));

router.get('/statuses', w(async (req, res) => {
  const [rows] = await req.app.locals.db.query('SELECT * FROM order_statuses ORDER BY id');
  res.json(rows);
}));

router.post('/orders', w(async (req, res) => {
  const db = req.app.locals.db, b = req.body;
  const name = str(b.contact_name, 100), phone = str(b.contact_phone, 20);
  const from = str(b.city_from, 80), to = str(b.city_to, 80), cargo = str(b.cargo, 255);
  const comment = str(b.comment, 255) || null;
  const km = parseInt(b.distance_km, 10), kg = parseInt(b.weight_kg, 10);
  const date = str(b.ship_date, 10), loading = b.loading ? 1 : 0;
  if (!name || !phone || !from || !to || !cargo) return bad(res, 'Заполните все обязательные поля');
  if (!(km > 0 && km <= 10000)) return bad(res, 'Расстояние: от 1 до 10000 км');
  if (!(kg > 0)) return bad(res, 'Укажите вес груза');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < new Date().toISOString().slice(0, 10))
    return bad(res, 'Некорректная дата перевозки');
  const [t] = await db.execute(
    `SELECT t.*, v.capacity_kg FROM tariffs t JOIN vehicles v ON v.id = t.vehicle_id
     WHERE t.id = ? AND v.is_active = 1`, [parseInt(b.tariff_id, 10) || 0]);
  if (!t.length) return bad(res, 'Тариф не найден', 404);
  if (kg > t[0].capacity_kg) return bad(res, `Вес превышает грузоподъёмность (${t[0].capacity_kg} кг)`);
  const price = Math.max(Number(t[0].min_price), km * Number(t[0].price_per_km)) + (loading ? Number(t[0].loading_price) : 0);
  const uid = req.session.user ? req.session.user.id : null;
  const [r] = await db.execute(
    `INSERT INTO orders (user_id, tariff_id, status_id, contact_name, contact_phone, city_from, city_to,
     distance_km, cargo, weight_kg, ship_date, price, comment) VALUES (?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [uid, t[0].id, name, phone, from, to, km, cargo, kg, date, price.toFixed(2), comment]);
  res.status(201).json({ id: r.insertId, price });
}));

router.get('/orders/my', auth, w(async (req, res) => {
  const [rows] = await req.app.locals.db.execute(
    `SELECT o.id, o.city_from, o.city_to, o.distance_km, o.cargo, o.weight_kg, o.price,
       DATE_FORMAT(o.ship_date, '%Y-%m-%d') AS ship_date, s.name AS status, t.name AS tariff, v.name AS vehicle
     FROM orders o JOIN tariffs t ON t.id = o.tariff_id JOIN vehicles v ON v.id = t.vehicle_id
     JOIN order_statuses s ON s.id = o.status_id WHERE o.user_id = ? ORDER BY o.id DESC`,
    [req.session.user.id]);
  res.json(rows);
}));

module.exports = router;
