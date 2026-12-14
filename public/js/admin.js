(() => {
  const { esc, $, $$, money } = K;
  const box = $('#msg');

  const say = (t, ok) => {
    K.msg(box, t, ok);
    box.classList.remove('hidden');
  };

  const errMap = {
    401: 'Требуется вход',
    403: 'Доступ запрещён',
    404: 'Не найдено',
    409: 'Конфликт: запись используется'
  };

  const call = async (url, method = 'GET', body) => {
    const r = await fetch(url, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || errMap[r.status] || 'Ошибка запроса');
    return d;
  };

  const run = async (fn, okText) => {
    try {
      await fn();
      if (okText) say(okText, true);
    } catch (e) {
      say(e.message, false);
    }
  };

  const inp = (n, v, t = 'text', extra = '') =>
    `<input name="${n}" type="${t}" value="${esc(v)}" ${extra}>`;

  const act = (...b) => `<td class="actions">${b.join(' ')}</td>`;
  const saveB = '<button type="button" class="btn btn-sm" data-do="save">Сохранить</button>';
  const delB = '<button type="button" class="btn btn-sm btn-danger" data-do="del">Удалить</button>';

  const rowData = tr =>
    Object.fromEntries($$('[name]', tr).map(i => [i.name, i.type === 'checkbox' ? i.checked : i.value]));

  const table = (head, rows) => `
    <table>
      <thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead>
      <tbody>${rows || `<tr><td colspan="${head.length}">Нет данных</td></tr>`}</tbody>
    </table>`;

  const on = (el, fn) => el.addEventListener('click', e => {
    const b = e.target.closest('[data-do]');
    const tr = e.target.closest('tr[data-id]');
    if (b && tr) fn(b.dataset.do, tr.dataset.id, tr);
  });

  const orders = async () => {
    const el = $('#adm-orders');
    const [o, st] = await Promise.all([call('/api/admin/orders'), call('/api/statuses')]);

    const rows = o.map(x => `
      <tr data-id="${x.id}">
        <td>${x.id}</td>
        <td>${esc(x.ship_date)}</td>
        <td>${esc(x.city_from)} → ${esc(x.city_to)}</td>
        <td>${esc(x.distance_km)}</td>
        <td>${esc(x.vehicle)} / ${esc(x.tariff)}</td>
        <td>${esc(x.cargo)}, ${esc(x.weight_kg)} кг</td>
        <td>${esc(x.contact_name)}<br>${esc(x.contact_phone)}${x.user_email ? '<br>' + esc(x.user_email) : ''}</td>
        <td>${money(x.price)}</td>
        <td><select name="status_id">${st.map(s => `<option value="${s.id}"${s.id === x.status_id ? ' selected' : ''}>${esc(s.name)}</option>`).join('')}</select></td>
        ${act(saveB, delB)}
      </tr>`).join('');

    el.innerHTML = table(['№', 'Дата', 'Маршрут', 'Км', 'Транспорт / тариф', 'Груз', 'Клиент', 'Цена', 'Статус', ''], rows);

    if (el.dataset.b) return;
    el.dataset.b = 1;

    on(el, (a, id, tr) => run(async () => {
      if (a === 'save') {
        await call(`/api/admin/orders/${id}/status`, 'PATCH', { status_id: tr.querySelector('select').value });
        say('Статус сохранён', true);
        return;
      }
      if (!confirm(`Удалить заявку №${id}?`)) return;
      await call(`/api/admin/orders/${id}`, 'DELETE');
      await orders();
      say('Заявка удалена', true);
    }));
  };

  const vForm = `
    <form id="vForm" class="form-box">
      <h3>Новая машина</h3>
      <div class="row">
        <label>Название<input name="name" required maxlength="80"></label>
        <label>Тип кузова<input name="body_type" required maxlength="40"></label>
        <label>Грузоподъёмность, кг<input name="capacity_kg" type="number" min="1" required></label>
        <label>Объём, м³<input name="volume_m3" type="number" step="0.1" min="0.1" required></label>
        <label>Длина, м<input name="length_m" type="number" step="0.1" min="0.1" required></label>
      </div>
      <label>Описание<input name="description" maxlength="255"></label>
      <label>Фото (путь, напр. images/gazel.jpg)<input name="image" maxlength="255"></label>
      <label><input name="is_active" type="checkbox" checked> Активна</label>
      <button class="btn" type="submit">Добавить</button>
    </form>`;

  const vehicles = async () => {
    const el = $('#adm-vehicles');
    const v = await call('/api/admin/vehicles');

    const rows = v.map(x => `
      <tr data-id="${x.id}">
        <td>${x.id}</td>
        <td>${inp('name', x.name)}</td>
        <td>${inp('body_type', x.body_type)}</td>
        <td>${inp('capacity_kg', x.capacity_kg, 'number')}</td>
        <td>${inp('volume_m3', x.volume_m3, 'number', 'step="0.1"')}</td>
        <td>${inp('length_m', x.length_m, 'number', 'step="0.1"')}</td>
        <td>${inp('description', x.description)}</td>
        <td>${inp('image', x.image)}</td>
        <td><input name="is_active" type="checkbox"${x.is_active ? ' checked' : ''}></td>
        ${act(saveB, delB)}
      </tr>`).join('');

    el.innerHTML = vForm + table(['ID', 'Название', 'Кузов', 'кг', 'м³', 'Длина, м', 'Описание', 'Фото', 'Активна', ''], rows);
  };

  const tForm = v => `
    <form id="tForm" class="form-box">
      <h3>Новый тариф</h3>
      <div class="row">
        <label>Машина<select name="vehicle_id" required>${v.map(x => `<option value="${x.id}">${esc(x.name)}</option>`).join('')}</select></label>
        <label>Название<input name="name" required maxlength="80"></label>
        <label>Цена за км<input name="price_per_km" type="number" step="0.01" min="0" required></label>
        <label>Мин. цена<input name="min_price" type="number" step="0.01" min="0" required></label>
        <label>Погрузка<input name="loading_price" type="number" step="0.01" min="0" required></label>
      </div>
      <button class="btn" type="submit">Добавить</button>
    </form>`;

  const tariffs = async () => {
    const el = $('#adm-tariffs');
    const [t, v] = await Promise.all([call('/api/admin/tariffs'), call('/api/admin/vehicles')]);

    const rows = t.map(x => `
      <tr data-id="${x.id}">
        <td>${x.id}</td>
        <td><select name="vehicle_id">${v.map(a => `<option value="${a.id}"${a.id === x.vehicle_id ? ' selected' : ''}>${esc(a.name)}</option>`).join('')}</select></td>
        <td>${inp('name', x.name)}</td>
        <td>${inp('price_per_km', x.price_per_km, 'number', 'step="0.01"')}</td>
        <td>${inp('min_price', x.min_price, 'number', 'step="0.01"')}</td>
        <td>${inp('loading_price', x.loading_price, 'number', 'step="0.01"')}</td>
        ${act(saveB, delB)}
      </tr>`).join('');

    el.innerHTML = tForm(v) + table(['ID', 'Машина', 'Название', 'Цена/км', 'Мин. цена', 'Погрузка', ''], rows);
  };

  const crud = (key, path, load, label) => {
    const el = $('#adm-' + key);

    el.addEventListener('submit', e => {
      e.preventDefault();
      const d = K.form(e.target);
      if (e.target.is_active) d.is_active = e.target.is_active.checked;
      run(async () => {
        await call(path, 'POST', d);
        await load();
        say(`${label} добавлен(а)`, true);
      });
    });

    on(el, (a, id, tr) => run(async () => {
      if (a === 'save') {
        await call(`${path}/${id}`, 'PATCH', rowData(tr));
        say('Сохранено', true);
        return;
      }
      if (!confirm(`Удалить запись №${id}?`)) return;
      await call(`${path}/${id}`, 'DELETE');
      await load();
      say('Удалено', true);
    }));
  };

  const users = async () => {
    const el = $('#adm-users');
    const u = await call('/api/admin/users');

    const rows = u.map(x => `
      <tr data-id="${x.id}">
        <td>${x.id}</td>
        <td>${esc(x.full_name)}</td>
        <td>${esc(x.email)}</td>
        <td>${esc(x.phone)}</td>
        <td>${esc(new Date(x.created_at).toLocaleDateString('ru-RU'))}</td>
        <td><select name="role">${['user', 'admin'].map(r => `<option value="${r}"${r === x.role ? ' selected' : ''}>${r === 'admin' ? 'Администратор' : 'Пользователь'}</option>`).join('')}</select></td>
        ${act(saveB)}
      </tr>`).join('');

    el.innerHTML = table(['ID', 'Имя', 'Email', 'Телефон', 'Создан', 'Роль', ''], rows);

    if (el.dataset.b) return;
    el.dataset.b = 1;

    on(el, (a, id, tr) => run(async () => {
      try {
        await call(`/api/admin/users/${id}/role`, 'PATCH', { role: tr.querySelector('select').value });
        say('Роль изменена', true);
      } finally {
        await users();
      }
    }));
  };

  document.addEventListener('DOMContentLoaded', async () => {
    if ((await K.me).role !== 'admin') return;
    crud('vehicles', '/api/admin/vehicles', async () => { await vehicles(); await tariffs(); }, 'Транспорт');
    crud('tariffs', '/api/admin/tariffs', tariffs, 'Тариф');
    [orders, vehicles, tariffs, users].forEach(f => run(f));
    $('.tabs').addEventListener('click', e => {
      if (e.target.dataset.tab) box.classList.add('hidden');
    });
  });
})();