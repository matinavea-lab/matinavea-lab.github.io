// CGCh 2026 — programa del XVII Congreso Geológico Chileno (Valdivia).
// Todo funciona en el teléfono, sin cuenta: la agenda se guarda en este dispositivo.
(() => {
  'use strict';
  const D = window.CGCH;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const view = $('#view');
  const LINK = 'https://matinavea-lab.github.io/cgch/';

  // ---------- datos ----------
  const DAYS = [['14', 'Lun', 'Lunes 14'], ['15', 'Mar', 'Martes 15'], ['16', 'Mié', 'Miércoles 16'], ['17', 'Jue', 'Jueves 17'], ['18', 'Vie', 'Viernes 18']];
  const ALLDAYS = [['13', 'Dom', 'Domingo 13'], ...DAYS];
  const dayName = (d) => (ALLDAYS.find((x) => x[0] === d) || [d, d, d])[2];
  const dayShort = (d) => (ALLDAYS.find((x) => x[0] === d) || [d, d])[1];
  // sala → nombre corto y número del edificio en el mapa general
  const ROOM = {
    'Auditorio Esteban Rodríguez Cairo (Medicina)': ['Medicina', 4], 'Auditorio Hugo Campos (Ciencias)': ['Hugo Campos', 1], 'Auditorio Nahmias 2': ['Nahmias 2', 7], 'Auditorio Nahmias 3': ['Nahmias 3', 7],
    'Auditorio Nahmias 4': ['Nahmias 4', 7], 'Auditorio Paraninfo DAE': ['Paraninfo DAE', 2], 'Aula Magna': ['Aula Magna', 3], 'Pabellón Docente 1': ['PD1', 5], 'Pabellón Docente 2': ['PD2', 5], 'Pabellón Docente 3': ['PD3', 5],
  };
  const ZONE_MAP = { 'DAE - Piso inferior': 2, 'DAE - Piso superior': 2, 'Edificio Pugín - Carpa grande': 1, 'Edificio Pugín - Carpa pequeña': 1 };
  const AREA_COL = { 1: '#F29A7C', 2: '#7DBBEA', 3: '#E6C36A', 4: '#D9A36E', 5: '#77CFD8', 6: '#CDB089', 7: '#B2A6EE', 8: '#F38A80', 9: '#7ACFA4' };
  const talks = D.talks.map((t, i) => {
    const [s, day, time, r, ti, au, dur, ar] = t, sess = D.sessions[s] || {}, room = D.rooms[r];
    const [h, m] = time.split(':').map(Number);
    return { id: 't' + i, kind: 'talk', s, area: ar || sess.a || +s.slice(2, 3), day, time, start: h * 60 + m, end: h * 60 + m + (dur || 20), room, short: (ROOM[room] || [room])[0], bld: (ROOM[room] || [])[1], ti, au, q: norm([ti, au, s, sess.n, room, s === 'Plenaria' ? 'plenaria conferencia' : s === 'Especial' ? 'conferencia especial' : ''].join(' ')) };
  });
  // actividades sociales, reuniones y ceremonias (se tratan como charlas con lugar propio)
  const acts = (D.acts || []).map((a, i) => {
    const [s, day, time, dur, ti, place, b, desc] = a, [h, m] = time.split(':').map(Number);
    return { id: 'a' + i, kind: 'talk', act: true, s, day, time, start: h * 60 + m, end: h * 60 + m + dur, room: place, short: place.split(/[,(]/)[0].replace(/^A bordo del /, '').trim(), bld: b || null, ti, au: desc, q: norm([ti, place, s, desc].join(' ')) };
  });
  const posters = D.posters.map((p, i) => {
    const [s, n, days, z, ti, au] = p, sess = D.sessions[s] || {};
    return { id: 'p' + i, kind: 'poster', s, area: sess.a || +s.slice(2, 3), n, days, zone: D.zones[z], bld: ZONE_MAP[D.zones[z]], ti, au, q: norm([ti, au, s, n, sess.n].join(' ')) };
  });
  const byId = Object.fromEntries([...talks, ...posters, ...acts].map((x) => [x.id, x]));
  const sessName = (s) => (D.sessions[s] || {}).n || s;
  const authorsShort = (au) => { const a = au.split(';').map((x) => x.trim()).filter(Boolean); return a.length > 3 ? `${a.slice(0, 3).join('; ')} y ${a.length - 3} más` : a.join('; '); };
  const hm = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

  // ---------- estado guardado ----------
  const K = 'cgch26';
  let st; try { st = JSON.parse(localStorage.getItem(K) || '{}'); } catch (e) { st = {}; }
  st = Object.assign({ stars: [], day: '', area: '', room: '', q: '', pday: '', pzone: '', tab: 'ahora' }, st);
  const save = () => { try { localStorage.setItem(K, JSON.stringify(st)); } catch (e) {} };
  const starred = (id) => st.stars.includes(id);
  const note = (id) => (st.notes && st.notes[id]) || '';
  function toggleStar(id) {
    st.stars = starred(id) ? st.stars.filter((x) => x !== id) : st.stars.concat(id); save();
    $$(`[data-star="${id}"]`).forEach((b) => { b.classList.toggle('on', starred(id)); b.setAttribute('aria-pressed', starred(id)); });
    if (st.tab === 'agenda') render();
    Push.later();
    const it = byId[id]; if (starred(id) && it.kind === 'talk') { const c = clashes(it); toast(c.length ? `Agregada · choca con ${c.length} ${c.length === 1 ? 'otra charla' : 'otras charlas'} de tu agenda` : 'Agregada a tu agenda'); }
  }
  const clashes = (t) => st.stars.map((id) => byId[id]).filter((x) => x && x.kind === 'talk' && x.id !== t.id && x.day === t.day && x.start < t.end && t.start < x.end);

  // ---------- avisos push antes de cada charla ----------
  const Push = (() => {
    const SB = 'https://vlkozhwajjfdrqrermzt.supabase.co', KEY = 'sb_publishable_GOLZZ8gigevPvxHzzG081g_oUQZpNnQ';
    const VAPID = 'BIHNsdFPlGK5jNIAM1mQdDu9pp3nPPGSztA1lMDX_zNcZFzTXnENQb7mEVSVaaEpvLBzHnxDHa5oVdQj_ZOTM7E';
    const supported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    const on = () => st.push && supported() && Notification.permission === 'granted';
    const dev = () => { if (!st.dev) { st.dev = crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => (Math.random() * 16 | 0).toString(16)); save(); } return st.dev; };
    const urlB64 = (b) => { const pd = '='.repeat((4 - (b.length % 4)) % 4); const r = atob((b + pd).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(r, (c) => c.charCodeAt(0)); };
    const at = (day, min) => new Date(`2026-12-${day}T${hm(min)}:00-03:00`).toISOString();
    function items() {
      const lead = st.lead || 10, out = [];
      for (const id of st.stars) {
        const x = byId[id]; if (!x) continue;
        if (x.kind === 'talk') out.push({ at: at(x.day, x.start - lead), title: `En ${lead} min · ${x.short}${x.bld && x.bld < 11 ? ` (edificio ${x.bld})` : ''}`, body: x.ti, tag: 'cgch-' + x.id });
        else for (const d of x.days) out.push({ at: at(d, 960 - lead), title: `Pósters en ${lead} min · ${x.zone.replace('Edificio ', '')}`, body: `Póster ${x.n}: ${x.ti}`, tag: 'cgch-' + x.id });
      }
      return out.filter((i) => new Date(i.at) > new Date()).slice(0, 300);
    }
    async function sub() {
      const reg = await navigator.serviceWorker.ready;
      let s = await reg.pushManager.getSubscription();
      if (!s) s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64(VAPID) });
      return s.toJSON();
    }
    async function send(list) {
      const j = await sub();
      const r = await fetch(`${SB}/rest/v1/rpc/cgch_sync`, { method: 'POST', headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ dev: dev(), ep: j.endpoint, k: j.keys.p256dh, a: j.keys.auth, items: list }) });
      if (!r.ok) throw new Error(await r.text());
      st.pushSync = Date.now(); save();
      return r.json();
    }
    let tm;
    function later(ms = 1500) { clearTimeout(tm); if (!on()) return; tm = setTimeout(() => send(items()).catch(() => { st.pushDirty = 1; save(); }), ms); }
    addEventListener('online', () => later(500));
    async function enable() {
      if (!supported()) { toast(isIOS && !standalone() ? 'En iPhone, primero agrega la app a tu pantalla de inicio (Compartir → Agregar a inicio) y ábrela desde ahí' : 'Este navegador no permite avisos'); return; }
      if ((await Notification.requestPermission()) !== 'granted') { toast('Sin permiso de notificaciones no puedo avisarte'); return; }
      try { st.push = true; save(); const n = await send(items()); toast(n ? `Listo: ${n} ${n === 1 ? 'aviso programado' : 'avisos programados'}` : 'Avisos activados; marca charlas con ★'); }
      catch (e) { st.push = false; save(); toast('No se pudieron activar los avisos. Revisa tu conexión.'); }
      render();
    }
    async function disable() {
      try { if (supported()) { const reg = await navigator.serviceWorker.ready; const s = await reg.pushManager.getSubscription(); if (s) { await send([]); await s.unsubscribe(); } } } catch (e) {}
      st.push = false; save(); toast('Avisos desactivados'); render();
    }
    function box() {
      if (isIOS && !standalone()) return `<div class="push ios"><div><b>Avisos antes de cada charla</b><span>En iPhone solo funcionan con la app en tu pantalla de inicio: toca <b>Compartir</b> (el cuadrado con flecha) → <b>Agregar a inicio</b>, y abre la app desde ese ícono. Ahí podrás activarlos.</span></div></div>`;
      const n = on() ? items().length : 0;
      return `<div class="push"><div><b>Avisos antes de cada charla</b><span>${on() ? `${n} ${n === 1 ? 'aviso' : 'avisos'} · <select id="push-lead" aria-label="Minutos de anticipación">${[5, 10, 15].map((m) => `<option value="${m}" ${(st.lead || 10) === m ? 'selected' : ''}>${m} min antes</option>`).join('')}</select>` : 'Te llega una notificación aunque tengas la app cerrada.'}</span></div><div class="push-b">${on() ? '<button class="btn" id="push-test">Probar</button>' : ''}<button class="btn ${on() ? 'ghost' : ''}" id="push-tg">${on() ? 'Desactivar' : 'Activar'}</button></div></div>`;
    }
    function bind() {
      const b = $('#push-tg'); if (b) b.addEventListener('click', () => (on() ? disable() : enable()));
      const t = $('#push-test'); if (t) t.addEventListener('click', async () => {
        try { await send(items().concat([{ at: new Date(Date.now() + 65000).toISOString(), title: 'Prueba de aviso', body: 'Si ves esto, los avisos funcionan. Así te llegarán antes de cada charla.', tag: 'cgch-test' }])); toast('Listo: el aviso de prueba llega en 1 a 2 minutos, aunque cierres la app'); }
        catch (e) { toast('No se pudo programar la prueba. Revisa tu conexión.'); }
      });
      const l = $('#push-lead'); if (l) l.addEventListener('change', () => { st.lead = +l.value; save(); later(200); toast(`Te aviso ${st.lead} min antes`); });
    }
    return { later, box, bind };
  })();

  // ---------- hora ----------
  // Hora de Chile; para probar se puede usar ?ahora=2026-12-14T10:25
  function now() {
    const q = new URLSearchParams(location.search).get('ahora');
    if (q) { const [d, t] = q.split('T'); const [h, m] = (t || '00:00').split(':').map(Number); return { date: d, day: d.slice(8, 10), min: h * 60 + m }; }
    const p = Object.fromEntries(new Intl.DateTimeFormat('es-CL', { timeZone: 'America/Santiago', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date()).map((x) => [x.type, x.value]));
    return { date: `${p.year}-${p.month}-${p.day}`, day: p.day, min: (+p.hour % 24) * 60 + +p.minute };
  }
  const SLOTS = [[510, 570, 'Conferencia plenaria', 'Aula Magna'], [570, 600, 'Traslado a salas', ''], [600, 680, 'Sesiones orales', ''], [680, 720, 'Pausa café', 'Edificios Pugín y Nahmias'], [720, 780, 'Sesiones orales', ''], [780, 870, 'Almuerzo', ''], [870, 950, 'Sesiones orales', ''], [960, 1050, 'Sesiones de pósters', 'Carpas y DAE'], [1065, 1125, 'Conferencia plenaria', 'Aula Magna']];

  // ---------- piezas ----------
  const chip = (s) => { const c = AREA_COL[(D.sessions[s] || {}).a || +s.slice(2, 3)]; return `<span class="code" ${c ? `style="--c:${c}"` : ''}>${esc(s)}</span>`; };
  const star = (id) => `<button class="star ${starred(id) ? 'on' : ''}" data-star="${id}" aria-pressed="${starred(id)}" aria-label="Agregar a mi agenda"><svg viewBox="0 0 24 24"><path d="M12 3.8l2.5 5.1 5.6.8-4 4 .9 5.6-5-2.7-5 2.7.9-5.6-4-4 5.6-.8z"/></svg></button>`;
  const mark = (text, q) => { const t = esc(text); if (!q || q.length < 2) return t; const n = norm(text), i = n.indexOf(q); return i < 0 ? t : `${esc(text.slice(0, i))}<mark>${esc(text.slice(i, i + q.length))}</mark>${esc(text.slice(i + q.length))}`; };
  function card(x, opt = {}) {
    const q = opt.q || '';
    const clash = x.kind === 'talk' && opt.agenda && clashes(x).length;
    return `<article class="card ${clash ? 'clash' : ''}" data-open="${x.id}">
      <div class="meta">${x.kind === 'talk' ? `<b class="time">${x.time}</b><span class="where">${esc(x.short)}</span>` : `<b class="time">${esc(x.n.split('-')[1])}</b><span class="where">${esc(x.zone.replace('Edificio ', ''))}</span>`}${chip(x.s)}</div>
      <h3>${mark(x.ti, q)}</h3>
      ${x.act ? `<p class="au">${esc(x.room)}</p>` : `<p class="au">${mark(authorsShort(x.au), q)}</p>`}
      ${note(x.id) ? `<p class="has-note">Nota: ${esc(note(x.id).slice(0, 90))}${note(x.id).length > 90 ? '…' : ''}</p>` : ''}
      ${clash ? '<p class="warn">Choca con otra charla de tu agenda</p>' : ''}
      ${star(x.id)}</article>`;
  }

  // ---------- pestañas ----------
  function render() {
    $$('.tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === st.tab));
    ({ ahora, programa, agenda, posters: postersView, mas })[st.tab]();
  }
  function bindCards(root = view) {
    $$('[data-star]', root).forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); toggleStar(b.dataset.star); }));
    $$('[data-open]', root).forEach((c) => c.addEventListener('click', () => openItem(c.dataset.open)));
  }

  // Ahora y a continuación
  function ahora() {
    const n = now(), inCongress = n.date >= '2026-12-14' && n.date <= '2026-12-18';
    let html = '';
    if (n.date < '2026-12-14') {
      const sun = n.date === '2026-12-13';
      html += `<section class="hero"><p class="eyebrow">${sun ? 'Hoy' : n.date < '2026-12-13' ? 'Muy pronto' : ''}</p><h1>${sun ? 'Hoy empieza el congreso' : 'El congreso parte el domingo 13'}</h1>
        <p>Acreditación desde las 14:00 y ceremonia inaugural a las 17:00 en el Centro de Ferias del Parque Saval. Las charlas parten el lunes 14 a las 08:30 con la primera conferencia plenaria.</p>
        <p class="hint">Mientras, marca con <b>★</b> las charlas y pósters que no te quieres perder. Quedan en <b>Mi agenda</b>, aunque no tengas señal.</p></section>`;
      html += nextForMe('14', 0);
    } else if (!inCongress) {
      html += `<section class="hero"><h1>El congreso terminó</h1><p>Gracias por usar CGCh 2026. Tu agenda sigue guardada en este teléfono.</p></section>`;
    } else {
      const slot = SLOTS.find((s) => n.min >= s[0] && n.min < s[1]);
      html += `<section class="hero now"><p class="eyebrow">${dayName(n.day)} · ${hm(n.min)}</p><h1>${slot ? esc(slot[2]) : n.min < 510 ? 'Antes de la primera plenaria' : 'Fin de las actividades del día'}</h1>${slot && slot[3] ? `<p>${esc(slot[3])}</p>` : ''}</section>`;
      html += nextForMe(n.day, n.min);
      const rooms = D.rooms.map((r) => {
        const list = talks.filter((t) => t.day === n.day && t.room === r).sort((a, b) => a.start - b.start);
        const cur = list.find((t) => n.min >= t.start && n.min < t.end), nx = list.find((t) => t.start >= (cur ? cur.end : n.min));
        return { r, cur, nx };
      }).filter((x) => x.cur || x.nx);
      html += `<h2 class="sec">En cada sala</h2>`;
      html += rooms.length ? rooms.map(({ r, cur, nx }) => `<section class="room"><header><b>${esc((ROOM[r] || [r])[0])}</b><button class="link" data-route="${(ROOM[r] || [])[1]}" data-rname="${esc((ROOM[r] || [r])[0])}">Cómo llegar · edificio ${(ROOM[r] || [])[1] || '–'}</button></header>
          ${cur ? `<div class="live" data-open="${cur.id}"><span class="dot"></span><div><small>Ahora · ${cur.time}</small><p>${esc(cur.ti)}</p><small>${esc(authorsShort(cur.au))}</small></div>${star(cur.id)}</div>` : ''}
          ${nx ? `<div class="next" data-open="${nx.id}"><div><small>A continuación · ${nx.time}</small><p>${esc(nx.ti)}</p></div>${star(nx.id)}</div>` : ''}</section>`).join('') : '<p class="empty">No quedan charlas orales hoy.</p>';
    }
    view.innerHTML = html; bindCards();
    $$('[data-route]').forEach((b) => b.addEventListener('click', () => window.CGRoute && CGRoute.open({ to: +b.dataset.route, title: b.dataset.rname, prev: prevFor(null), from: defFrom() })));
  }
  function nextForMe(day, min) {
    const mine = st.stars.map((id) => byId[id]).filter((x) => x && x.kind === 'talk' && (x.day > day || (x.day === day && x.end > min))).sort((a, b) => a.day.localeCompare(b.day) || a.start - b.start).slice(0, 3);
    if (!mine.length) return '';
    return `<h2 class="sec">Lo próximo de tu agenda</h2>${mine.map((x) => card(x, { agenda: true }).replace('<b class="time">', `<b class="time">${x.day !== day ? dayShort(x.day) + ' ' : ''}`)).join('')}`;
  }

  // Programa de charlas
  function programa() {
    const n = now();
    if (!st.day) st.day = n.date >= '2026-12-14' && n.date <= '2026-12-18' ? n.day : '14';
    const areas = Object.entries(D.areas);
    view.innerHTML = `<div class="sticky">
      <label class="search"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input id="q" type="search" placeholder="Tema, autor, título o sesión" value="${esc(st.q)}" autocomplete="off"></label>
      <div class="days" role="tablist">${DAYS.map(([d, s]) => `<button data-day="${d}" class="${st.day === d && !st.q ? 'on' : ''}"><small>${s}</small>${d}</button>`).join('')}</div>
      <div class="filters"><select id="f-area" aria-label="Área temática"><option value="">Todas las áreas</option>${areas.map(([k, v]) => `<option value="${k}" ${String(st.area) === k ? 'selected' : ''}>AT${k} · ${esc(v)}</option>`).join('')}</select>
      <select id="f-room" aria-label="Sala"><option value="">Todas las salas</option>${D.rooms.map((r) => `<option ${st.room === r ? 'selected' : ''} value="${esc(r)}">${esc((ROOM[r] || [r])[0])}</option>`).join('')}</select></div></div>
      <div id="list"></div>`;
    const draw = () => {
      const q = norm(st.q).trim();
      let list = talks.filter((t) => (q ? q.split(/\s+/).every((w) => t.q.includes(w)) : t.day === st.day) && (!st.area || t.area === +st.area) && (!st.room || t.room === st.room));
      list.sort((a, b) => a.day.localeCompare(b.day) || a.start - b.start || a.short.localeCompare(b.short));
      $$('.days button').forEach((b) => b.classList.toggle('on', !q && b.dataset.day === st.day));
      let html = q ? `<p class="count">${list.length} ${list.length === 1 ? 'charla' : 'charlas'} en toda la semana</p>` : `<p class="count">${list.length} charlas · ${dayName(st.day)}</p>`;
      let last = '';
      for (const t of list) {
        const k = (q ? dayName(t.day) + ' · ' : '') + t.time;
        if (k !== last) { html += `<h2 class="slot">${k}</h2>`; last = k; }
        html += card(t, { q: q.split(/\s+/)[0] });
      }
      const pl = `<div class="plen"><button class="link" id="see-sess">Ver todas las sesiones</button></div>`;
      $('#list').innerHTML = pl + (list.length ? html : '<p class="empty">No encontré charlas con ese filtro. Prueba con otra palabra o quita los filtros.</p>');
      bindCards($('#list'));
      $('#see-sess').addEventListener('click', sessionsSheet);
    };
    $('#q').addEventListener('input', (e) => { st.q = e.target.value; save(); draw(); });
    $$('.days button').forEach((b) => b.addEventListener('click', () => { st.day = b.dataset.day; st.q = ''; $('#q').value = ''; save(); draw(); }));
    $('#f-area').addEventListener('change', (e) => { st.area = e.target.value; save(); draw(); });
    $('#f-room').addEventListener('change', (e) => { st.room = e.target.value; save(); draw(); });
    draw();
  }

  // Mi agenda
  function agenda() {
    const items = st.stars.map((id) => byId[id]).filter(Boolean);
    if (!items.length) { view.innerHTML = `<section class="hero"><h1>Tu agenda está vacía</h1><p>Toca la <b>★</b> en cualquier charla o póster y aparecerá aquí, ordenada por día y hora. Si dos charlas tuyas coinciden, te aviso.</p><button class="btn" id="go-prog">Buscar charlas</button></section>`; $('#go-prog').addEventListener('click', () => go('programa')); return; }
    const nT = items.filter((x) => x.kind === 'talk' && !x.act).length, nA = items.filter((x) => x.act).length, nP = items.length - nT - nA;
    let html = `<div class="agenda-head"><p class="count">${nT} ${nT === 1 ? 'charla' : 'charlas'}${nP ? ` · ${nP} ${nP === 1 ? 'póster' : 'pósters'}` : ''}${nA ? ` · ${nA} ${nA === 1 ? 'actividad' : 'actividades'}` : ''}</p><button class="link" id="share-ag">Compartir mi agenda</button></div>${Push.box()}`;
    for (const [d] of ALLDAYS) {
      const ts = items.filter((x) => x.kind === 'talk' && x.day === d).sort((a, b) => a.start - b.start), ps = items.filter((x) => x.kind === 'poster' && x.days.includes(d));
      if (!ts.length && !ps.length) continue;
      html += `<h2 class="slot">${dayName(d)}</h2>` + ts.map((t) => card(t, { agenda: true })).join('') + (ps.length ? `<p class="sub">Pósters (16:00–17:30)</p>${ps.map((p) => card(p)).join('')}` : '');
    }
    if (st.notes && Object.values(st.notes).some(Boolean)) html += `<button class="btn ghost wide" id="copy-notes">Compartir mis notas</button>`;
    view.innerHTML = html; bindCards();
    $('#share-ag').addEventListener('click', shareAgenda);
    if ($('#copy-notes')) $('#copy-notes').addEventListener('click', shareNotes);
    Push.bind();
  }
  function shareAgenda() {
    const items = st.stars.map((id) => byId[id]).filter((x) => x && x.kind === 'talk').sort((a, b) => a.day.localeCompare(b.day) || a.start - b.start);
    const lines = ['Mi agenda del XVII Congreso Geológico Chileno:', `Ábrela en la app: ${agendaLink()}`];
    let d = '';
    for (const t of items) { if (t.day !== d) { lines.push('', `*${dayName(t.day)}*`); d = t.day; } lines.push(`${t.time} · ${t.short} — ${t.ti}`); }
    shareText(lines.join('\n'));
  }
  // link con la agenda: ?ag=t1z.p3.a4 (números en base 36)
  function agendaLink() { return `${LINK}?ag=${st.stars.map((id) => id[0] + parseInt(id.slice(1), 10).toString(36)).join('.')}`; }
  function shareNotes() {
    const lines = ['Mis notas del XVII Congreso Geológico Chileno', ''];
    const ids = Object.keys(st.notes).filter((id) => st.notes[id] && byId[id]).sort((a, b) => { const x = byId[a], y = byId[b]; return (x.day || '').localeCompare(y.day || '') || (x.start || 0) - (y.start || 0); });
    for (const id of ids) { const x = byId[id]; lines.push(`*${x.ti}*`, x.kind === 'talk' ? `${dayName(x.day)} ${x.time} · ${x.short}${x.act ? '' : ` · ${authorsShort(x.au)}`}` : `Póster ${x.n} · ${authorsShort(x.au)}`, st.notes[id], ''); }
    shareText(lines.join('\n'));
  }
  function importAgenda(code) {
    const ids = code.split('.').map((c) => c[0] + parseInt(c.slice(1), 36)).filter((id) => byId[id]);
    if (!ids.length) return;
    const fresh = ids.filter((id) => !starred(id));
    let html = `<h2 class="d-title">Agenda compartida</h2><p class="small">${ids.length} ${ids.length === 1 ? 'elemento' : 'elementos'}${fresh.length < ids.length ? `; ${ids.length - fresh.length} ya están en tu agenda` : ''}. Agrega todo o marca con ★ solo lo que te sirva.</p>`;
    if (fresh.length) html += `<div class="d-acts"><button class="btn" id="imp-all">Agregar ${fresh.length === ids.length ? 'todo' : `las ${fresh.length} que faltan`} a mi agenda</button></div>`;
    const list = ids.map((id) => byId[id]).sort((a, b) => (a.day || a.days[0]).localeCompare(b.day || b.days[0]) || (a.start || 0) - (b.start || 0));
    let d = ''; for (const x of list) { const k = x.kind === 'talk' ? dayName(x.day) : 'Pósters'; if (k !== d) { html += `<h3 class="slot small">${k}</h3>`; d = k; } html += card(x); }
    sheet(html, true);
    if ($('#imp-all')) $('#imp-all').addEventListener('click', () => { st.stars = st.stars.concat(fresh); save(); Push.later(); closeSheet(); go('agenda'); toast(`${fresh.length} agregadas a tu agenda`); });
  }

  // Lista de sesiones
  function sessionsSheet() {
    const cnt = {}; for (const t of [...talks, ...posters]) cnt[t.s] = (cnt[t.s] || 0) + 1;
    const codes = Object.keys(D.sessions).filter((c) => cnt[c]).sort((a, b) => { const k = (c) => (c.startsWith('AT') ? c.slice(2).split('.').map(Number) : [99, c === 'Plenaria' ? 0 : 1]); const [x, y] = [k(a), k(b)]; return x[0] - y[0] || x[1] - y[1]; });
    let html = '<h2 class="d-title">Sesiones</h2><p class="small">Toca una sesión para ver todas sus charlas y pósters.</p>', lastA = null;
    for (const c of codes) {
      const a = (D.sessions[c] || {}).a;
      if (a !== lastA) { html += `<h3 class="d-sess">${a ? `AT${a} · ${esc(D.areas[a])}` : 'Conferencias'}</h3>`; lastA = a; }
      html += `<button class="d-item sess" data-sess="${esc(c)}"><b>${esc(c)}</b><span>${esc(sessName(c))}</span><i>${cnt[c]}</i></button>`;
    }
    sheet(html, true);
    $$('[data-sess]', $('#sheet-in')).forEach((b) => b.addEventListener('click', () => openSession(b.dataset.sess)));
  }
  function openSession(c) {
    const sess = D.sessions[c] || {};
    const ts = talks.filter((t) => t.s === c).sort((a, b) => a.day.localeCompare(b.day) || a.start - b.start), ps = posters.filter((p) => p.s === c);
    let html = `<button class="link" id="back-sess">← Todas las sesiones</button><div class="d-meta">${chip(c)}<span>${esc(D.areas[sess.a] || '')}</span></div><h2 class="d-title">${esc(sess.n || c)}</h2>${sess.c ? `<p class="small">Coordina: ${esc(sess.c)}</p>` : ''}`;
    let d = '';
    for (const t of ts) { const k = `${dayName(t.day)} · ${t.short}`; if (k !== d) { html += `<h3 class="slot small">${esc(k)}</h3>`; d = k; } html += card(t); }
    if (ps.length) html += `<h3 class="slot small">Pósters</h3>` + ps.map((p) => card(p)).join('');
    sheet(html, true);
    $('#back-sess').addEventListener('click', sessionsSheet);
  }

  // Pósters
  function postersView() {
    const n = now();
    if (!st.pday) st.pday = n.date >= '2026-12-14' && n.date <= '2026-12-18' ? n.day : '14';
    view.innerHTML = `<div class="sticky">
      <label class="search"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input id="pq" type="search" placeholder="Tema, autor, título o número" value="${esc(st.pq || '')}" autocomplete="off"></label>
      <div class="days">${DAYS.map(([d, s]) => `<button data-day="${d}" class="${st.pday === d ? 'on' : ''}"><small>${s}</small>${d}</button>`).join('')}</div>
      <div class="filters"><select id="f-zone" aria-label="Zona"><option value="">Todas las zonas</option>${D.zones.map((z) => `<option ${st.pzone === z ? 'selected' : ''}>${esc(z)}</option>`).join('')}</select>
      <select id="f-parea" aria-label="Área temática"><option value="">Todas las áreas</option>${Object.entries(D.areas).map(([k, v]) => `<option value="${k}" ${String(st.parea || '') === k ? 'selected' : ''}>AT${k} · ${esc(v)}</option>`).join('')}</select></div></div>
      <p class="note">Sesiones de pósters de lunes a jueves, 16:00–17:30, con cervezas, kombuchas y sándwiches. Cada póster se expone dos días.</p>
      <div id="list"></div>`;
    const draw = () => {
      const q = norm(st.pq || '').trim();
      const list = posters.filter((p) => (q ? q.split(/\s+/).every((w) => p.q.includes(w)) : p.days.includes(st.pday)) && (!st.pzone || p.zone === st.pzone) && (!st.parea || p.area === +st.parea));
      $$('.days button').forEach((b) => b.classList.toggle('on', !q && b.dataset.day === st.pday));
      let html = `<p class="count">${list.length} pósters${q ? ' en toda la semana' : ` · ${dayName(st.pday)}`}</p>`, last = '';
      for (const p of list) { const k = `${p.s} · ${sessName(p.s)}`; if (k !== last) { html += `<h2 class="slot small">${chip(p.s)} ${esc(sessName(p.s))}</h2>`; last = k; } html += card(p, { q: q.split(/\s+/)[0] }); }
      $('#list').innerHTML = list.length ? html : `<p class="empty">${st.pday === '18' && !q ? 'El viernes no hay sesión de pósters.' : 'No encontré pósters con ese filtro.'}</p>`;
      bindCards($('#list'));
    };
    $('#pq').addEventListener('input', (e) => { st.pq = e.target.value; save(); draw(); });
    $$('.days button').forEach((b) => b.addEventListener('click', () => { st.pday = b.dataset.day; st.pq = ''; $('#pq').value = ''; save(); draw(); }));
    $('#f-zone').addEventListener('change', (e) => { st.pzone = e.target.value; save(); draw(); });
    $('#f-parea').addEventListener('change', (e) => { st.parea = e.target.value; save(); draw(); });
    draw();
  }

  // Mapa y más
  const IMGS = [['Mapa general del campus', ['p132'], 'Edificios numerados: 1 Pugín (Hugo Campos), 2 DAE (Paraninfo), 3 Aula Magna, 4 Medicina, 5 Pabellón Docente, 7 Nahmias.'], ['Mapas de las zonas de pósters', ['p133', 'p134', 'p135', 'p136'], 'Carpas del Edificio Pugín y pisos del DAE.'], ['Conferencias plenarias', ['p8', 'p9', 'p10', 'p11'], 'Aula Magna, 08:30 y 17:45.'], ['Conferencias especiales', ['p12'], 'Horarios y salas de cada una.'], ['Horario de cada jornada', ['p13'], 'Plenarias, sesiones, café, almuerzo y pósters.'], ['Reuniones, excursiones y cursos', ['p124', 'p125'], ''], ['Actividades sociales y culturales', ['p126', 'p127', 'p128'], 'Exposiciones, documental, cena, fútbol, corrida y recorridos.']];
  function mas() {
    view.innerHTML = `<h2 class="sec">Mapa y más</h2><button class="row" id="open-map"><div class="row-ic"><svg viewBox="0 0 24 24"><path d="M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6 9 4zM9 4v14M15 6v14"/></svg></div><div><b>Cómo llegar a cada edificio</b><span>Mapa del campus con rutas a pie, desde un edificio o desde tu ubicación.</span></div></button>${IMGS.map(([t, imgs, d], i) => `<button class="row" data-img="${i}"><img src="img/${imgs[0]}.webp" alt="" loading="lazy"><div><b>${esc(t)}</b>${d ? `<span>${esc(d)}</span>` : ''}</div></button>`).join('')}
      <h2 class="sec">Actividades, reuniones y ceremonias</h2>${ALLDAYS.map(([d]) => { const l = acts.filter((a) => a.day === d); return l.length ? `<h3 class="slot small">${dayName(d)}</h3>${l.map((a) => card(a)).join('')}` : ''; }).join('')}
      <h2 class="sec">Salas de las charlas</h2><div class="rooms">${D.rooms.map((r) => `<div><b>${esc((ROOM[r] || [r])[0])}</b><span>${esc(r)} · edificio ${(ROOM[r] || [])[1]}</span></div>`).join('')}</div>
      <button class="row" id="see-news"><div><b>Novedades</b><span>Lo que ha cambiado en la app</span></div></button>
      <p class="note">Programa tomado del documento oficial del XVII Congreso Geológico Chileno. Si ves un error, avisa a quien te compartió la app. Hecha por matinavea-lab; no es una app oficial del congreso.</p>`;
    $$('[data-img]').forEach((b) => b.addEventListener('click', () => { const [t, imgs] = IMGS[+b.dataset.img]; openImages(t, imgs); }));
    bindCards();
    $('#open-map').addEventListener('click', () => window.CGRoute && CGRoute.open({ from: defFrom(), picking: true }));
    $('#see-news').addEventListener('click', () => window.showNews && window.showNews({ all: true }));
  }

  // ---------- cómo llegar ----------
  // charla anterior de mi agenda el mismo día (para saber desde dónde parto)
  function prevFor(x) {
    const n = now(), day = x ? (x.kind === 'talk' ? x.day : (x.days.includes(n.day) ? n.day : x.days[0])) : n.day, start = x && x.kind === 'talk' ? x.start : x ? 960 : n.min + 1;
    const p = st.stars.map((id) => byId[id]).filter((t) => t && t.kind === 'talk' && t.day === day && t.start < start && (!x || t.id !== x.id)).sort((a, b) => b.start - a.start)[0];
    return p && p.bld ? { b: p.bld, short: p.short } : null;
  }
  function defFrom() { try { const f = localStorage.getItem('cgch-from'); return f === 'gps' ? 'gps' : f ? +f : null; } catch (e) { return null; } }
  function goRoute(x) {
    if (!window.CGRoute) return;
    const prev = prevFor(x);
    CGRoute.open({ to: x.bld, title: x.kind === 'talk' ? x.short : x.zone.replace('Edificio ', ''), prev: prev && prev.b !== x.bld ? prev : null, from: prev && prev.b !== x.bld ? prev.b : defFrom() });
  }

  // ---------- detalle ----------
  function openItem(id) {
    const x = byId[id]; if (!x) return;
    const sess = D.sessions[x.s] || {};
    const same = x.act ? acts.filter((t) => t.day === x.day) : x.kind === 'talk' ? talks.filter((t) => t.s === x.s) : posters.filter((p) => p.s === x.s);
    const c = x.kind === 'talk' ? clashes(x) : [];
    sheet(`<div class="d-meta">${chip(x.s)}<span>${esc(D.areas[sess.a] || '')}</span></div>
      <h2 class="d-title">${esc(x.ti)}</h2>
      <p class="d-when">${x.kind === 'talk' ? `<b>${dayName(x.day)} · ${x.time}–${hm(x.end)}</b><br>${esc(x.room)}${x.bld && x.bld < 11 ? ` · edificio ${x.bld} del mapa` : ''}` : `<b>Póster ${esc(x.n)}</b><br>${x.days.map(dayName).join(' y ')}, 16:00–17:30<br>${esc(x.zone)}`}</p>
      ${c.length ? `<p class="warn">Choca con: ${c.map((y) => `${esc(y.time)} ${esc(y.short)} — ${esc(y.ti.slice(0, 60))}…`).join('<br>')}</p>` : ''}
      <p class="d-au">${esc(x.au)}</p>
      <label class="notes"><span>Mis notas</span><textarea id="d-note" rows="3" placeholder="Ideas, preguntas, referencias…">${esc(note(x.id))}</textarea></label>
      <div class="d-acts"><button class="btn ${starred(x.id) ? 'on' : ''}" id="d-star">${starred(x.id) ? '★ En mi agenda' : '☆ Agregar a mi agenda'}</button>${x.bld ? `<button class="btn ghost" id="d-go">${x.act ? 'Cómo llegar' : x.kind === 'talk' ? 'Ir a la sala' : 'Ir a los pósters'}</button>` : ''}<button class="btn ghost" id="d-share">Compartir</button></div>
      <h3 class="d-sess">${x.act ? `Más actividades del ${esc(dayName(x.day).toLowerCase())}` : `${esc(x.s)} · ${esc(sess.n || '')}`}</h3>${sess.c ? `<p class="small">Coordina: ${esc(sess.c)}</p>` : ''}
      <div class="d-list">${same.map((y) => `<button class="d-item ${y.id === x.id ? 'cur' : ''}" data-open="${y.id}"><b>${y.kind === 'talk' ? `${dayShort(y.day)} ${y.time}` : esc(y.n.split('-')[1])}</b><span>${esc(y.ti)}</span>${starred(y.id) ? '<i>★</i>' : ''}</button>`).join('')}</div>`);
    $('#d-star').addEventListener('click', () => { toggleStar(x.id); openItem(x.id); });
    if ($('#d-go')) $('#d-go').addEventListener('click', () => goRoute(x));
    $('#d-note').addEventListener('input', (e) => { st.notes = st.notes || {}; st.notes[x.id] = e.target.value; if (!e.target.value) delete st.notes[x.id]; save(); });
    $('#d-share').addEventListener('click', () => shareText(`${x.ti}\n${x.kind === 'talk' ? `${dayName(x.day)} ${x.time} · ${x.room}` : `Póster ${x.n} · ${x.days.map(dayName).join(' y ')} · ${x.zone}`}\n\nPrograma del congreso: ${LINK}`));
    $$('.d-item', $('#sheet-in')).forEach((b) => b.addEventListener('click', () => openItem(b.dataset.open)));
  }
  function openImages(title, imgs) {
    sheet(`<h2 class="d-title">${esc(title)}</h2><p class="small">Toca una imagen para verla más grande; luego desliza para recorrerla.</p>${imgs.map((i) => `<div class="zoom"><img src="img/${i}.webp" alt="${esc(title)}"></div>`).join('')}`, true);
    $$('.zoom', $('#sheet-in')).forEach((z) => z.addEventListener('click', () => z.classList.toggle('big')));
  }
  function sheet(html, wide) {
    const s = $('#sheet'), inn = $('#sheet-in');
    inn.className = 'sheet-in' + (wide ? ' wide' : '');
    inn.innerHTML = `<div class="grab"></div><button class="x" aria-label="Cerrar">×</button>${html}`;
    s.hidden = false; inn.scrollTop = 0; document.body.style.overflow = 'hidden';
    $('.x', inn).addEventListener('click', closeSheet);
    bindCards(inn);
  }
  function closeSheet() { $('#sheet').hidden = true; document.body.style.overflow = ''; if (st.tab !== 'programa' && st.tab !== 'posters') render(); }
  $('#sheet').addEventListener('click', (e) => { if (e.target.id === 'sheet') closeSheet(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#sheet').hidden) closeSheet(); });

  // ---------- utilidades ----------
  let tt; function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2600); }
  async function shareText(text) {
    if (navigator.share) { try { await navigator.share({ text }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    location.href = 'https://wa.me/?text=' + encodeURIComponent(text);
  }
  $('#share').addEventListener('click', () => shareText(`El programa del XVII Congreso Geológico Chileno en el teléfono: busca charlas y pósters por tema, autor o sala, arma tu agenda y mira qué pasa en cada sala ahora.\n${LINK}\n(Se instala con Compartir → Agregar a inicio)`));
  function go(tab) { st.tab = tab; save(); window.scrollTo(0, 0); render(); }
  $$('.tabs button').forEach((b) => b.addEventListener('click', () => go(b.dataset.tab)));
  // refrescar "Ahora" cada minuto
  setInterval(() => { if (st.tab === 'ahora' && $('#sheet').hidden) render(); }, 60000);
  render();
  if (window.showNews) window.showNews();
  Push.later(2000);
  // si llegó desde Conference, mostrar la flecha para volver a la lista
  try { if (new URLSearchParams(location.search).has('desde')) { sessionStorage.setItem('cgch-conf', '1'); localStorage.setItem('cgch-conf', '1'); history.replaceState(null, '', location.pathname + location.search.replace(/[?&]desde=[^&]*/, '').replace(/^&/, '?')); } if (localStorage.getItem('cgch-conf')) $('#to-conf').hidden = false; } catch (e) {}
  const agp = new URLSearchParams(location.search).get('ag'); if (agp) { history.replaceState(null, '', location.pathname); setTimeout(() => importAgenda(agp), 300); }
  const ab = new URLSearchParams(location.search).get('abrir'); if (ab && byId[ab]) { openItem(ab); history.replaceState(null, '', location.pathname); }
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', (e) => { const u = e.data && e.data.open; if (u) { const id = new URL(u, location.href).searchParams.get('abrir'); if (id && byId[id]) openItem(id); } });
  if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
})();
