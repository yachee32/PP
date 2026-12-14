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

  K.api = async (url, method = 'GET', body) => {
    const r = await fetch(url, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || 'Ошибка запроса');
    return d;
  };

  K.msg = (el, text, ok) => {
    el.textContent = text;
    el.className = 'msg ' + (ok ? 'ok' : 'err');
  };

  K.form = f => Object.fromEntries(new FormData(f));

  K.tabs = (root, onShow) => {
    const btns = K.$$('[data-tab]', root);
    const panels = K.$$('[data-panel]', root);
    const show = name => {
      btns.forEach(b => b.classList.toggle('active', b.dataset.tab === name));
      panels.forEach(p => p.classList.toggle('hidden', p.dataset.panel !== name));
      if (onShow) onShow(name);
    };
    btns.forEach(b => b.addEventListener('click', () => show(b.dataset.tab)));
    const first = btns.find(b => !b.classList.contains('hidden'));
    if (first) show(first.dataset.tab);
    return show;
  };

  K.me = fetch('/api/auth/me').then(r => r.json()).catch(() => ({ role: 'guest', user: null }));

  const page = document.body.dataset.page;

  const links = role => [
    ['index', '/index.html', 'Главная'],
    ['fleet', '/fleet.html', 'Автопарк и тарифы'],
    ['order', '/order.html', 'Заявка'],
    ['cabinet', '/cabinet.html', role === 'guest' ? 'Вход' : 'Кабинет'],
    ...(role === 'admin' ? [['admin', '/admin.html', 'Админ-панель']] : [])
  ];

  K.layout = role => {
    K.$('#header').innerHTML = `<div class="wrap"><a class="logo" href="/index.html">Kuz<span>ovok</span></a><button class="burger" type="button" aria-label="Меню" aria-expanded="false" aria-controls="nav">☰</button><nav class="nav" id="nav">${
      links(role).map(l => `<a href="${l[1]}"${l[0] === page ? ' class="active"' : ''}>${l[2]}</a>`).join('')
    }</nav></div>`;
    K.$('#footer').innerHTML = `<div class="wrap"><span>© Kuzovok — грузоперевозки</span><span>Тел. +7 900 000-00-00 · info@kuzovok.ru</span></div>`;
  };

  const setMenu = open => {
    const nav = K.$('#nav');
    const burger = K.$('.burger');
    if (!nav || !burger) return;
    nav.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', String(open));
  };

  document.addEventListener('click', e => {
    const nav = K.$('#nav');
    if (!nav) return;
    if (e.target.closest('.burger')) setMenu(!nav.classList.contains('is-open'));
    else if (e.target.closest('#nav a')) setMenu(false);
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') setMenu(false);
  });

  const tariffCard = t => `<article class="card"><h3>${K.esc(t.vehicle_name)} — ${K.esc(t.name)}</h3>
    <ul class="specs"><li><span>Цена за км</span><b>${K.money(t.price_per_km)}</b></li>
    <li><span>Минимальная цена</span><b>${K.money(t.min_price)}</b></li>
    <li><span>Погрузка</span><b>${K.money(t.loading_price)}</b></li></ul>
    <a class="btn btn-sm" href="/order.html?tariff=${t.id}">Заказать</a></article>`;

  const pages = {
    async index() {
      const t = await K.api('/api/tariffs');
      K.$('#popular').innerHTML = t.slice(0, 3).map(tariffCard).join('');
    },

    async fleet() {
      const [v, t] = await Promise.all([K.api('/api/vehicles'), K.api('/api/tariffs')]);
      const types = [...new Set(v.map(x => x.body_type))];
      const bar = K.$('#filters');
      bar.innerHTML = ['Все', ...types].map((x, i) => `<button type="button" data-type="${K.esc(x)}"${i ? '' : ' class="active"'}>${K.esc(x)}</button>`).join('');
      K.$('#fleet').innerHTML = v.map(x => `<article class="card" data-type="${K.esc(x.body_type)}" data-cap="${x.capacity_kg}">
       <div class="photo-slot"><img src="${K.esc(x.image || 'images/vehicle-' + x.id + '.jpg')}" alt="${K.esc(x.name)}" loading="lazy" onerror="this.parentNode.textContent='Фото: ${K.esc(x.name)}'"></div>
        <ul class="specs"><li><span>Кузов</span><b>${K.esc(x.body_type)}</b></li><li><span>Грузоподъёмность</span><b>${x.capacity_kg} кг</b></li>
        <li><span>Объём</span><b>${x.volume_m3} м³</b></li><li><span>Длина кузова</span><b>${x.length_m} м</b></li></ul>
        ${t.filter(a => a.vehicle_id === x.id).map(a => `<p><b>${K.esc(a.name)}</b>: ${K.money(a.price_per_km)}/км, от ${K.money(a.min_price)}
        <a class="btn btn-sm" href="/order.html?tariff=${a.id}">Заказать</a></p>`).join('')}</article>`).join('');

      const applyFilters = () => {
        const act = K.$('button.active', bar);
        const type = act ? act.dataset.type : 'Все';
        const w = +K.$('#weight').value || 0;
        K.$$('#fleet .card').forEach(c => {
          const okType = type === 'Все' || c.dataset.type === type;
          const cap = +c.dataset.cap;
          c.classList.toggle('hidden', !okType);
          c.classList.toggle('is-dimmed', okType && w > 0 && cap < w);
          c.classList.toggle('is-fit', okType && w > 0 && cap >= w);
        });
      };

      bar.addEventListener('click', e => {
        const b = e.target.closest('button');
        if (!b) return;
        K.$$('button', bar).forEach(x => x.classList.toggle('active', x === b));
        applyFilters();
      });

      K.$('#weight').addEventListener('input', applyFilters);
    },

    async order(me) {
      const t = await K.api('/api/tariffs');
      const f = K.$('#orderForm');
      const sel = f.tariff_id;
      const out = K.$('#calc');
      const box = K.$('#msg');

      sel.innerHTML = t.map(x => `<option value="${x.id}">${K.esc(x.vehicle_name)} — ${K.esc(x.name)} (до ${x.capacity_kg} кг)</option>`).join('');
      const q = new URLSearchParams(location.search).get('tariff');
      if (q) sel.value = q;
      if (me.user) {
        f.contact_name.value = me.user.name;
        f.contact_phone.value = me.user.phone;
      }
      f.ship_date.min = new Date().toISOString().slice(0, 10);

      const calc = () => {
        const x = t.find(a => a.id == sel.value);
        const km = +f.distance_km.value;
        if (!x || !(km > 0)) {
          out.textContent = '—';
          return;
        }
        out.textContent = K.money(Math.max(+x.min_price, km * x.price_per_km) + (f.loading.checked ? +x.loading_price : 0));
      };

      f.addEventListener('input', calc);
      calc();

      const presets = [
        { city_from: 'Москва', city_to: 'Москва', distance_km: 20, weight_kg: 800, cargo: 'Мебель и бытовые вещи', loading: true },
        { city_from: 'Москва', city_to: 'Подольск', distance_km: 45, weight_kg: 3000, cargo: 'Стройматериалы', loading: true },
        { city_from: 'Москва', city_to: 'Тула', distance_km: 150, weight_kg: 1500, cargo: 'Сборный груз', loading: false }
      ];

      K.$('#presets').addEventListener('click', e => {
        const b = e.target.closest('[data-preset]');
        if (!b) return;
        const p = presets[b.dataset.preset];
        Object.keys(p).forEach(k => {
          if (k === 'loading') f.loading.checked = p[k];
          else f[k].value = p[k];
        });
        calc();
      });

      f.addEventListener('submit', async e => {
        e.preventDefault();
        const d = K.form(f);
        d.loading = f.loading.checked;
        try {
          const r = await K.api('/api/orders', 'POST', d);
          K.msg(box, `Заявка №${r.id} принята. Стоимость: ${K.money(r.price)}.`, true);
          const tn = sel.selectedOptions[0].textContent.replace(/\s*\(до.*$/, '');
          const text = `Заявка №${r.id}\nМаршрут: ${d.city_from} → ${d.city_to}, ${d.distance_km} км\nТариф: ${tn}\nДата: ${d.ship_date}\nСумма: ${K.money(r.price)}`;
          const sm = K.$('#summary');
          sm.innerHTML = `<h3>Сводка заявки</h3><p>${K.esc(text).replace(/\n/g, '<br>')}</p><button type="button" class="btn btn-sm">Скопировать сводку</button>`;
          sm.classList.remove('hidden');
          const cb = K.$('button', sm);
          cb.addEventListener('click', async () => {
            await navigator.clipboard.writeText(text);
            cb.textContent = 'Скопировано';
            setTimeout(() => { cb.textContent = 'Скопировать сводку'; }, 2000);
          });
          f.reset();
          sel.value = d.tariff_id;
          calc();
        } catch (er) {
          K.msg(box, er.message, false);
        }
      });
    },

    async cabinet(me) {
      const root = K.$('#cab');
      const box = K.$('#msg');

      const apply = m => {
        const auth = m.role !== 'guest';
        K.$$('[data-tab]', root).forEach(b => b.classList.toggle('hidden', auth ? b.dataset.guest !== undefined : b.dataset.user !== undefined));
        K.layout(m.role);
        if (auth) {
          K.$('#profile').innerHTML = `<li><span>Имя</span><b>${K.esc(m.user.name)}</b></li><li><span>Email</span><b>${K.esc(m.user.email)}</b></li>
            <li><span>Телефон</span><b>${K.esc(m.user.phone)}</b></li><li><span>Роль</span><b>${m.role === 'admin' ? 'Администратор' : 'Пользователь'}</b></li>`;
        }
        show(auth ? 'orders' : 'login');
      };

      const show = K.tabs(root, async name => {
        if (name !== 'orders') return;
        const body = K.$('#myOrders');
        try {
          const o = await K.api('/api/orders/my');
          body.innerHTML = o.length
            ? o.map(x => `<tr><td>${x.id}</td><td>${x.ship_date}</td><td>${K.esc(x.city_from)} → ${K.esc(x.city_to)}</td>
                <td>${K.esc(x.vehicle)}</td><td>${K.esc(x.cargo)}</td><td>${K.money(x.price)}</td><td><span class="badge">${K.esc(x.status)}</span></td></tr>`).join('')
            : '<tr><td colspan="7">Заявок пока нет</td></tr>';
        } catch {
          body.innerHTML = '';
        }
      });

      apply(me);

      [['loginForm', '/api/auth/login'], ['regForm', '/api/auth/register']].forEach(([id, url]) => {
        K.$('#' + id).addEventListener('submit', async e => {
          e.preventDefault();
          try {
            apply(await K.api(url, 'POST', K.form(e.target)));
            K.msg(box, 'Вы вошли в систему', true);
          } catch (er) {
            K.msg(box, er.message, false);
          }
        });
      });

      K.$('#logout').addEventListener('click', async () => {
        await K.api('/api/auth/logout', 'POST');
        apply({ role: 'guest', user: null });
        box.className = 'msg hidden';
      });
    },

    admin(me) {
      if (me.role !== 'admin') {
        K.msg(K.$('#msg'), 'Доступ только для администратора. Войдите в кабинете под учётной записью администратора.', false);
        return;
      }
      K.$('#adminBox').classList.remove('hidden');
      K.tabs(K.$('#adminBox'));
    }
  };

  document.addEventListener('DOMContentLoaded', async () => {
    const me = await K.me;
    K.layout(me.role);
    if (pages[page]) pages[page](me);
  });
})();