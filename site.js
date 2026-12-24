// matinavea-lab: valoraciones y opiniones de las apps (cuenta de Phinance, servidor Supabase)
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const starsHtml = (n, size = '') => `<span class="stars" ${size ? `style="font-size:${size}"` : ''} aria-label="${(Math.round(n * 10) / 10).toString().replace('.', ',')} de 5 estrellas">${[1, 2, 3, 4, 5].map((i) => `<span class="${n >= i - 0.25 ? '' : 'off'}">★</span>`).join('')}</span>`;
  const fmt = (n) => (Math.round(n * 10) / 10).toFixed(1).replace('.', ',');
  const when = (iso) => new Date(iso).toLocaleDateString('es-CL', { day: 'numeric', month: 'long', year: 'numeric' });
  function errText(e) {
    const m = String((e && e.message) || e || '');
    if (/Invalid login credentials/i.test(m)) return 'Correo o contraseña incorrectos.';
    if (/already registered/i.test(m)) return 'Ese correo ya tiene cuenta: elige "Ya tengo cuenta".';
    if (/at least 6/i.test(m)) return 'La contraseña debe tener al menos 6 caracteres.';
    if (/app_reviews_app_check|check constraint/i.test(m)) return 'Las opiniones de esta app se están habilitando. Inténtalo más tarde.';
    if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return 'Sin conexión. Inténtalo de nuevo.';
    return m || 'No se pudo completar. Inténtalo de nuevo.';
  }

  // ---------- servidor ----------
  function makeApi() {
    if (window.SITE_MOCK) return window.SITE_MOCK;
    const cfg = window.DELTA_CONFIG || {};
    if (!window.supabase || !cfg.supabaseUrl) return null;
    // misma llave de sesión que Phinance: si ya entraste en la app desde este navegador, aquí también
    const c = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'delta-finance-auth' } });
    const chk = ({ data, error }) => { if (error) throw error; return data; };
    const toUser = (u) => u && { id: u.id, email: u.email, name: (u.user_metadata && u.user_metadata.name) || '' };
    return {
      async session() { const { data } = await c.auth.getSession(); return toUser(data.session && data.session.user); },
      async signIn(email, password) { return toUser(chk(await c.auth.signInWithPassword({ email, password })).user); },
      async signUp(email, password, name) { const d = chk(await c.auth.signUp({ email, password, options: { data: { name }, emailRedirectTo: 'https://matinavea-lab.github.io/confirmado/' } })); return d.session ? toUser(d.user) : null; },
      async signOut() { await c.auth.signOut(); },
      async reviews(app) { return chk(await c.from('app_reviews').select('id,app,user_id,author_name,rating,body,created_at,updated_at').eq('app', app).order('updated_at', { ascending: false })); },
      async stats() { return chk(await c.rpc('app_stats')); },
      async ratings() { return chk(await c.from('app_reviews').select('app,rating')); },
      async saveReview(r) { chk(await c.from('app_reviews').upsert({ ...r, updated_at: new Date().toISOString() }, { onConflict: 'app,user_id' })); },
      async deleteReview(app, uid) { chk(await c.from('app_reviews').delete().eq('app', app).eq('user_id', uid)); },
    };
  }
  const api = makeApi();
  let user = null;

  // ---------- portada: estrellas promedio de cada app ----------
  async function loadMiniRatings() {
    const slots = document.querySelectorAll('[data-rating-for]');
    if (!slots.length || !api) return;
    try {
      const rows = await api.ratings();
      slots.forEach((el) => {
        const r = rows.filter((x) => x.app === el.dataset.ratingFor);
        el.innerHTML = r.length
          ? `${starsHtml(r.reduce((s, x) => s + x.rating, 0) / r.length)} <span>${fmt(r.reduce((s, x) => s + x.rating, 0) / r.length)} · ${r.length} ${r.length === 1 ? 'opinión' : 'opiniones'}</span>`
          : '<span>Sin opiniones todavía</span>';
      });
    } catch (e) { slots.forEach((el) => { el.textContent = ''; }); }
  }

  // ---------- uso de cada app: visitas (GoatCounter) y cuentas (Supabase) ----------
  const GC = 'https://matinavea.goatcounter.com/counter/';
  const num = (n) => Number(String(n).replace(/[^0-9]/g, '')) || 0;
  const nf = (n) => n.toLocaleString('es-CL');
  // visitas de una ruta; period: '' (desde siempre), 'week' (7 días) o 'month' (30 días)
  async function count(path, period) {
    try {
      const r = await fetch(GC + encodeURIComponent(path) + '.json' + (period ? `?start=${period}` : ''), { cache: 'no-cache' });
      if (r.status === 404) return 0; // aún sin visitas registradas
      if (!r.ok) return null;
      return num((await r.json()).count);
    } catch (e) { return null; }
  }
  // Conference suma la portada y el programa de cada evento
  const PATHS = { conference: ['/app/conference', '/app/conference/cgch-2026'] };
  const visits = async (app, period) => { const ps = PATHS[app] || ['/app/' + app]; const r = await Promise.all(ps.map((p) => count(p, period))); return r.every((x) => x == null) ? null : r.reduce((a, x) => a + (x || 0), 0); };
  const plural = (n, one, many) => `${nf(n)} ${n === 1 ? one : many}`;
  async function loadUsage() {
    const slots = [...document.querySelectorAll('[data-usage-for]')], total = $('[data-usage-total]');
    if (!slots.length && !total) return;
    let st = null;
    const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    if (api && api.stats) { try { st = await api.stats(); } catch (e) { st = null; } }
    const per = await Promise.all(slots.map(async (el) => {
      const app = el.dataset.usageFor;
      const [all, week, month] = await Promise.all([visits(app), visits(app, 'week'), visits(app, 'month')]);
      const acc = st ? st[app] : null, parts = [];
      // solo mostrar lo que agrega información: si todo fue esta semana, no repetir la misma cifra
      if (all != null) parts.push(all && week != null && week < all ? `${plural(all, 'visita', 'visitas')} (${nf(week)} esta semana)` : plural(all, 'visita', 'visitas'));
      if (acc != null) parts.push(plural(acc, 'persona con cuenta', 'personas con cuenta'));
      el.textContent = parts.join(' · ');
      return { all, week, month };
    }));
    if (!total) return;
    const APPS = slots.map((el, i) => ({ id: el.dataset.usageFor, ...per[i], acc: st ? st[el.dataset.usageFor] || 0 : null, ...META[el.dataset.usageFor] }));
    const sum = (k) => (APPS.some((x) => x[k] != null) ? APPS.reduce((s, x) => s + (x[k] || 0), 0) : null);
    const [home, homeWeek] = await Promise.all([count('/'), count('/', 'week')]);
    const sec = $('#uso'); if (sec) sec.hidden = false;
    let rates = []; if (api) { try { rates = await api.ratings(); } catch (e) { rates = []; } }
    const all = sum('all'), week = sum('week'), month = sum('month');
    const shown = APPS.filter((x) => x.all != null);
    const maxAll = Math.max(1, ...shown.map((x) => x.all || 0));
    const rateOf = (id) => { const r = rates.filter((x) => x.app === id); return r.length ? [r.reduce((s2, x) => s2 + x.rating, 0) / r.length, r.length] : null; };
    total.innerHTML = `<div class="dash-top">
        <div class="dtile big"><span class="l">Veces que se abrieron las apps</span><b>${all != null ? nf(all) : '—'}</b><small>desde que empezamos a contar</small></div>
        <div class="dtile"><span class="l">Últimos 7 días</span><b>${week != null ? nf(week) : '—'}</b><small>${month != null ? `${nf(month)} en 30 días` : ''}</small></div>
        <div class="dtile"><span class="l">Personas con cuenta</span><b>${st && st.total != null ? nf(st.total) : '—'}</b><small>una cuenta sirve para todas</small></div>
      </div>
      <div class="dash-grid">
        <div class="dpanel"><h3>Visitas por app</h3>${shown.map((x) => `<div class="arow"><span class="an"><img src="${x.icon || '/' + x.id + '.svg?v=2'}" alt="">${esc(x.name)}</span><span class="ab"><i style="width:${(x.all || 0) / maxAll * 100}%;background:${x.color}"></i></span><span class="av">${nf(x.all || 0)}</span></div>`).join('')}</div>
        <div class="dpanel"><h3>Calificaciones</h3>${APPS.filter((x) => !x.noRate).map((x) => { const r = rateOf(x.id); return `<div class="rrow2"><span class="an"><img src="${x.icon || '/' + x.id + '.svg?v=2'}" alt="">${esc(x.name)}</span>${r ? `<span>${starsHtml(r[0], '16px')} <span class="muted">${fmt(r[0])} · ${r[1]} ${r[1] === 1 ? 'opinión' : 'opiniones'}</span></span>` : '<span class="muted">Sin opiniones todavía</span>'}</div>`; }).join('')}</div>
        <div class="dpanel wide d30" id="daily" hidden><h3>Visitas de los últimos 30 días</h3><div class="daily"></div></div>
      </div>`;
    loadDaily(APPS.map((x) => x.id));
  }
  const META = { 'phi-tasks': { name: 'Deltask', color: '#3B82E8' }, 'delta-finance': { name: 'Phinance', color: '#C9A42E' }, 'sigma-fit': { name: 'Sigma Fit', color: '#16B981' }, conference: { name: 'Conference', color: '#E8955A', noAcc: true, noRate: true }, stratapp: { name: 'StratApp', color: '#8A5A2B', noAcc: true, noRate: true, icon: '/stratapp.svg' }, mycelium: { name: 'Mycelium', color: '#2E2E2E', noAcc: true, noRate: true, icon: '/mycelium/icons/logo.svg' }, thinmap: { name: 'ThinMap', color: '#FF2D95', noAcc: true, icon: '/thinmap.svg' } };
  // visitas por día (últimos 14 días). Si el contador no acepta rangos de fechas, el gráfico no se muestra.
  async function loadDaily(apps) {
    const fig = $('#daily'); if (!fig) return;
    const N = 30, days = [...Array(N)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - (N - 1) + i); return d.toISOString().slice(0, 10); });
    const paths = apps.flatMap((a) => PATHS[a] || ['/app/' + a]);
    // de a 6 consultas a la vez, para no saturar el contador
    const jobs = days.flatMap((d) => paths.map((p) => [d, p])), res = {};
    let k = 0; await Promise.all([...Array(6)].map(async () => { while (k < jobs.length) { const [d, p] = jobs[k++]; const v = await count(p, `${d}&end=${d}`); res[d] = res[d] === null || v == null ? null : (res[d] || 0) + v; } }));
    const vals = days.map((d) => res[d]);
    if (vals.some((v) => v == null)) return;
    const allTime = (await Promise.all(apps.map((a) => visits(a)))).reduce((s2, x) => s2 + (x || 0), 0);
    if (allTime && vals.every((v) => v === allTime)) return; // el contador ignoró las fechas
    const max = Math.max(1, ...vals), H = 140, W = 900, bw = W / N;
    fig.querySelector('.daily').innerHTML = `<svg viewBox="0 -18 ${W} ${H + 46}" role="img" aria-label="Visitas diarias de los últimos 30 días">
      ${vals.map((v, i) => { const h = Math.round(v / max * H); return `<g><rect x="${i * bw + 3}" y="${H - h}" width="${bw - 6}" height="${Math.max(h, 1)}" rx="4" class="dbar"/>${v && (v === max || i === N - 1) ? `<text x="${i * bw + bw / 2}" y="${H - h - 5}" class="dval">${v}</text>` : ''}${i % 5 === 4 || i === N - 1 ? `<text x="${i * bw + bw / 2}" y="${H + 18}" class="dlbl">${new Date(days[i] + 'T12:00').toLocaleDateString('es-CL', { day: 'numeric', month: 'short' })}</text>` : ''}</g>`; }).join('')}</svg>`;
    fig.hidden = false;
  }

  // ---------- página de app: opiniones ----------
  const box = $('#reviews');
  const app = box && box.dataset.app;
  let list = [], pick = 0;
  function renderSummary() {
    const n = list.length, avg = n ? list.reduce((s, r) => s + r.rating, 0) / n : 0;
    const counts = [5, 4, 3, 2, 1].map((k) => [k, list.filter((r) => r.rating === k).length]);
    $('#score').innerHTML = n
      ? `<div class="big">${fmt(avg)}</div>${starsHtml(avg)}<p>${n} ${n === 1 ? 'opinión' : 'opiniones'}</p><div class="dist">${counts.map(([k, c]) => `<div><span>${k}</span><i><b style="width:${n ? c / n * 100 : 0}%"></b></i><span>${c}</span></div>`).join('')}</div>`
      : `<div class="big">–</div>${starsHtml(0)}<p>Aún nadie ha opinado. La primera opinión puede ser la tuya.</p>`;
  }
  function renderList() {
    const ul = $('#review-list');
    if (!list.length) { ul.innerHTML = ''; return; }
    ul.innerHTML = list.map((r) => `<li><div class="who"><b>${esc(r.author_name)}</b>${starsHtml(r.rating, '16px')}<time datetime="${esc(r.updated_at)}">${when(r.updated_at)}</time>${user && r.user_id === user.id ? '<span class="mine">tu opinión</span>' : ''}</div>${r.body ? `<p>${esc(r.body)}</p>` : ''}</li>`).join('');
  }
  function renderForm() {
    const f = $('#review-form');
    if (!api) { f.innerHTML = '<h3>Opina sobre esta app</h3><p>Las opiniones no están disponibles en este momento.</p>'; return; }
    if (!user) {
      f.innerHTML = `<h3>Opina sobre esta app</h3><p>Para opinar, entra con tu cuenta de Phinance. Es la misma cuenta para todas las apps de matinavea-lab.</p><div class="row"><button class="btn primary" data-auth="login">Entrar</button><button class="btn" data-auth="signup">Crear cuenta</button></div>`;
      return;
    }
    const mine = list.find((r) => r.user_id === user.id);
    pick = mine ? mine.rating : pick;
    f.innerHTML = `<h3>${mine ? 'Tu opinión' : 'Opina sobre esta app'}</h3><p>Se publica con tu nombre y la puede leer cualquier persona.</p>
      <div class="star-pick" role="radiogroup" aria-label="Valoración">${[1, 2, 3, 4, 5].map((i) => `<button type="button" role="radio" aria-checked="${i === pick}" aria-label="${i} ${i === 1 ? 'estrella' : 'estrellas'}" data-star="${i}" class="${i <= pick ? 'on' : ''}">★</button>`).join('')}</div>
      <label for="rv-name">Tu nombre</label><input id="rv-name" maxlength="40" value="${esc(mine ? mine.author_name : user.name)}" autocomplete="name">
      <label for="rv-body">Comentario (opcional)</label><textarea id="rv-body" maxlength="1000" placeholder="¿Qué te gusta? ¿Qué mejorarías?">${esc(mine ? mine.body : '')}</textarea>
      <div class="row"><button class="btn primary" id="rv-save">${mine ? 'Guardar cambios' : 'Publicar opinión'}</button>${mine ? '<button class="btn" id="rv-del">Borrar mi opinión</button>' : ''}<button class="btn" id="rv-out" style="margin-left:auto">Salir</button></div>
      <p class="msg" id="rv-msg" role="status"></p>`;
  }
  async function loadReviews() {
    if (!api) { renderForm(); return; }
    try { list = await api.reviews(app); } catch (e) { $('#review-list').innerHTML = '<li class="msg err">No se pudieron cargar las opiniones. Recarga la página.</li>'; }
    renderSummary(); renderList(); renderForm();
  }
  if (box) {
    box.addEventListener('click', async (e) => {
      const s = e.target.closest('[data-star]');
      if (s) { pick = +s.dataset.star; box.querySelectorAll('[data-star]').forEach((b) => { const on = +b.dataset.star <= pick; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(+b.dataset.star === pick)); }); return; }
      const a = e.target.closest('[data-auth]'); if (a) { openAuth(a.dataset.auth); return; }
      if (e.target.id === 'rv-save') {
        const msg = $('#rv-msg'); msg.className = 'msg err';
        const name = $('#rv-name').value.trim(), body = $('#rv-body').value.trim();
        if (!pick) { msg.textContent = 'Elige de 1 a 5 estrellas.'; return; }
        if (!name) { msg.textContent = 'Escribe tu nombre.'; $('#rv-name').focus(); return; }
        e.target.disabled = true;
        try {
          await api.saveReview({ app, user_id: user.id, author_name: name, rating: pick, body });
          await loadReviews(); $('#rv-msg').className = 'msg'; $('#rv-msg').textContent = 'Opinión publicada.';
        } catch (err) { msg.textContent = errText(err); e.target.disabled = false; }
      }
      if (e.target.id === 'rv-del') {
        if (!confirm('¿Borrar tu opinión?')) return;
        try { await api.deleteReview(app, user.id); pick = 0; await loadReviews(); } catch (err) { $('#rv-msg').textContent = errText(err); }
      }
      if (e.target.id === 'rv-out') { await api.signOut(); user = null; pick = 0; renderForm(); renderList(); }
    });
  }

  // ---------- entrar / crear cuenta ----------
  let mode = 'login';
  function openAuth(m) {
    mode = m;
    let d = $('#auth');
    if (!d) {
      d = document.createElement('dialog'); d.id = 'auth'; d.className = 'auth';
      d.innerHTML = `<form method="dialog" class="auth-box"><h2>Tu cuenta</h2><p>La misma cuenta de Phinance.</p>
        <div class="auth-tabs"><button type="button" data-m="login">Ya tengo cuenta</button><button type="button" data-m="signup">Crear cuenta</button></div>
        <div id="au-name-wrap"><label for="au-name">Tu nombre</label><input id="au-name" autocomplete="given-name"></div>
        <label for="au-email">Correo</label><input id="au-email" type="email" autocomplete="email" required>
        <label for="au-pass">Contraseña</label><input id="au-pass" type="password" autocomplete="current-password" required minlength="6">
        <p class="msg err" id="au-msg" role="alert"></p>
        <div class="row"><button class="btn" value="cancel" formnovalidate>Cancelar</button><button class="btn primary" value="ok" id="au-go">Entrar</button></div></form>`;
      document.body.appendChild(d);
      d.querySelector('.auth-tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-m]'); if (b) { mode = b.dataset.m; syncAuth(); } });
      d.querySelector('form').addEventListener('submit', async (e) => {
        if (e.submitter && e.submitter.value !== 'ok') return;
        e.preventDefault();
        const email = $('#au-email').value.trim(), pass = $('#au-pass').value, name = $('#au-name').value.trim(), msg = $('#au-msg');
        if (mode === 'signup' && !name) { msg.textContent = 'Escribe tu nombre.'; return; }
        $('#au-go').disabled = true; msg.textContent = '';
        try {
          const u = mode === 'login' ? await api.signIn(email, pass) : await api.signUp(email, pass, name);
          if (!u) { msg.className = 'msg'; msg.textContent = 'Te enviamos un correo de bienvenida. Toca el botón para confirmar tu cuenta y luego entra aquí.'; mode = 'login'; document.querySelectorAll('#auth [data-m]').forEach((b) => b.classList.toggle('on', b.dataset.m === mode)); $('#au-name-wrap').hidden = true; $('#au-go').textContent = 'Entrar'; return; }
          user = u; d.close(); $('#au-pass').value = '';
          await loadReviews();
        } catch (err) { msg.textContent = errText(err); }
        finally { $('#au-go').disabled = false; }
      });
    }
    syncAuth();
    d.showModal();
  }
  function syncAuth() {
    document.querySelectorAll('#auth [data-m]').forEach((b) => b.classList.toggle('on', b.dataset.m === mode));
    $('#au-name-wrap').hidden = mode !== 'signup';
    $('#au-go').textContent = mode === 'login' ? 'Entrar' : 'Crear cuenta';
    $('#au-pass').setAttribute('autocomplete', mode === 'login' ? 'current-password' : 'new-password');
    $('#au-msg').textContent = '';
  }

  // ---------- Ojito para ver la contraseña ----------
  const EYE_ON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  const EYE_OFF = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M10.6 5.1A10.7 10.7 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.2M6.6 6.6C3.8 8.4 2 12 2 12s3.6 7 10 7a10 10 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';
  function addEye(input) {
    if (input.dataset.eye) return;
    input.dataset.eye = '1';
    const wrap = document.createElement('span'); wrap.className = 'pw-wrap';
    input.parentNode.insertBefore(wrap, input); wrap.appendChild(input);
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'pw-eye'; b.innerHTML = EYE_ON; b.setAttribute('aria-label', 'Mostrar contraseña');
    b.addEventListener('click', () => {
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      b.innerHTML = show ? EYE_OFF : EYE_ON;
      b.setAttribute('aria-label', show ? 'Ocultar contraseña' : 'Mostrar contraseña');
      input.focus();
    });
    wrap.appendChild(b);
  }
  document.querySelectorAll('input[type=password]').forEach(addEye);
  new MutationObserver(() => document.querySelectorAll('input[type=password]:not([data-eye])').forEach(addEye)).observe(document.body, { childList: true, subtree: true });

  (async () => {
    if (api) { try { user = await api.session(); } catch (e) { user = null; } }
    loadMiniRatings();
    loadUsage();
    if (box) loadReviews();
  })();
})();
