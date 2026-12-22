const router = require('express').Router();
const bad = (res, error, code = 400) => res.status(code).json({ error });
const w = fn => (req, res, next) => fn(req, res).catch(e =>
  e.errno === 1451 ? bad(res, 'Запись используется в других данных (заявки)', 409)
  : e.errno === 1452 ? bad(res, 'Связанная запись не найдена')
  : next(e));
const id = req => parseInt(req.params.id, 10) || 0;

router.use((req, res, next) => req.app.locals.requireAdmin(req, res, next));

const spec = {
  vehicles: { name: ['s', 80], body_type: ['s', 40], capacity_kg: ['i', 1, 100000], volume_m3: ['n', 0.1, 9999.9],
    length_m: ['n', 0.1, 999.9], description: ['o', 255], image: ['o', 255], is_active: ['b'] },
  tariffs: { vehicle_id: ['i', 1, 4e9], name: ['s', 80], price_per_km: ['n', 0, 999999.99],
    min_price: ['n', 0, 99999999.99], loading_price: ['n', 0, 999999.99] }
};

const parse = (table, b, partial) => {
  const cols = [], vals = [];
  for (const [k, [t, a, z]] of Object.entries(spec[table])) {
    let v = b[k];
    if (v === undefined || v === null || v === '') {
      if (partial) { if (v === undefined) continue; }
      if (t === 'o') v = null;
      else if (t === 'b') v = 1;
      else if (!partial) return { error: `Заполните поле: ${k}` };
      else return { error: `Пустое поле: ${k}` };
    } else if (t === 's' || t === 'o') {
      v = String(v).trim().slice(0, a);
      if (!v && t === 's') return { error: `Пустое поле: ${k}` };
      if (!v) v = null;
    } else if (t === 'i') {
      v = Number(v);
      if (!Number.isInteger(v) || v < a || v > z) return { error: `Некорректное значение: ${k}` };
    } else if (t === 'n') {
      v = Number(v);
      if (!Number.isFinite(v) || v < a || v > z) return { error: `Некорректное значение: ${k}` };
    } else if (t === 'b') v = v === true || v === 1 || v === '1' || v === 'true' ? 1 : 0;
    cols.push(k); vals.push(v);
  }
  return { cols, vals };
};

const crud = (table, sel) => {
  const path = '/' + table;
  router.get(path, w(async (req, res) => res.json((await req.app.locals.db.query(sel))[0])));
  router.post(path, w(async (req, res) => {
    const p = parse(table, req.body, false);
    if (p.error) return bad(res, p.error);
    const [r] = await req.app.locals.db.query(`INSERT INTO ${table} (${p.cols.join(',')}) VALUES (${p.cols.map(() => '?').join(',')})`, p.vals);
    res.status(201).json({ id: r.insertId });
  }));
  router.patch(path + '/:id', w(async (req, res) => {
    const p = parse(table, req.body, true);
    if (p.error) return bad(res, p.error);
    if (!p.cols.length) return bad(res, 'Нет данных для обновления');
    const [r] = await req.app.locals.db.query(`UPDATE ${table} SET ${p.cols.map(c => c + ' = ?').join(',')} WHERE id = ?`, [...p.vals, id(req)]);
    r.affectedRows ? res.json({ ok: true }) : bad(res, 'Не найдено', 404);
  }));
  router.delete(path + '/:id', w(async (req, res) => {
    const [r] = await req.app.locals.db.execute(`DELETE FROM ${table} WHERE id = ?`, [id(req)]);
    r.affectedRows ? res.json({ ok: true }) : bad(res, 'Не найдено', 404);
  }));
};

crud('vehicles', 'SELECT * FROM vehicles ORDER BY id');
crud('tariffs', 'SELECT t.*, v.name AS vehicle_name FROM tariffs t JOIN vehicles v ON v.id = t.vehicle_id ORDER BY t.id');

router.get('/orders', w(async (req, res) => {
  const [rows] = await req.app.locals.db.query(
    `SELECT o.id, o.user_id, o.status_id, o.contact_name, o.contact_phone, o.city_from, o.city_to, o.distance_km,
       o.cargo, o.weight_kg, o.price, o.comment, DATE_FORMAT(o.ship_date, '%Y-%m-%d') AS ship_date, o.created_at,
       s.name AS status, t.name AS tariff, v.name AS vehicle, u.full_name AS user_name, u.email AS user_email
     FROM orders o JOIN order_statuses s ON s.id = o.status_id JOIN tariffs t ON t.id = o.tariff_id
     JOIN vehicles v ON v.id = t.vehicle_id LEFT JOIN users u ON u.id = o.user_id ORDER BY o.id DESC`);
  res.json(rows);
}));

router.patch('/orders/:id/status', w(async (req, res) => {
  const [s] = await req.app.locals.db.execute('SELECT id FROM order_statuses WHERE id = ?', [parseInt(req.body.status_id, 10) || 0]);
  if (!s.length) return bad(res, 'Неизвестный статус');
  const [r] = await req.app.locals.db.execute('UPDATE orders SET status_id = ? WHERE id = ?', [s[0].id, id(req)]);
  r.affectedRows ? res.json({ ok: true }) : bad(res, 'Не найдено', 404);
}));

router.delete('/orders/:id', w(async (req, res) => {
  const [r] = await req.app.locals.db.execute('DELETE FROM orders WHERE id = ?', [id(req)]);
  r.affectedRows ? res.json({ ok: true }) : bad(res, 'Не найдено', 404);
}));

router.get('/users', w(async (req, res) => {
  const [rows] = await req.app.locals.db.query(
    `SELECT u.id, u.full_name, u.email, u.phone, u.created_at, r.name AS role
     FROM users u JOIN roles r ON r.id = u.role_id ORDER BY u.id`);
  res.json(rows);
}));

router.patch('/users/:id/role', w(async (req, res) => {
  const role = String(req.body.role ?? '');
  if (!['user', 'admin'].includes(role)) return bad(res, 'Неизвестная роль');
  if (id(req) === req.session.user.id && role !== 'admin') return bad(res, 'Нельзя снять права администратора с самого себя', 403);
  const [r] = await req.app.locals.db.execute('UPDATE users SET role_id = (SELECT id FROM roles WHERE name = ?) WHERE id = ?', [role, id(req)]);
  r.affectedRows ? res.json({ ok: true }) : bad(res, 'Не найдено', 404);
}));

module.exports = router;
