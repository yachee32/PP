(() => {
  const K = window.K = {};

  K.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));

  K.money = n => Number(n).toLocaleString('ru-RU', { maximumFractionDigits: 0 }) + ' ₽';
  K.$ = (s, r = document) => r.querySelector(s);
  K.$$ = (s, r = document) => [...r.querySelectorAll(s)];

  // --- Клиентская "БД" (localStorage), без сервера ---
  const DB_KEY = 'kuzovok_db';
  const SESSION_KEY = 'kuzovok_session';

  const seed = () => ({
    users: [
      { id: 1, role: 'admin', full_name: 'Администратор', email: 'admin@kuzovok.ru', phone: '+7 900 000-00-01', password: 'admin123', created_at: '2026-12-01T10:00:00.000Z' },
      { id: 2, role: 'user', full_name: 'Иван Петров', email: 'ivan@mail.ru', phone: '+7 900 111-22-33', password: 'user123', created_at: '2026-12-02T10:00:00.000Z' },
      { id: 3, role: 'user', full_name: 'ООО «Стройторг»', email: 'stroytorg@mail.ru', phone: '+7 900 444-55-66', password: 'user123', created_at: '2026-12-03T10:00:00.000Z' }
    ],
    vehicles: [
      { id: 1, name: 'ГАЗель Next', body_type: 'Тент', capacity_kg: 1500, volume_m3: 16.0, length_m: 4.2, description: 'Городские и межгородские перевозки малых партий', image: 'images/vehicle-1.jpg', is_active: 1 },
      { id: 2, name: 'ГАЗон Next', body_type: 'Бортовой', capacity_kg: 5000, volume_m3: 36.0, length_m: 6.2, description: 'Стройматериалы, оборудование, паллеты', image: 'images/vehicle-2.jpg', is_active: 1 },
      { id: 3, name: 'Isuzu NQR', body_type: 'Рефрижератор', capacity_kg: 4500, volume_m3: 28.0, length_m: 5.5, description: 'Перевозка продуктов с температурным режимом', image: 'images/vehicle-3.jpg', is_active: 1 },
      { id: 4, name: 'КАМАЗ 5490', body_type: 'Тягач + полуприцеп', capacity_kg: 20000, volume_m3: 82.0, length_m: 13.6, description: 'Магистральные перевозки крупных партий', image: 'images/vehicle-4.jpg', is_active: 1 }
    ],
    tariffs: [
      { id: 1, vehicle_id: 1, name: 'Город / малый груз', price_per_km: 28.00, min_price: 1500.00, loading_price: 500.00 },
      { id: 2, vehicle_id: 1, name: 'Межгород', price_per_km: 24.00, min_price: 3500.00, loading_price: 500.00 },
      { id: 3, vehicle_id: 2, name: 'Стандарт', price_per_km: 38.00, min_price: 4500.00, loading_price: 1200.00 },
      { id: 4, vehicle_id: 3, name: 'Холод', price_per_km: 52.00, min_price: 6000.00, loading_price: 1500.00 },
      { id: 5, vehicle_id: 4, name: 'Магистраль', price_per_km: 65.00, min_price: 25000.00, loading_price: 3000.00 }
    ],
    statuses: [
      { id: 1, name: 'Новая' },
      { id: 2, name: 'В работе' },
      { id: 3, name: 'Выполнена' },
      { id: 4, name: 'Отменена' }
    ],
    orders: [
      { id: 1, user_id: 2, tariff_id: 2, status_id: 2, contact_name: 'Иван Петров', contact_phone: '+7 900 111-22-33', city_from: 'Москва', city_to: 'Тула', distance_km: 190, cargo: 'Бытовая техника', weight_kg: 900, ship_date: '2026-12-20', price: 5060.00, comment: 'Нужен грузчик', created_at: '2026-12-10T10:00:00.000Z' },
      { id: 2, user_id: 3, tariff_id: 3, status_id: 1, contact_name: 'ООО «Стройторг»', contact_phone: '+7 900 444-55-66', city_from: 'Москва', city_to: 'Рязань', distance_km: 200, cargo: 'Строительные смеси, паллеты', weight_kg: 4000, ship_date: '2026-12-22', price: 8800.00, comment: null, created_at: '2026-12-11T10:00:00.000Z' },
      { id: 3, user_id: null, tariff_id: 1, status_id: 3, contact_name: 'Анна Смирнова', contact_phone: '+7 900 777-88-99', city_from: 'Москва', city_to: 'Москва', distance_km: 25, cargo: 'Мебель', weight_kg: 300, ship_date: '2026-12-10', price: 1500.00, comment: 'Заявка гостя', created_at: '2026-12-09T10:00:00.000Z' }
    ]
  });

  const loadDB = () => {
    try {
      const raw = localStorage.getItem(DB_KEY);
      if (!raw) throw new Error('empty');
      const d = JSON.parse(raw);
      if (!d.users || !d.vehicles || !d.tariffs || !d.orders || !d.statuses) throw new Error('bad');
      return d;
    } catch {
      const d = seed();
      localStorage.setItem(DB_KEY, JSON.stringify(d));
      return d;
    }
  };
  const saveDB = d => localStorage.setItem(DB_KEY, JSON.stringify(d));
  const db = () => loadDB();
  const nextId = list => list.reduce((m, x) => Math.max(m, Number(x.id) || 0), 0) + 1;

  const getSession = () => { try { return JSON.parse(localStorage.getItem(SESSION_KEY)); } catch { return null; } };
  const setSession = user => localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  const clearSession = () => localStorage.removeItem(SESSION_KEY);
  const publicUser = u => ({ id: u.id, name: u.full_name, email: u.email, phone: u.phone, role: u.role });
  const err = (message, status = 400) => { const e = new Error(message); e.status = status; return e; };

  const vehicleById = (state, id) => state.vehicles.find(v => v.id === Number(id));
  const tariffById = (state, id) => state.tariffs.find(t => t.id === Number(id));
  const statusById = (state, id) => state.statuses.find(s => s.id === Number(id));
  const userById = (state, id) => state.users.find(u => u.id === Number(id));
  const enrichTariff = (state, t) => { const v = vehicleById(state, t.vehicle_id); return { ...t, vehicle_name: v ? v.name : 'Транспорт', capacity_kg: v ? v.capacity_kg : null }; };
  const enrichOrder = (state, o) => { const t = tariffById(state, o.tariff_id); const v = t ? vehicleById(state, t.vehicle_id) : null; const s = statusById(state, o.status_id); const u = o.user_id ? userById(state, o.user_id) : null; return { ...o, status: s ? s.name : '', tariff: t ? t.name : '', vehicle: v ? v.name : '', user_name: u ? u.full_name : null, user_email: u ? u.email : null }; };
  const requireAuth = () => { const u = getSession(); if (!u) throw err('Требуется вход', 401); return u; };
  const requireAdmin = () => { const u = requireAuth(); if (u.role !== 'admin') throw err('Доступ запрещён', 403); return u; };

  const localApi = async (url, method = 'GET', body = {}) => {
    const state = db();
    const m = String(method).toUpperCase();
    const path = String(url);

    if (path === '/api/auth/me' && m === 'GET') { const u = getSession(); return u ? { role: u.role, user: u } : { role: 'guest', user: null }; }
    if (path === '/api/auth/register' && m === 'POST') {
      const name = String(body.full_name ?? '').trim().slice(0, 100);
      const email = String(body.email ?? '').trim().toLowerCase().slice(0, 100);
      const phone = String(body.phone ?? '').trim().slice(0, 20);
      const pass = String(body.password ?? '');
      if (!name || !phone) throw err('Заполните имя и телефон');
      if (!/^\S+@\S+\.\S+$/.test(email)) throw err('Некорректный email');
      if (pass.length < 6) throw err('Пароль — минимум 6 символов');
      if (state.users.some(u => u.email.toLowerCase() === email)) throw err('Email уже зарегистрирован', 409);
      const user = { id: nextId(state.users), role: 'user', full_name: name, email, phone, password: pass, created_at: new Date().toISOString() };
      state.users.push(user); saveDB(state); const session = publicUser(user); setSession(session); return { role: 'user', user: session };
    }
    if (path === '/api/auth/login' && m === 'POST') {
      const email = String(body.email ?? '').trim().toLowerCase(); const pass = String(body.password ?? '');
      const user = state.users.find(u => u.email.toLowerCase() === email && u.password === pass);
      if (!user) throw err('Неверный email или пароль', 401);
      const session = publicUser(user); setSession(session); return { role: user.role, user: session };
    }
    if (path === '/api/auth/logout' && m === 'POST') { clearSession(); return { ok: true }; }

    if (path === '/api/vehicles' && m === 'GET') return state.vehicles.filter(v => Number(v.is_active) === 1).sort((a,b) => a.capacity_kg - b.capacity_kg);
    if (path === '/api/tariffs' && m === 'GET') return state.tariffs.filter(t => { const v = vehicleById(state,t.vehicle_id); return v && Number(v.is_active) === 1; }).sort((a,b)=>{const va=vehicleById(state,a.vehicle_id), vb=vehicleById(state,b.vehicle_id); return (va?.capacity_kg||0)-(vb?.capacity_kg||0) || Number(a.price_per_km)-Number(b.price_per_km);}).map(t=>enrichTariff(state,t));
    if (path === '/api/statuses' && m === 'GET') return [...state.statuses].sort((a,b)=>a.id-b.id);

    if (path === '/api/orders' && m === 'POST') {
      const name = String(body.contact_name ?? '').trim().slice(0,100); const phone = String(body.contact_phone ?? '').trim().slice(0,20);
      const from = String(body.city_from ?? '').trim().slice(0,80); const to = String(body.city_to ?? '').trim().slice(0,80);
      const cargo = String(body.cargo ?? '').trim().slice(0,255); const comment = String(body.comment ?? '').trim().slice(0,255) || null;
      const km = parseInt(body.distance_km, 10); const kg = parseInt(body.weight_kg, 10); const date = String(body.ship_date ?? '').trim().slice(0,10); const loading = body.loading ? 1 : 0;
      if (!name || !phone || !from || !to || !cargo) throw err('Заполните все обязательные поля');
      if (!(km > 0 && km <= 10000)) throw err('Расстояние: от 1 до 10000 км');
      if (!(kg > 0)) throw err('Укажите вес груза');
      const today = new Date().toISOString().slice(0,10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < today) throw err('Некорректная дата перевозки');
      const t = tariffById(state, body.tariff_id); const v = t ? vehicleById(state, t.vehicle_id) : null;
      if (!t || !v || Number(v.is_active) !== 1) throw err('Тариф не найден', 404);
      if (kg > Number(v.capacity_kg)) throw err(`Вес превышает грузоподъёмность (${v.capacity_kg} кг)`);
      const price = Math.max(Number(t.min_price), km * Number(t.price_per_km)) + (loading ? Number(t.loading_price) : 0);
      const session = getSession();
      const order = { id: nextId(state.orders), user_id: session ? session.id : null, tariff_id: t.id, status_id: 1, contact_name: name, contact_phone: phone, city_from: from, city_to: to, distance_km: km, cargo, weight_kg: kg, ship_date: date, price: Number(price.toFixed(2)), comment, created_at: new Date().toISOString() };
      state.orders.push(order); saveDB(state); return { id: order.id, price: order.price };
    }
    if (path === '/api/orders/my' && m === 'GET') {
      const u = requireAuth();
      return state.orders.filter(o => Number(o.user_id) === Number(u.id)).sort((a,b)=>b.id-a.id).map(o => { const e = enrichOrder(state,o); return { id:e.id, city_from:e.city_from, city_to:e.city_to, distance_km:e.distance_km, cargo:e.cargo, weight_kg:e.weight_kg, price:e.price, ship_date:e.ship_date, status:e.status, tariff:e.tariff, vehicle:e.vehicle }; });
    }

    if (path.startsWith('/api/admin/')) requireAdmin();
    if (path === '/api/admin/vehicles' && m === 'GET') return [...state.vehicles].sort((a,b)=>a.id-b.id);
    if (path === '/api/admin/tariffs' && m === 'GET') return state.tariffs.sort((a,b)=>a.id-b.id).map(t=>enrichTariff(state,t));
    if (path === '/api/admin/orders' && m === 'GET') return [...state.orders].sort((a,b)=>b.id-a.id).map(o=>enrichOrder(state,o));
    if (path === '/api/admin/users' && m === 'GET') return state.users.map(u => ({id:u.id, full_name:u.full_name, email:u.email, phone:u.phone, created_at:u.created_at, role:u.role})).sort((a,b)=>a.id-b.id);

    const mVehicle = path.match(/^\/api\/admin\/vehicles\/(\d+)$/);
    const mTariff = path.match(/^\/api\/admin\/tariffs\/(\d+)$/);
    const mOrderStatus = path.match(/^\/api\/admin\/orders\/(\d+)\/status$/);
    const mOrder = path.match(/^\/api\/admin\/orders\/(\d+)$/);
    const mUserRole = path.match(/^\/api\/admin\/users\/(\d+)\/role$/);

    if (path === '/api/admin/vehicles' && m === 'POST') {
      const v = { id: nextId(state.vehicles), name:String(body.name??'').trim(), body_type:String(body.body_type??'').trim(), capacity_kg:Number(body.capacity_kg), volume_m3:Number(body.volume_m3), length_m:Number(body.length_m), description:String(body.description??'').trim()||null, image:String(body.image??'').trim()||null, is_active: body.is_active ? 1 : 0 };
      if (!v.name || !v.body_type || !(v.capacity_kg>0) || !(v.volume_m3>0) || !(v.length_m>0)) throw err('Заполните поля корректно');
      state.vehicles.push(v); saveDB(state); return { id: v.id };
    }
    if (mVehicle && m === 'PATCH') {
      const v = vehicleById(state, mVehicle[1]); if (!v) throw err('Не найдено', 404);
      for (const f of ['name','body_type','capacity_kg','volume_m3','length_m','description','image','is_active']) { if (!(f in body)) continue; if (['capacity_kg','volume_m3','length_m'].includes(f)) v[f]=Number(body[f]); else if (f==='is_active') v[f]=body[f]?1:0; else v[f]=String(body[f]??'').trim() || ((f==='description'||f==='image')?null:''); }
      if (!v.name || !v.body_type || !(v.capacity_kg>0) || !(v.volume_m3>0) || !(v.length_m>0)) throw err('Некорректные данные');
      saveDB(state); return { ok: true };
    }
    if (mVehicle && m === 'DELETE') { const idNum = Number(mVehicle[1]); if (state.tariffs.some(t=>Number(t.vehicle_id)===idNum)) throw err('Запись используется в других данных (тарифы)', 409); const before=state.vehicles.length; state.vehicles=state.vehicles.filter(v=>v.id!==idNum); if(state.vehicles.length===before) throw err('Не найдено',404); saveDB(state); return {ok:true}; }

    if (path === '/api/admin/tariffs' && m === 'POST') { const t={id:nextId(state.tariffs),vehicle_id:Number(body.vehicle_id),name:String(body.name??'').trim(),price_per_km:Number(body.price_per_km),min_price:Number(body.min_price),loading_price:Number(body.loading_price)}; if(!vehicleById(state,t.vehicle_id)) throw err('Связанная запись не найдена'); if(!t.name||!(t.price_per_km>=0)||!(t.min_price>=0)||!(t.loading_price>=0)) throw err('Некорректные данные'); state.tariffs.push(t); saveDB(state); return {id:t.id}; }
    if (mTariff && m === 'PATCH') { const t=tariffById(state,mTariff[1]); if(!t) throw err('Не найдено',404); if('vehicle_id' in body){t.vehicle_id=Number(body.vehicle_id); if(!vehicleById(state,t.vehicle_id)) throw err('Связанная запись не найдена');} if('name' in body) t.name=String(body.name??'').trim(); if('price_per_km' in body) t.price_per_km=Number(body.price_per_km); if('min_price' in body) t.min_price=Number(body.min_price); if('loading_price' in body) t.loading_price=Number(body.loading_price); if(!t.name||!(t.price_per_km>=0)||!(t.min_price>=0)||!(t.loading_price>=0)) throw err('Некорректные данные'); saveDB(state); return {ok:true}; }
    if (mTariff && m === 'DELETE') { const idNum=Number(mTariff[1]); if(state.orders.some(o=>Number(o.tariff_id)===idNum)) throw err('Запись используется в других данных (заявки)',409); const before=state.tariffs.length; state.tariffs=state.tariffs.filter(t=>t.id!==idNum); if(state.tariffs.length===before) throw err('Не найдено',404); saveDB(state); return {ok:true}; }

    if (mOrderStatus && m === 'PATCH') { const o=state.orders.find(x=>x.id===Number(mOrderStatus[1])); if(!o) throw err('Не найдено',404); const s=statusById(state,body.status_id); if(!s) throw err('Неизвестный статус'); o.status_id=s.id; saveDB(state); return {ok:true}; }
    if (mOrder && m === 'DELETE') { const idNum=Number(mOrder[1]); const before=state.orders.length; state.orders=state.orders.filter(o=>o.id!==idNum); if(state.orders.length===before) throw err('Не найдено',404); saveDB(state); return {ok:true}; }
    if (mUserRole && m === 'PATCH') { const admin=getSession(); const user=userById(state,mUserRole[1]); if(!user) throw err('Не найдено',404); const role=String(body.role??''); if(!['user','admin'].includes(role)) throw err('Неизвестная роль'); if(user.id===admin.id && role!=='admin') throw err('Нельзя снять права администратора с самого себя',403); user.role=role; if(user.id===admin.id) setSession(publicUser(user)); saveDB(state); return {ok:true}; }

    throw err('Не найдено', 404);
  };

  K.api = async (url, method = 'GET', body) => localApi(url, method, body);
  K.msg = (el, text, ok) => { el.textContent = text; el.className = 'msg ' + (ok ? 'ok' : 'err'); };
  K.form = f => Object.fromEntries(new FormData(f));
  K.tabs = (root, onShow) => {
    const btns = K.$$('[data-tab]', root);
    const panels = K.$$('[data-panel]', root);
    const show = name => { btns.forEach(b => b.classList.toggle('active', b.dataset.tab === name)); panels.forEach(p => p.classList.toggle('hidden', p.dataset.panel !== name)); if (onShow) onShow(name); };
    btns.forEach(b => b.addEventListener('click', () => show(b.dataset.tab)));
    const first = btns.find(b => !b.classList.contains('hidden')); if (first) show(first.dataset.tab); return show;
  };

  K.me = K.api('/api/auth/me').catch(() => ({ role: 'guest', user: null }));
  const page = document.body.dataset.page;
  const links = role => [ ['index', '/index.html', 'Главная'], ['fleet', '/fleet.html', 'Автопарк и тарифы'], ['order', '/order.html', 'Заявка'], ['cabinet', '/cabinet.html', role === 'guest' ? 'Вход' : 'Кабинет'], ...(role === 'admin' ? [['admin', '/admin.html', 'Админ-панель']] : []) ];
  K.layout = role => { K.$('#header').innerHTML = `<div class="wrap"><a class="logo" href="/index.html">Kuz<span>ovok</span></a><button class="burger" type="button" aria-label="Меню" aria-expanded="false" aria-controls="nav">☰</button><nav class="nav" id="nav">${links(role).map(l => `<a href="${l[1]}"${l[0] === page ? ' class="active"' : ''}>${l[2]}</a>`).join('')}</nav></div>`; K.$('#footer').innerHTML = `<div class="wrap"><span>© Kuzovok — грузоперевозки</span><span>Тел. +7 900 000-00-00 · info@kuzovok.ru</span></div>`; };
  const setMenu = open => { const nav = K.$('#nav'); const burger = K.$('.burger'); if (!nav || !burger) return; nav.classList.toggle('is-open', open); burger.setAttribute('aria-expanded', String(open)); };
  document.addEventListener('click', e => { const nav = K.$('#nav'); if (!nav) return; if (e.target.closest('.burger')) setMenu(!nav.classList.contains('is-open')); else if (e.target.closest('#nav a')) setMenu(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
  const tariffCard = t => `<article class="card"><h3>${K.esc(t.vehicle_name)} — ${K.esc(t.name)}</h3><ul class="specs"><li><span>Цена за км</span><b>${K.money(t.price_per_km)}</b></li><li><span>Минимальная цена</span><b>${K.money(t.min_price)}</b></li><li><span>Погрузка</span><b>${K.money(t.loading_price)}</b></li></ul><a class="btn btn-sm" href="/order.html?tariff=${t.id}">Заказать</a></article>`;

  const pages = {
    async index() { const t = await K.api('/api/tariffs'); K.$('#popular').innerHTML = t.slice(0, 3).map(tariffCard).join(''); },
    async fleet() {
      const [v, t] = await Promise.all([K.api('/api/vehicles'), K.api('/api/tariffs')]); const types = [...new Set(v.map(x => x.body_type))]; const bar = K.$('#filters');
      bar.innerHTML = ['Все', ...types].map((x, i) => `<button type="button" data-type="${K.esc(x)}"${i ? '' : ' class="active"'}>${K.esc(x)}</button>`).join('');
      K.$('#fleet').innerHTML = v.map(x => `<article class="card" data-type="${K.esc(x.body_type)}" data-cap="${x.capacity_kg}"><div class="photo-slot"><img src="${K.esc(x.image || 'images/vehicle-' + x.id + '.jpg')}" alt="${K.esc(x.name)}" loading="lazy" onerror="this.parentNode.textContent='Фото: ${K.esc(x.name)}'"></div><ul class="specs"><li><span>Кузов</span><b>${K.esc(x.body_type)}</b></li><li><span>Грузоподъёмность</span><b>${x.capacity_kg} кг</b></li><li><span>Объём</span><b>${x.volume_m3} м³</b></li><li><span>Длина кузова</span><b>${x.length_m} м</b></li></ul>${t.filter(a => a.vehicle_id === x.id).map(a => `<p><b>${K.esc(a.name)}</b>: ${K.money(a.price_per_km)}/км, от ${K.money(a.min_price)} <a class="btn btn-sm" href="/order.html?tariff=${a.id}">Заказать</a></p>`).join('')}</article>`).join('');
      const applyFilters = () => { const act = K.$('button.active', bar); const type = act ? act.dataset.type : 'Все'; const w = +K.$('#weight').value || 0; K.$$('#fleet .card').forEach(c => { const okType = type === 'Все' || c.dataset.type === type; const cap = +c.dataset.cap; c.classList.toggle('hidden', !okType); c.classList.toggle('is-dimmed', okType && w > 0 && cap < w); c.classList.toggle('is-fit', okType && w > 0 && cap >= w); }); };
      bar.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; K.$$('button', bar).forEach(x => x.classList.toggle('active', x === b)); applyFilters(); });
      K.$('#weight').addEventListener('input', applyFilters);
    },
    async order(me) {
      const t = await K.api('/api/tariffs'); const f = K.$('#orderForm'); const sel = f.tariff_id; const out = K.$('#calc'); const box = K.$('#msg');
      sel.innerHTML = t.map(x => `<option value="${x.id}">${K.esc(x.vehicle_name)} — ${K.esc(x.name)} (до ${x.capacity_kg} кг)</option>`).join('');
      const q = new URLSearchParams(location.search).get('tariff'); if (q) sel.value = q; if (me.user) { f.contact_name.value = me.user.name; f.contact_phone.value = me.user.phone; } f.ship_date.min = new Date().toISOString().slice(0, 10);
      const calc = () => { const x = t.find(a => a.id == sel.value); const km = +f.distance_km.value; if (!x || !(km > 0)) { out.textContent = '—'; return; } out.textContent = K.money(Math.max(+x.min_price, km * x.price_per_km) + (f.loading.checked ? +x.loading_price : 0)); };
      f.addEventListener('input', calc); calc();
      const presets = [ { city_from:'Москва', city_to:'Москва', distance_km:20, weight_kg:800, cargo:'Мебель и бытовые вещи', loading:true }, { city_from:'Москва', city_to:'Подольск', distance_km:45, weight_kg:3000, cargo:'Стройматериалы', loading:true }, { city_from:'Москва', city_to:'Тула', distance_km:150, weight_kg:1500, cargo:'Сборный груз', loading:false } ];
      K.$('#presets').addEventListener('click', e => { const b = e.target.closest('[data-preset]'); if (!b) return; const p = presets[b.dataset.preset]; Object.keys(p).forEach(k => { if (k==='loading') f.loading.checked = p[k]; else f[k].value = p[k]; }); calc(); });
      f.addEventListener('submit', async e => { e.preventDefault(); const d = K.form(f); d.loading = f.loading.checked; try { const r = await K.api('/api/orders', 'POST', d); K.msg(box, `Заявка №${r.id} принята. Стоимость: ${K.money(r.price)}.`, true); const tn = sel.selectedOptions[0].textContent.replace(/\s*\(до.*$/, ''); const text = `Заявка №${r.id}\nМаршрут: ${d.city_from} → ${d.city_to}, ${d.distance_km} км\nТариф: ${tn}\nДата: ${d.ship_date}\nСумма: ${K.money(r.price)}`; const sm = K.$('#summary'); sm.innerHTML = `<h3>Сводка заявки</h3><p>${K.esc(text).replace(/\n/g,'<br>')}</p><button type="button" class="btn btn-sm">Скопировать сводку</button>`; sm.classList.remove('hidden'); const cb = K.$('button', sm); cb.addEventListener('click', async () => { await navigator.clipboard.writeText(text); cb.textContent = 'Скопировано'; setTimeout(() => { cb.textContent = 'Скопировать сводку'; }, 2000); }); f.reset(); sel.value = d.tariff_id; calc(); } catch (er) { K.msg(box, er.message, false); } });
    },
    async cabinet(me) {
      const root = K.$('#cab'); const box = K.$('#msg');
      const apply = m => { const auth = m.role !== 'guest'; K.$$('[data-tab]', root).forEach(b => b.classList.toggle('hidden', auth ? b.dataset.guest !== undefined : b.dataset.user !== undefined)); K.layout(m.role); if (auth) { K.$('#profile').innerHTML = `<li><span>Имя</span><b>${K.esc(m.user.name)}</b></li><li><span>Email</span><b>${K.esc(m.user.email)}</b></li><li><span>Телефон</span><b>${K.esc(m.user.phone)}</b></li><li><span>Роль</span><b>${m.role === 'admin' ? 'Администратор' : 'Пользователь'}</b></li>`; } show(auth ? 'orders' : 'login'); };
      const show = K.tabs(root, async name => { if (name !== 'orders') return; const body = K.$('#myOrders'); try { const o = await K.api('/api/orders/my'); body.innerHTML = o.length ? o.map(x => `<tr><td>${x.id}</td><td>${x.ship_date}</td><td>${K.esc(x.city_from)} → ${K.esc(x.city_to)}</td><td>${K.esc(x.vehicle)}</td><td>${K.esc(x.cargo)}</td><td>${K.money(x.price)}</td><td><span class="badge">${K.esc(x.status)}</span></td></tr>`).join('') : '<tr><td colspan="7">Заявок пока нет</td></tr>'; } catch { body.innerHTML = ''; } });
      apply(me);
      [['loginForm','/api/auth/login'],['regForm','/api/auth/register']].forEach(([id,url]) => { K.$('#' + id).addEventListener('submit', async e => { e.preventDefault(); try { apply(await K.api(url,'POST',K.form(e.target))); K.msg(box,'Вы вошли в систему', true); } catch (er) { K.msg(box, er.message, false); } }); });
      K.$('#logout').addEventListener('click', async () => { await K.api('/api/auth/logout','POST'); apply({ role:'guest', user:null }); box.className = 'msg hidden'; });
    },
    admin(me) { if (me.role !== 'admin') { K.msg(K.$('#msg'), 'Доступ только для администратора. Войдите в кабинете под учётной записью администратора.', false); return; } K.$('#adminBox').classList.remove('hidden'); K.tabs(K.$('#adminBox')); }
  };

  document.addEventListener('DOMContentLoaded', async () => { const me = await K.me; K.layout(me.role); if (pages[page]) pages[page](me); });
})();
