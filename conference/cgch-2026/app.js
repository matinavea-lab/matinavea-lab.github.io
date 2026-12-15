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
  const LINK = 'https://matinavea-lab.github.io/conference/cgch-2026/';
  // idioma de la interfaz (el programa se muestra tal como se publicó)
  const EN = (() => { try { return localStorage.getItem('conf-lang') === 'en'; } catch (e) { return false; } })();
  const L = (es, en) => (EN ? en : es);
  const plural = (n, es1, esN, en1, enN) => `${n} ${n === 1 ? L(es1, en1) : L(esN, enN)}`;
  document.documentElement.lang = EN ? 'en' : 'es';

  // ---------- datos ----------
  const DAYS = EN ? [['14', 'Mon', 'Monday 14'], ['15', 'Tue', 'Tuesday 15'], ['16', 'Wed', 'Wednesday 16'], ['17', 'Thu', 'Thursday 17'], ['18', 'Fri', 'Friday 18']] : [['14', 'Lun', 'Lunes 14'], ['15', 'Mar', 'Martes 15'], ['16', 'Mié', 'Miércoles 16'], ['17', 'Jue', 'Jueves 17'], ['18', 'Vie', 'Viernes 18']];
  const ALLDAYS = [EN ? ['13', 'Sun', 'Sunday 13'] : ['13', 'Dom', 'Domingo 13'], ...DAYS];
  const dayName = (d) => (ALLDAYS.find((x) => x[0] === d) || [d, d, d])[2];
  const dayShort = (d) => (ALLDAYS.find((x) => x[0] === d) || [d, d])[1];
  // sala → nombre corto y número del edificio en el mapa general
  const ROOM = {
    'Auditorio Esteban Rodríguez Cairo (Medicina)': ['Medicina', 4], 'Auditorio Hugo Campos (Ciencias)': ['Hugo Campos', 1], 'Auditorio Nahmias 2': ['Nahmias 2', 7], 'Auditorio Nahmias 3': ['Nahmias 3', 7],
    'Auditorio Nahmias 4': ['Nahmias 4', 7], 'Auditorio Paraninfo DAE': ['Paraninfo DAE', 2], 'Aula Magna': ['Aula Magna', 3], 'Pabellón Docente 1': ['PD1', 5], 'Pabellón Docente 2': ['PD2', 5], 'Pabellón Docente 3': ['PD3', 5],
  };
  const ZONE_MAP = { 'DAE - Piso inferior': 2, 'DAE - Piso superior': 2, 'Edificio Pugín - Carpa grande': 1, 'Edificio Pugín - Carpa pequeña': 1 };
  const AREA_COL = { 1: '#F29A7C', 2: '#7DBBEA', 3: '#E6C36A', 4: '#D9A36E', 5: '#77CFD8', 6: '#CDB089', 7: '#B2A6EE', 8: '#F38A80', 9: '#7ACFA4' };
  const UPD = D.upd || {};
  const allTalks = D.talks.map((t, i) => {
    const [s, day, time, r, ti, au, dur, ar] = t, sess = D.sessions[s] || {}, room = D.rooms[r];
    const [h, m] = time.split(':').map(Number);
    return { id: 't' + i, kind: 'talk', s, area: ar || sess.a || +s.slice(2, 3), day, time, start: h * 60 + m, end: h * 60 + m + (dur || 20), room, short: (ROOM[room] || [room])[0], bld: (ROOM[room] || [])[1], ti, au, upd: UPD['t' + i], q: norm([ti, au, s, sess.n, room, s === 'Plenaria' ? 'plenaria conferencia' : s === 'Especial' ? 'conferencia especial' : ''].join(' ')) };
  });
  // charlas que el programa actualizado ya no trae: siguen en la agenda (avisando), pero no en las listas
  const talks = allTalks.filter((t) => !(t.upd && (t.upd.k === 'gone' || t.upd.k === 'dup')));
  // actividades sociales, reuniones y ceremonias (se tratan como charlas con lugar propio)
  const acts = (D.acts || []).map((a, i) => {
    const [s, day, time, dur, ti, place, b, desc] = a, [h, m] = time.split(':').map(Number);
    return { id: 'a' + i, kind: 'talk', act: true, s, day, time, start: h * 60 + m, end: h * 60 + m + dur, room: place, short: place.split(/[,(]/)[0].replace(/^A bordo del /, '').trim(), bld: b || null, ti, au: desc, upd: (D.actUpd || {})[ti] && Object.assign({ k: 'moved' }, D.actUpd[ti]), q: norm([ti, place, s, desc].join(' ')) };
  });
  const posters = D.posters.map((p, i) => {
    const [s, n, days, z, ti, au] = p, sess = D.sessions[s] || {};
    return { id: 'p' + i, kind: 'poster', s, area: sess.a || +s.slice(2, 3), n, days, zone: D.zones[z], bld: ZONE_MAP[D.zones[z]], ti, au, q: norm([ti, au, s, n, sess.n].join(' ')) };
  });
  const byId = Object.fromEntries([...allTalks, ...posters, ...acts].map((x) => [x.id, x]));
  const sessName = (s) => (D.sessions[s] || {}).n || s;
  const authorsShort = (au) => { const a = au.split(';').map((x) => x.trim()).filter(Boolean); return a.length > 3 ? `${a.slice(0, 3).join('; ')} ${L('y', 'and')} ${a.length - 3} ${L('más', 'more')}` : a.join('; '); };
  const hm = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

  // ---------- estado guardado ----------
  const K = 'cgch26';
  let st; try { st = JSON.parse(localStorage.getItem(K) || '{}'); } catch (e) { st = {}; }
  st = Object.assign({ stars: [], day: '', area: '', room: '', q: '', pday: '', pzone: '', tab: 'ahora' }, st);
  // la misma charla estaba dos veces: pasar la estrella y las notas a la que quedó
  for (const [a, b] of Object.entries(D.alias || {})) { if (st.stars.includes(a)) st.stars = [...new Set(st.stars.map((x) => (x === a ? b : x)))]; if (st.notes && st.notes[a]) { st.notes[b] = st.notes[b] || st.notes[a]; delete st.notes[a]; } }
  try { localStorage.setItem(K, JSON.stringify(st)); } catch (e) {}
  const save = () => { try { localStorage.setItem(K, JSON.stringify(st)); } catch (e) {} };
  const starred = (id) => st.stars.includes(id);
  const note = (id) => (st.notes && st.notes[id]) || '';
  function toggleStar(id) {
    st.stars = starred(id) ? st.stars.filter((x) => x !== id) : st.stars.concat(id); save();
    $$(`[data-star="${id}"]`).forEach((b) => { b.classList.toggle('on', starred(id)); b.setAttribute('aria-pressed', starred(id)); });
    if (st.tab === 'agenda') render();
    Push.later();
    const it = byId[id]; if (starred(id) && it.kind === 'talk') { const c = clashes(it); toast(c.length ? L(`Agregada · choca con ${plural(c.length, 'otra charla', 'otras charlas')} de tu agenda`, `Added · overlaps ${plural(c.length, '', '', 'other talk', 'other talks')} in your agenda`) : L('Agregada a tu agenda', 'Added to your agenda')); }
  }
  const isGone = (x) => !!(x && x.upd && (x.upd.k === 'gone' || x.upd.k === 'dup'));
  const clashes = (t) => st.stars.map((id) => byId[id]).filter((x) => x && !isGone(x) && x.kind === 'talk' && x.id !== t.id && x.day === t.day && x.start < t.end && t.start < x.end);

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
        const x = byId[id]; if (!x || isGone(x)) continue;
        if (x.kind === 'talk') out.push({ at: at(x.day, x.start - lead), title: `${L('En', 'In')} ${lead} min · ${x.short}${x.bld && x.bld < 11 ? ` (${L('edificio', 'building')} ${x.bld})` : ''}`, body: x.ti, tag: 'cgch-' + x.id });
        else for (const d of x.days) out.push({ at: at(d, 960 - lead), title: `${L('Pósters en', 'Posters in')} ${lead} min · ${x.zone.replace('Edificio ', '')}`, body: `${L('Póster', 'Poster')} ${x.n}: ${x.ti}`, tag: 'cgch-' + x.id });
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
      if (!supported()) { toast(isIOS && !standalone() ? L('En iPhone, primero agrega la app a tu pantalla de inicio (Compartir → Agregar a inicio) y ábrela desde ahí', 'On iPhone, first add the app to your Home Screen (Share → Add to Home Screen) and open it from there') : L('Este navegador no permite avisos', 'This browser does not support notifications')); return; }
      if ((await Notification.requestPermission()) !== 'granted') { toast(L('Sin permiso de notificaciones no puedo avisarte', 'Without notification permission I cannot remind you')); return; }
      try { st.push = true; save(); const n = await send(items()); toast(n ? L(`Listo: ${plural(n, 'aviso programado', 'avisos programados')}`, `Done: ${plural(n, '', '', 'reminder scheduled', 'reminders scheduled')}`) : L('Avisos activados; marca charlas con ★', 'Reminders on; star some talks with ★')); }
      catch (e) { st.push = false; save(); toast(L('No se pudieron activar los avisos. Revisa tu conexión.', 'Could not turn on reminders. Check your connection.')); }
      render();
    }
    async function disable() {
      try { if (supported()) { const reg = await navigator.serviceWorker.ready; const s = await reg.pushManager.getSubscription(); if (s) { await send([]); await s.unsubscribe(); } } } catch (e) {}
      st.push = false; save(); toast(L('Avisos desactivados', 'Reminders off')); render();
    }
    function box() {
      const T = L('Avisos antes de cada charla', 'Reminders before each talk');
      if (isIOS && !standalone()) return `<div class="push ios"><div><b>${T}</b><span>${L('En iPhone solo funcionan con la app en tu pantalla de inicio: toca <b>Compartir</b> (el cuadrado con flecha) → <b>Agregar a inicio</b>, y abre la app desde ese ícono. Ahí podrás activarlos.', 'On iPhone they only work with the app on your Home Screen: tap <b>Share</b> (the square with an arrow) → <b>Add to Home Screen</b>, then open the app from that icon to turn them on.')}</span></div></div>`;
      const n = on() ? items().length : 0;
      return `<div class="push"><div><b>${T}</b><span>${on() ? `${plural(n, 'aviso', 'avisos', 'reminder', 'reminders')} · <select id="push-lead" aria-label="${L('Minutos de anticipación', 'Minutes before')}">${[5, 10, 15].map((m) => `<option value="${m}" ${(st.lead || 10) === m ? 'selected' : ''}>${m} ${L('min antes', 'min before')}</option>`).join('')}</select>` : L('Te llega una notificación aunque tengas la app cerrada.', 'You get a notification even with the app closed.')}</span></div><div class="push-b">${on() ? `<button class="btn" id="push-test">${L('Probar', 'Test')}</button>` : ''}<button class="btn ${on() ? 'ghost' : ''}" id="push-tg">${on() ? L('Desactivar', 'Turn off') : L('Activar', 'Turn on')}</button></div></div>`;
    }
    function bind() {
      const b = $('#push-tg'); if (b) b.addEventListener('click', () => (on() ? disable() : enable()));
      const t = $('#push-test'); if (t) t.addEventListener('click', async () => {
        try { await send(items().concat([{ at: new Date(Date.now() + 65000).toISOString(), title: L('Prueba de aviso', 'Test reminder'), body: L('Si ves esto, los avisos funcionan. Así te llegarán antes de cada charla.', 'If you see this, reminders work. This is how they will arrive before each talk.'), tag: 'cgch-test' }])); toast(L('Listo: el aviso de prueba llega en 1 a 2 minutos, aunque cierres la app', 'Done: the test reminder arrives in 1–2 minutes, even if you close the app')); }
        catch (e) { toast(L('No se pudo programar la prueba. Revisa tu conexión.', 'Could not schedule the test. Check your connection.')); }
      });
      const l = $('#push-lead'); if (l) l.addEventListener('change', () => { st.lead = +l.value; save(); later(200); toast(L(`Te aviso ${st.lead} min antes`, `Reminding you ${st.lead} min before`)); });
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
  const SLOTS = EN ? [[510, 570, 'Plenary lecture', 'Aula Magna'], [570, 600, 'Move to rooms', ''], [600, 680, 'Oral sessions', ''], [680, 720, 'Coffee break', 'Pugín and Nahmias buildings'], [720, 780, 'Oral sessions', ''], [780, 870, 'Lunch', ''], [870, 950, 'Oral sessions', ''], [960, 1050, 'Poster sessions', 'Tents and DAE'], [1065, 1125, 'Plenary lecture', 'Aula Magna']]
    : [[510, 570, 'Conferencia plenaria', 'Aula Magna'], [570, 600, 'Traslado a salas', ''], [600, 680, 'Sesiones orales', ''], [680, 720, 'Pausa café', 'Edificios Pugín y Nahmias'], [720, 780, 'Sesiones orales', ''], [780, 870, 'Almuerzo', ''], [870, 950, 'Sesiones orales', ''], [960, 1050, 'Sesiones de pósters', 'Carpas y DAE'], [1065, 1125, 'Conferencia plenaria', 'Aula Magna']];

  // ---------- piezas ----------
  const chip = (s) => { const c = AREA_COL[(D.sessions[s] || {}).a || +s.slice(2, 3)]; return `<span class="code" ${c ? `style="--c:${c}"` : ''}>${esc(s)}</span>`; };
  const star = (id) => `<button class="star ${starred(id) ? 'on' : ''}" data-star="${id}" aria-pressed="${starred(id)}" aria-label="${L('Agregar a mi agenda', 'Add to my agenda')}"><svg viewBox="0 0 24 24"><path d="M12 3.8l2.5 5.1 5.6.8-4 4 .9 5.6-5-2.7-5 2.7.9-5.6-4-4 5.6-.8z"/></svg></button>`;
  const mark = (text, q) => { const t = esc(text); if (!q || q.length < 2) return t; const n = norm(text), i = n.indexOf(q); return i < 0 ? t : `${esc(text.slice(0, i))}<mark>${esc(text.slice(i, i + q.length))}</mark>${esc(text.slice(i + q.length))}`; };
  // símbolo de charla cambiada por el programa actualizado
  const UPD_TXT = { moved: L('Cambió de horario o sala en el programa actualizado', 'Time or room changed in the updated program'), new: L('Nueva en el programa actualizado', 'New in the updated program'), gone: L('Ya no aparece en el programa actualizado', 'No longer in the updated program'), dup: L('Estaba repetida; quedó una sola', 'Was listed twice; merged') };
  const updBadge = (x) => (x.upd ? `<span class="upd ${x.upd.k}" title="${UPD_TXT[x.upd.k]}" aria-label="${UPD_TXT[x.upd.k]}">${x.upd.k === 'gone' || x.upd.k === 'dup' ? '✕' : x.upd.k === 'new' ? '✦' : '↻'}</span>` : '');
  const updLine = (x) => x.upd ? `<p class="upd-line ${x.upd.k}"><b>${updBadge(x)} ${UPD_TXT[x.upd.k]}</b>${x.upd.es ? ` · ${esc(L(x.upd.es, x.upd.en))}` : ''}<br><small>${x.upd.src ? esc(L(x.upd.src, x.upd.srcEn || x.upd.src)) : `${L('Programa publicado el', 'Program published on')} ${esc(D.updAt || '')}`}</small></p>` : '';
  function card(x, opt = {}) {
    const q = opt.q || '';
    const clash = x.kind === 'talk' && opt.agenda && clashes(x).length;
    const gone = x.upd && (x.upd.k === 'gone' || x.upd.k === 'dup');
    return `<article class="card ${clash ? 'clash' : ''} ${gone ? 'gone' : ''}" data-open="${x.id}">
      <div class="meta">${x.kind === 'talk' ? `<b class="time">${x.time}</b><span class="where">${esc(x.short)}</span>` : `<b class="time">${esc(x.n.split('-')[1])}</b><span class="where">${esc(x.zone.replace('Edificio ', ''))}</span>`}${chip(x.s)}${updBadge(x)}</div>
      <h3>${mark(x.ti, q)}</h3>
      ${x.act ? `<p class="au">${esc(x.room)}</p>` : `<p class="au">${mark(authorsShort(x.au), q)}</p>`}
      ${note(x.id) ? `<p class="has-note">${L('Nota', 'Note')}: ${esc(note(x.id).slice(0, 90))}${note(x.id).length > 90 ? '…' : ''}</p>` : ''}
      ${clash ? `<p class="warn">${L('Choca con otra charla de tu agenda', 'Overlaps another talk in your agenda')}</p>` : ''}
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
      html += `<section class="hero"><p class="eyebrow">${sun ? L('Hoy', 'Today') : n.date < '2026-12-13' ? L('Muy pronto', 'Coming soon') : ''}</p><h1>${sun ? L('Hoy empieza el congreso', 'The congress starts today') : L('El congreso parte el domingo 13', 'The congress starts on Sunday 13')}</h1>
        <p>${L('Acreditación desde las 14:00 y ceremonia inaugural a las 17:00 en el Centro de Ferias del Parque Saval. Las charlas parten el lunes 14 a las 08:30 con la primera conferencia plenaria.', 'Registration from 14:00 and opening ceremony at 17:00 at the Centro de Ferias, Parque Saval. Talks start on Monday 14 at 08:30 with the first plenary lecture.')}</p>
        <p class="hint">${L('Mientras, marca con <b>★</b> las charlas y pósters que no te quieres perder. Quedan en <b>Mi agenda</b>, aunque no tengas señal.', 'Meanwhile, star <b>★</b> the talks and posters you do not want to miss. They stay in <b>My agenda</b>, even offline.')}</p></section>`;
      html += nextForMe('14', 0);
    } else if (!inCongress) {
      html += `<section class="hero"><h1>${L('El congreso terminó', 'The congress is over')}</h1><p>${L('Gracias por usarla. Tu agenda y tus notas siguen guardadas en este teléfono.', 'Thanks for using it. Your agenda and notes are still saved on this phone.')}</p></section>`;
    } else {
      const slot = SLOTS.find((s) => n.min >= s[0] && n.min < s[1]);
      html += `<section class="hero now"><p class="eyebrow">${dayName(n.day)} · ${hm(n.min)}</p><h1>${slot ? esc(slot[2]) : n.min < 510 ? L('Antes de la primera plenaria', 'Before the first plenary') : L('Fin de las actividades del día', 'Activities are over for today')}</h1>${slot && slot[3] ? `<p>${esc(slot[3])}</p>` : ''}</section>`;
      html += nextForMe(n.day, n.min);
      const rooms = D.rooms.map((r) => {
        const list = talks.filter((t) => t.day === n.day && t.room === r).sort((a, b) => a.start - b.start);
        const cur = list.find((t) => n.min >= t.start && n.min < t.end), nx = list.find((t) => t.start >= (cur ? cur.end : n.min));
        return { r, cur, nx };
      }).filter((x) => x.cur || x.nx);
      html += `<h2 class="sec">${L('En cada sala', 'In each room')}</h2>`;
      html += rooms.length ? rooms.map(({ r, cur, nx }) => `<section class="room"><header><b>${esc((ROOM[r] || [r])[0])}</b><button class="link" data-route="${(ROOM[r] || [])[1]}" data-rname="${esc((ROOM[r] || [r])[0])}">${L('Cómo llegar · edificio', 'Directions · building')} ${(ROOM[r] || [])[1] || '–'}</button></header>
          ${cur ? `<div class="live" data-open="${cur.id}"><span class="dot"></span><div><small>${L('Ahora', 'Now')} · ${cur.time}</small><p>${esc(cur.ti)}</p><small>${esc(authorsShort(cur.au))}</small></div>${star(cur.id)}</div>` : ''}
          ${nx ? `<div class="next" data-open="${nx.id}"><div><small>${L('A continuación', 'Up next')} · ${nx.time}</small><p>${esc(nx.ti)}</p></div>${star(nx.id)}</div>` : ''}</section>`).join('') : `<p class="empty">${L('No quedan charlas orales hoy.', 'No more oral talks today.')}</p>`;
    }
    view.innerHTML = html; bindCards();
    $$('[data-route]').forEach((b) => b.addEventListener('click', () => window.CGRoute && CGRoute.open({ to: +b.dataset.route, title: b.dataset.rname, prev: prevFor(null), from: defFrom() })));
  }
  function nextForMe(day, min) {
    const mine = st.stars.map((id) => byId[id]).filter((x) => x && x.kind === 'talk' && (x.day > day || (x.day === day && x.end > min))).sort((a, b) => a.day.localeCompare(b.day) || a.start - b.start).slice(0, 3);
    if (!mine.length) return '';
    return `<h2 class="sec">${L('Lo próximo de tu agenda', 'Next in your agenda')}</h2>${mine.map((x) => card(x, { agenda: true }).replace('<b class="time">', `<b class="time">${x.day !== day ? dayShort(x.day) + ' ' : ''}`)).join('')}`;
  }

  // Programa de charlas
  function programa() {
    const n = now();
    if (!st.day) st.day = n.date >= '2026-12-14' && n.date <= '2026-12-18' ? n.day : '14';
    const areas = Object.entries(D.areas);
    view.innerHTML = `<div class="sticky">
      <label class="search"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input id="q" type="search" placeholder="${L('Tema, autor, título o sesión', 'Topic, author, title or session')}" value="${esc(st.q)}" autocomplete="off"></label>
      <div class="days" role="tablist">${DAYS.map(([d, s]) => `<button data-day="${d}" class="${st.day === d && !st.q ? 'on' : ''}"><small>${s}</small>${d}</button>`).join('')}</div>
      <div class="filters"><select id="f-area" aria-label="${L('Área temática', 'Theme')}"><option value="">${L('Todas las áreas', 'All themes')}</option>${areas.map(([k, v]) => `<option value="${k}" ${String(st.area) === k ? 'selected' : ''}>AT${k} · ${esc(v)}</option>`).join('')}</select>
      <select id="f-room" aria-label="${L('Sala', 'Room')}"><option value="">${L('Todas las salas', 'All rooms')}</option>${D.rooms.map((r) => `<option ${st.room === r ? 'selected' : ''} value="${esc(r)}">${esc((ROOM[r] || [r])[0])}</option>`).join('')}</select></div></div>
      <div id="list"></div>`;
    const draw = () => {
      const q = norm(st.q).trim();
      let list = talks.filter((t) => (q ? q.split(/\s+/).every((w) => t.q.includes(w)) : t.day === st.day) && (!st.area || t.area === +st.area) && (!st.room || t.room === st.room));
      list.sort((a, b) => a.day.localeCompare(b.day) || a.start - b.start || a.short.localeCompare(b.short));
      $$('.days button').forEach((b) => b.classList.toggle('on', !q && b.dataset.day === st.day));
      let html = q ? `<p class="count">${plural(list.length, 'charla', 'charlas', 'talk', 'talks')} ${L('en toda la semana', 'all week')}</p>` : `<p class="count">${plural(list.length, 'charla', 'charlas', 'talk', 'talks')} · ${dayName(st.day)}</p>`;
      let last = '';
      for (const t of list) {
        const k = (q ? dayName(t.day) + ' · ' : '') + t.time;
        if (k !== last) { html += `<h2 class="slot">${k}</h2>`; last = k; }
        html += card(t, { q: q.split(/\s+/)[0] });
      }
      const pl = `<div class="plen"><button class="link" id="see-sess">${L('Ver todas las sesiones', 'See all sessions')}</button></div>`;
      $('#list').innerHTML = pl + (list.length ? html : `<p class="empty">${L('No encontré charlas con ese filtro. Prueba con otra palabra o quita los filtros.', 'No talks match. Try another word or clear the filters.')}</p>`);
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
    if (!items.length) { view.innerHTML = `<section class="hero"><h1>${L('Tu agenda está vacía', 'Your agenda is empty')}</h1><p>${L('Toca la <b>★</b> en cualquier charla o póster y aparecerá aquí, ordenada por día y hora. Si dos charlas tuyas coinciden, te aviso.', 'Tap <b>★</b> on any talk or poster and it shows up here, sorted by day and time. If two of your talks overlap, you will see a warning.')}</p><button class="btn" id="go-prog">${L('Buscar charlas', 'Find talks')}</button></section>`; $('#go-prog').addEventListener('click', () => go('programa')); return; }
    const nT = items.filter((x) => x.kind === 'talk' && !x.act).length, nA = items.filter((x) => x.act).length, nP = items.length - nT - nA;
    let html = `<div class="agenda-head"><p class="count">${plural(nT, 'charla', 'charlas', 'talk', 'talks')}${nP ? ` · ${plural(nP, 'póster', 'pósters', 'poster', 'posters')}` : ''}${nA ? ` · ${plural(nA, 'actividad', 'actividades', 'activity', 'activities')}` : ''}</p><button class="link" id="share-ag">${L('Compartir mi agenda', 'Share my agenda')}</button></div>${Push.box()}`;
    // lo que ya terminó se va a "Anteriores" para que la lista parta por lo que viene
    const n = now(), POSTER_END = 1050;
    const over = (d, end) => { const dt = `2026-12-${d}`; return dt < n.date || (dt === n.date && end <= n.min); };
    const pastTalk = (x) => over(x.day, x.end), pastPosterDay = (d) => over(d, POSTER_END);
    const nPast = items.filter((x) => x.kind === 'talk' && pastTalk(x)).length + items.filter((x) => x.kind === 'poster' && x.days.every(pastPosterDay)).length;
    let v = st.agView === 'cal' ? 'cal' : st.agView === 'past' && nPast ? 'past' : 'list';
    html += `<div class="seg" role="tablist"><button data-v="list" class="${v === 'list' ? 'on' : ''}">${L('Próximas', 'Upcoming')}</button><button data-v="cal" class="${v === 'cal' ? 'on' : ''}">${L('Semana', 'Week')}</button>${nPast ? `<button data-v="past" class="${v === 'past' ? 'on' : ''}">${L('Anteriores', 'Past')} <span class="seg-n">${nPast}</span></button>` : ''}</div>`;
    const days = v === 'past' ? ALLDAYS.slice().reverse() : ALLDAYS;
    let shown = 0;
    if (v === 'cal') html += weekView(items);
    else for (const [d] of days) {
      const keep = (x) => (v === 'past' ? pastTalk(x) : !pastTalk(x));
      const ts = items.filter((x) => x.kind === 'talk' && x.day === d && keep(x)).sort((a, b) => a.start - b.start);
      const ps = items.filter((x) => x.kind === 'poster' && x.days.includes(d) && (v === 'past' ? x.days.filter((y) => !pastPosterDay(y)).length === 0 && x.days.filter(pastPosterDay).slice(-1)[0] === d : !pastPosterDay(d) && x.days.find((y) => !pastPosterDay(y)) === d));
      if (!ts.length && !ps.length) continue;
      shown++;
      html += `<h2 class="slot">${dayName(d)}</h2>` + ts.map((t, i) => card(t, { agenda: true }) + (ts[i + 1] && !isGone(t) && !isGone(ts[i + 1]) ? hop(t, ts[i + 1]) : '')).join('') + (ps.length ? `<p class="sub">${L('Pósters', 'Posters')} (16:00–17:30)</p>${ps.map((p) => card(p)).join('')}` : '');
    }
    if (v === 'list' && !shown) html += `<p class="empty">${L('Ya pasaron todas las charlas de tu agenda. Las encuentras en <b>Anteriores</b>.', 'All the talks in your agenda are over. Find them under <b>Past</b>.')}</p>`;
    if (st.notes && Object.values(st.notes).some(Boolean)) html += `<button class="btn ghost wide" id="copy-notes">${L('Compartir mis notas', 'Share my notes')}</button>`;
    view.innerHTML = html; bindCards();
    $('#share-ag').addEventListener('click', shareAgenda);
    if ($('#copy-notes')) $('#copy-notes').addEventListener('click', shareNotes);
    $$('.seg button').forEach((b) => b.addEventListener('click', () => { st.agView = b.dataset.v; save(); render(); }));
    $$('[data-pday]').forEach((b) => b.addEventListener('click', () => { const d = b.dataset.pday, ps = items.filter((x) => x.kind === 'poster' && x.days.includes(d)); sheet(`<h2 class="d-title">${L('Pósters', 'Posters')} · ${dayName(d)}</h2><p class="small">16:00–17:30</p>${ps.map((x) => card(x)).join('')}`, true); }));
    const cal = $('.cal-scroll'); if (cal) { const n = now(), col = cal.querySelector(`[data-cday="${n.day}"]`); if (col && n.date >= '2026-12-13' && n.date <= '2026-12-18') cal.scrollLeft = Math.max(0, col.offsetLeft - 44); }
  }
  // Traslado entre dos charlas seguidas de la agenda: tiempo a pie y botón al mapa
  function walkMin(a, b) {
    if (!a || !b || a === b || !window.CGRoute || !CGRoute.places[a] || !CGRoute.places[b]) return 0;
    const r = CGRoute.route(CGRoute.places[a].c, CGRoute.places[b].c);
    return r ? Math.max(1, Math.round(r.m / 75)) : 0;
  }
  function hop(a, b) {
    if (b.start - a.end > 150) return ''; // con más de 2 horas entre medio no hace falta
    const gap = b.start - a.end;
    if (gap < 0) return '';
    const gapTxt = gap ? L(`${gap} min entre charlas`, `${gap} min between talks`) : L('seguidas', 'back to back');
    if (a.room === b.room) return `<div class="hop same"><span>${L('Misma sala', 'Same room')} · ${gapTxt}</span></div>`;
    if (!a.bld || !b.bld) return `<div class="hop"><span>${L('Cambio a', 'Move to')} ${esc(b.short)} · ${gapTxt}</span></div>`;
    const w = a.bld === b.bld ? 1 : walkMin(a.bld, b.bld), late = w > gap;
    return `<div class="hop ${late ? 'late' : ''}"><span><b>${esc(a.short)} → ${esc(b.short)}</b>${a.bld === b.bld ? L(' · mismo edificio', ' · same building') : ''} · ${L(`~${w} min a pie`, `~${w} min walk`)} · ${gapTxt}${late ? L(` · llegarías ~${w - gap} min tarde`, ` · ~${w - gap} min late`) : ''}</span>${a.bld !== b.bld ? `<button class="link" data-hop="${a.id}|${b.id}">${L('Moverse', 'Go')} →</button>` : ''}</div>`;
  }
  document.addEventListener('click', (e) => {
    const h = e.target.closest('[data-hop]'); if (!h || !window.CGRoute) return;
    const [a, b] = h.dataset.hop.split('|').map((id) => byId[id]);
    CGRoute.open({ to: b.bld, from: a.bld, title: b.short, prev: { b: a.bld, short: a.short } });
  });

  // Vista semanal tipo calendario: una columna por día y bloques según la hora
  function weekView(items) {
    const talksMine = items.filter((x) => x.kind === 'talk' && !isGone(x)), postMine = items.filter((x) => x.kind === 'poster');
    const days = ALLDAYS.filter(([d]) => d !== '13' || talksMine.some((x) => x.day === '13'));
    const t0 = Math.min(480, ...talksMine.map((x) => Math.floor(x.start / 60) * 60)), t1 = Math.max(1140, ...talksMine.map((x) => Math.ceil(x.end / 60) * 60));
    const PX = 1.5, H = (t1 - t0) * PX, y = (m) => (m - t0) * PX;
    const n = now();
    let hours = ''; for (let m = t0; m <= t1; m += 60) hours += `<span style="top:${y(m)}px">${hm(m)}</span>`;
    let lines = ''; for (let m = t0; m <= t1; m += 60) lines += `<i style="top:${y(m)}px"></i>`;
    const cols = days.map(([d, sh]) => {
      const ev = talksMine.filter((x) => x.day === d).sort((a, b) => a.start - b.start || b.end - a.end);
      // carriles para charlas que se topan
      const lanes = [], pos = new Map();
      for (const x of ev) { let l = lanes.findIndex((end) => end <= x.start); if (l < 0) { l = lanes.length; lanes.push(0); } lanes[l] = x.end; pos.set(x.id, l); }
      const width = (x) => { let k = 1; for (const o of ev) if (o !== x && o.start < x.end && x.start < o.end) k = Math.max(k, pos.get(o.id) + 1, pos.get(x.id) + 1); return k; };
      let blocks = ev.map((x) => { const k = width(x), l = pos.get(x.id), h = Math.max(22, (x.end - x.start) * PX - 2), c = clashes(x).length; return `<button class="ev ${c ? 'clash' : ''} ${h < 40 ? 'tiny' : ''}" data-open="${x.id}" style="top:${y(x.start) + 1}px;height:${h}px;left:calc(${(l / k) * 100}% + 2px);width:calc(${100 / k}% - 4px);--c:${AREA_COL[x.area] || 'var(--primary)'}"><b>${x.time} · ${esc(x.short)}</b><span>${esc(x.ti)}</span></button>`; }).join('');
      const pc = postMine.filter((p) => p.days.includes(d)).length;
      if (pc) blocks += `<button class="ev poster" data-pday="${d}" style="top:${y(960) + 1}px;height:${90 * PX - 2}px;left:2px;width:calc(100% - 4px)"><b>16:00 · ${L('Pósters', 'Posters')}</b><span>${plural(pc, 'póster marcado', 'pósters marcados', 'starred poster', 'starred posters')}</span></button>`;
      const nowLine = n.day === d && n.date >= '2026-12-13' && n.date <= '2026-12-18' && n.min >= t0 && n.min <= t1 ? `<em class="nowl" style="top:${y(n.min)}px"></em>` : '';
      return `<div class="cal-day" data-cday="${d}"><div class="cal-h ${n.day === d && n.date <= '2026-12-18' && n.date >= '2026-12-13' ? 'today' : ''}"><small>${sh}</small>${d}</div><div class="cal-body" style="height:${H}px">${lines}${blocks}${nowLine}</div></div>`;
    }).join('');
    return `<div class="cal-scroll"><div class="cal"><div class="cal-hours"><div class="cal-h"></div><div class="cal-body" style="height:${H}px">${hours}</div></div>${cols}</div></div><p class="small cal-tip">${L('Toca un bloque para ver la charla. Desliza a los lados para ver toda la semana.', 'Tap a block to open the talk. Swipe sideways to see the whole week.')}</p>`;
  }
  function shareAgenda() {
    const items = st.stars.map((id) => byId[id]).filter((x) => x && x.kind === 'talk').sort((a, b) => a.day.localeCompare(b.day) || a.start - b.start);
    const lines = [L('Mi agenda del XVII Congreso Geológico Chileno:', 'My agenda for the XVII Chilean Geological Congress:'), `${L('Ábrela en la app', 'Open it in the app')}: ${agendaLink()}`];
    let d = '';
    for (const t of items) { if (t.day !== d) { lines.push('', `*${dayName(t.day)}*`); d = t.day; } lines.push(`${t.time} · ${t.short} — ${t.ti}`); }
    shareText(lines.join('\n'));
  }
  // link con la agenda: ?ag=t1z.p3.a4 (números en base 36)
  function agendaLink() { return `${LINK}?ag=${st.stars.map((id) => id[0] + parseInt(id.slice(1), 10).toString(36)).join('.')}`; }
  function shareNotes() {
    const lines = [L('Mis notas del XVII Congreso Geológico Chileno', 'My notes from the XVII Chilean Geological Congress'), ''];
    const ids = Object.keys(st.notes).filter((id) => st.notes[id] && byId[id]).sort((a, b) => { const x = byId[a], y = byId[b]; return (x.day || '').localeCompare(y.day || '') || (x.start || 0) - (y.start || 0); });
    for (const id of ids) { const x = byId[id]; lines.push(`*${x.ti}*`, x.kind === 'talk' ? `${dayName(x.day)} ${x.time} · ${x.short}${x.act ? '' : ` · ${authorsShort(x.au)}`}` : `${L('Póster', 'Poster')} ${x.n} · ${authorsShort(x.au)}`, st.notes[id], ''); }
    shareText(lines.join('\n'));
  }
  function importAgenda(code) {
    const ids = code.split('.').map((c) => c[0] + parseInt(c.slice(1), 36)).filter((id) => byId[id]);
    if (!ids.length) return;
    const fresh = ids.filter((id) => !starred(id));
    let html = `<h2 class="d-title">${L('Agenda compartida', 'Shared agenda')}</h2><p class="small">${plural(ids.length, 'elemento', 'elementos', 'item', 'items')}${fresh.length < ids.length ? L(`; ${ids.length - fresh.length} ya están en tu agenda`, `; ${ids.length - fresh.length} already in your agenda`) : ''}. ${L('Agrega todo o marca con ★ solo lo que te sirva.', 'Add everything or star only what you need.')}</p>`;
    if (fresh.length) html += `<div class="d-acts"><button class="btn" id="imp-all">${fresh.length === ids.length ? L('Agregar todo a mi agenda', 'Add all to my agenda') : L(`Agregar las ${fresh.length} que faltan`, `Add the ${fresh.length} missing`)}</button></div>`;
    const list = ids.map((id) => byId[id]).sort((a, b) => (a.day || a.days[0]).localeCompare(b.day || b.days[0]) || (a.start || 0) - (b.start || 0));
    let d = ''; for (const x of list) { const k = x.kind === 'talk' ? dayName(x.day) : L('Pósters', 'Posters'); if (k !== d) { html += `<h3 class="slot small">${k}</h3>`; d = k; } html += card(x); }
    sheet(html, true);
    if ($('#imp-all')) $('#imp-all').addEventListener('click', () => { st.stars = st.stars.concat(fresh); save(); Push.later(); closeSheet(); go('agenda'); toast(L(`${fresh.length} agregadas a tu agenda`, `${fresh.length} added to your agenda`)); });
  }

  // Lista de sesiones
  function sessionsSheet() {
    const cnt = {}; for (const t of [...talks, ...posters]) cnt[t.s] = (cnt[t.s] || 0) + 1;
    const codes = Object.keys(D.sessions).filter((c) => cnt[c]).sort((a, b) => { const k = (c) => (c.startsWith('AT') ? c.slice(2).split('.').map(Number) : [99, c === 'Plenaria' ? 0 : 1]); const [x, y] = [k(a), k(b)]; return x[0] - y[0] || x[1] - y[1]; });
    let html = `<h2 class="d-title">${L('Sesiones', 'Sessions')}</h2><p class="small">${L('Toca una sesión para ver todas sus charlas y pósters.', 'Tap a session to see all its talks and posters.')}</p>`, lastA = null;
    for (const c of codes) {
      const a = (D.sessions[c] || {}).a;
      if (a !== lastA) { html += `<h3 class="d-sess">${a ? `AT${a} · ${esc(D.areas[a])}` : L('Conferencias', 'Keynotes')}</h3>`; lastA = a; }
      html += `<button class="d-item sess" data-sess="${esc(c)}"><b>${esc(c)}</b><span>${esc(sessName(c))}</span><i>${cnt[c]}</i></button>`;
    }
    sheet(html, true);
    $$('[data-sess]', $('#sheet-in')).forEach((b) => b.addEventListener('click', () => openSession(b.dataset.sess)));
  }
  function openSession(c) {
    const sess = D.sessions[c] || {};
    const ts = talks.filter((t) => t.s === c).sort((a, b) => a.day.localeCompare(b.day) || a.start - b.start), ps = posters.filter((p) => p.s === c);
    let html = `<button class="link" id="back-sess">← ${L('Todas las sesiones', 'All sessions')}</button><div class="d-meta">${chip(c)}<span>${esc(D.areas[sess.a] || '')}</span></div><h2 class="d-title">${esc(sess.n || c)}</h2>${sess.c ? `<p class="small">${L('Coordina', 'Chairs')}: ${esc(sess.c)}</p>` : ''}`;
    let d = '';
    for (const t of ts) { const k = `${dayName(t.day)} · ${t.short}`; if (k !== d) { html += `<h3 class="slot small">${esc(k)}</h3>`; d = k; } html += card(t); }
    if (ps.length) html += `<h3 class="slot small">${L('Pósters', 'Posters')}</h3>` + ps.map((p) => card(p)).join('');
    sheet(html, true);
    $('#back-sess').addEventListener('click', sessionsSheet);
  }

  // Pósters
  function postersView() {
    const n = now();
    if (!st.pday) st.pday = n.date >= '2026-12-14' && n.date <= '2026-12-18' ? n.day : '14';
    view.innerHTML = `<div class="sticky">
      <label class="search"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input id="pq" type="search" placeholder="${L('Tema, autor, título o número', 'Topic, author, title or number')}" value="${esc(st.pq || '')}" autocomplete="off"></label>
      <div class="days">${DAYS.map(([d, s]) => `<button data-day="${d}" class="${st.pday === d ? 'on' : ''}"><small>${s}</small>${d}</button>`).join('')}</div>
      <div class="filters"><select id="f-zone" aria-label="${L('Zona', 'Area')}"><option value="">${L('Todas las zonas', 'All areas')}</option>${D.zones.map((z) => `<option ${st.pzone === z ? 'selected' : ''}>${esc(z)}</option>`).join('')}</select>
      <select id="f-parea" aria-label="${L('Área temática', 'Theme')}"><option value="">${L('Todas las áreas', 'All themes')}</option>${Object.entries(D.areas).map(([k, v]) => `<option value="${k}" ${String(st.parea || '') === k ? 'selected' : ''}>AT${k} · ${esc(v)}</option>`).join('')}</select></div></div>
      <p class="note">${L('Sesiones de pósters de lunes a jueves, 16:00–17:30, con cervezas, kombuchas y sándwiches. Cada póster se expone dos días.', 'Poster sessions Monday to Thursday, 16:00–17:30, with beer, kombucha and sandwiches. Each poster is up for two days.')}</p>
      <div id="list"></div>`;
    const draw = () => {
      const q = norm(st.pq || '').trim();
      const list = posters.filter((p) => (q ? q.split(/\s+/).every((w) => p.q.includes(w)) : p.days.includes(st.pday)) && (!st.pzone || p.zone === st.pzone) && (!st.parea || p.area === +st.parea));
      $$('.days button').forEach((b) => b.classList.toggle('on', !q && b.dataset.day === st.pday));
      let html = `<p class="count">${plural(list.length, 'póster', 'pósters', 'poster', 'posters')}${q ? ` ${L('en toda la semana', 'all week')}` : ` · ${dayName(st.pday)}`}</p>`, last = '';
      for (const p of list) { const k = `${p.s} · ${sessName(p.s)}`; if (k !== last) { html += `<h2 class="slot small">${chip(p.s)} ${esc(sessName(p.s))}</h2>`; last = k; } html += card(p, { q: q.split(/\s+/)[0] }); }
      $('#list').innerHTML = list.length ? html : `<p class="empty">${st.pday === '18' && !q ? L('El viernes no hay sesión de pósters.', 'There is no poster session on Friday.') : L('No encontré pósters con ese filtro.', 'No posters match.')}</p>`;
      bindCards($('#list'));
    };
    $('#pq').addEventListener('input', (e) => { st.pq = e.target.value; save(); draw(); });
    $$('.days button').forEach((b) => b.addEventListener('click', () => { st.pday = b.dataset.day; st.pq = ''; $('#pq').value = ''; save(); draw(); }));
    $('#f-zone').addEventListener('change', (e) => { st.pzone = e.target.value; save(); draw(); });
    $('#f-parea').addEventListener('change', (e) => { st.parea = e.target.value; save(); draw(); });
    draw();
  }

  // Mapa y más
  const IMGS = EN ? [['Campus map', ['p132'], 'Numbered buildings: 1 Pugín (Hugo Campos), 2 DAE (Paraninfo), 3 Aula Magna, 4 Medicina, 5 Pabellón Docente, 7 Nahmias.'], ['Poster area maps', ['p133', 'p134', 'p135', 'p136'], 'Pugín building tents and DAE floors.'], ['Plenary lectures', ['p8', 'p9', 'p10', 'p11'], 'Aula Magna, 08:30 and 17:45.'], ['Keynote lectures', ['p12'], 'Times and rooms.'], ['Daily schedule', ['p13'], 'Plenaries, sessions, coffee, lunch and posters.'], ['Meetings, field trips and courses', ['p124', 'p125'], ''], ['Social and cultural activities', ['p126', 'p127', 'p128'], 'Exhibitions, documentary, dinner, football, run and tours.']]
    : [['Mapa general del campus', ['p132'], 'Edificios numerados: 1 Pugín (Hugo Campos), 2 DAE (Paraninfo), 3 Aula Magna, 4 Medicina, 5 Pabellón Docente, 7 Nahmias.'], ['Mapas de las zonas de pósters', ['p133', 'p134', 'p135', 'p136'], 'Carpas del Edificio Pugín y pisos del DAE.'], ['Conferencias plenarias', ['p8', 'p9', 'p10', 'p11'], 'Aula Magna, 08:30 y 17:45.'], ['Conferencias especiales', ['p12'], 'Horarios y salas de cada una.'], ['Horario de cada jornada', ['p13'], 'Plenarias, sesiones, café, almuerzo y pósters.'], ['Reuniones, excursiones y cursos', ['p124', 'p125'], ''], ['Actividades sociales y culturales', ['p126', 'p127', 'p128'], 'Exposiciones, documental, cena, fútbol, corrida y recorridos.']];
  const ORG = 'https://congresogeologicochileno.cl/';
  function mas() {
    view.innerHTML = `<h2 class="sec">${L('Mapa y más', 'Map & more')}</h2><button class="row" id="open-map"><div class="row-ic"><svg viewBox="0 0 24 24"><path d="M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6 9 4zM9 4v14M15 6v14"/></svg></div><div><b>${L('Cómo llegar a cada edificio', 'Directions to each building')}</b><span>${L('Mapa del campus con rutas a pie, desde un edificio o desde tu ubicación.', 'Campus map with walking routes, from a building or from your location.')}</span></div></button>${IMGS.map(([t, imgs, d], i) => `<button class="row" data-img="${i}"><img src="img/${imgs[0]}.webp" alt="" loading="lazy"><div><b>${esc(t)}</b>${d ? `<span>${esc(d)}</span>` : ''}</div></button>`).join('')}
      <h2 class="sec">${L('Actividades, reuniones y ceremonias', 'Activities, meetings and ceremonies')}</h2>${ALLDAYS.map(([d]) => { const l = acts.filter((a) => a.day === d); return l.length ? `<h3 class="slot small">${dayName(d)}</h3>${l.map((a) => card(a)).join('')}` : ''; }).join('')}
      <h2 class="sec">${L('Salas de las charlas', 'Talk rooms')}</h2><div class="rooms">${D.rooms.map((r) => `<div><b>${esc((ROOM[r] || [r])[0])}</b><span>${esc(r)} · ${L('edificio', 'building')} ${(ROOM[r] || [])[1]}</span></div>`).join('')}</div>
      <div class="lang"><b>${L('Idioma', 'Language')}</b><div><button data-lang="es" class="${EN ? '' : 'on'}">Español</button><button data-lang="en" class="${EN ? 'on' : ''}">English</button></div></div>
      <button class="row" id="see-news"><div><b>${L('Novedades', "What's new")}</b><span>${L('Lo que ha cambiado en la app', 'Recent changes to the app')}</span></div></button>
      <p class="note">${L('Programa tomado del documento oficial del XVII Congreso Geológico Chileno. Si una charla cambia de sala u horario, o ves un error en el programa, contacta a la organización del congreso:', 'Program taken from the official document of the XVII Chilean Geological Congress (titles as published). For room or schedule changes, or errors in the program, contact the congress organizers:')} <a href="${ORG}" target="_blank" rel="noopener">congresogeologicochileno.cl</a>. ${L('Hecha por matinavea-lab; no es una app oficial del congreso.', 'Made by matinavea-lab; this is not an official congress app.')}</p>`;
    $$('[data-lang]').forEach((b) => b.addEventListener('click', () => { try { localStorage.setItem('conf-lang', b.dataset.lang); } catch (e) {} location.reload(); }));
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
      ${updLine(x)}
      <p class="d-when">${x.kind === 'talk' ? `<b>${dayName(x.day)} · ${x.time}–${hm(x.end)}</b><br>${esc(x.room)}${x.bld && x.bld < 11 ? ` · ${L('edificio', 'building')} ${x.bld} ${L('del mapa', 'on the map')}` : ''}` : `<b>${L('Póster', 'Poster')} ${esc(x.n)}</b><br>${x.days.map(dayName).join(L(' y ', ' and '))}, 16:00–17:30<br>${esc(x.zone)}`}</p>
      ${c.length ? `<p class="warn">${L('Choca con', 'Overlaps')}: ${c.map((y) => `${esc(y.time)} ${esc(y.short)} — ${esc(y.ti.slice(0, 60))}…`).join('<br>')}</p>` : ''}
      <p class="d-au">${esc(x.au)}</p>
      <label class="notes"><span>${L('Mis notas', 'My notes')}</span><textarea id="d-note" rows="3" placeholder="${L('Ideas, preguntas, referencias…', 'Ideas, questions, references…')}">${esc(note(x.id))}</textarea></label>
      <div class="d-acts"><button class="btn ${starred(x.id) ? 'on' : ''}" id="d-star">${starred(x.id) ? L('★ En mi agenda', '★ In my agenda') : L('☆ Agregar a mi agenda', '☆ Add to my agenda')}</button>${x.bld ? `<button class="btn ghost" id="d-go">${x.act ? L('Cómo llegar', 'Directions') : x.kind === 'talk' ? L('Ir a la sala', 'Go to the room') : L('Ir a los pósters', 'Go to the posters')}</button>` : ''}<button class="btn ghost" id="d-share">${L('Compartir', 'Share')}</button></div>
      ${x.act ? '' : `<p class="small org">${L('¿Cambio de sala u horario? Consulta a la', 'Room or time change? Check with the')} <a href="${ORG}" target="_blank" rel="noopener">${L('organización del congreso', 'congress organizers')}</a>.</p>`}
      <h3 class="d-sess">${x.act ? L(`Más actividades del ${esc(dayName(x.day).toLowerCase())}`, `More activities on ${esc(dayName(x.day))}`) : `${esc(x.s)} · ${esc(sess.n || '')}`}</h3>${sess.c ? `<p class="small">${L('Coordina', 'Chairs')}: ${esc(sess.c)}</p>` : ''}
      <div class="d-list">${same.map((y) => `<button class="d-item ${y.id === x.id ? 'cur' : ''}" data-open="${y.id}"><b>${y.kind === 'talk' ? `${dayShort(y.day)} ${y.time}` : esc(y.n.split('-')[1])}</b><span>${esc(y.ti)}</span>${starred(y.id) ? '<i>★</i>' : ''}</button>`).join('')}</div>`);
    $('#d-star').addEventListener('click', () => { toggleStar(x.id); openItem(x.id); });
    if ($('#d-go')) $('#d-go').addEventListener('click', () => goRoute(x));
    $('#d-note').addEventListener('input', (e) => { st.notes = st.notes || {}; st.notes[x.id] = e.target.value; if (!e.target.value) delete st.notes[x.id]; save(); });
    $('#d-share').addEventListener('click', () => shareText(`${x.ti}\n${x.kind === 'talk' ? `${dayName(x.day)} ${x.time} · ${x.room}` : `${L('Póster', 'Poster')} ${x.n} · ${x.days.map(dayName).join(L(' y ', ' and '))} · ${x.zone}`}\n\n${L('Programa del congreso', 'Congress program')}: ${LINK}`));
    $$('.d-item', $('#sheet-in')).forEach((b) => b.addEventListener('click', () => openItem(b.dataset.open)));
  }
  function openImages(title, imgs) {
    sheet(`<h2 class="d-title">${esc(title)}</h2><p class="small">${L('Toca una imagen para verla más grande; luego desliza para recorrerla.', 'Tap an image to enlarge it, then swipe to explore.')}</p>${imgs.map((i) => `<div class="zoom"><img src="img/${i}.webp" alt="${esc(title)}"></div>`).join('')}`, true);
    $$('.zoom', $('#sheet-in')).forEach((z) => z.addEventListener('click', () => z.classList.toggle('big')));
  }
  function sheet(html, wide) {
    const s = $('#sheet'), inn = $('#sheet-in');
    inn.className = 'sheet-in' + (wide ? ' wide' : '');
    inn.innerHTML = `<div class="grab"></div><button class="x" aria-label="${L('Cerrar', 'Close')}">×</button>${html}`;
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
  $('#share').addEventListener('click', () => shareText(L(`El programa del XVII Congreso Geológico Chileno en el teléfono: busca charlas y pósters, arma tu agenda con avisos y mira cómo llegar a cada sala.\n${LINK}\n(Se instala con Compartir → Agregar a inicio)`, `The XVII Chilean Geological Congress program on your phone: find talks and posters, build your agenda with reminders and get directions to each room.\n${LINK}\n(Install it with Share → Add to Home Screen)`)));
  // textos fijos de la página
  if (EN) { const tl = { ahora: 'Now', programa: 'Talks', agenda: 'My agenda', posters: 'Posters', mas: 'Map & more' }; $$('.tabs button').forEach((b) => { const sp = $('span', b); if (sp && tl[b.dataset.tab]) sp.textContent = tl[b.dataset.tab]; }); const sub = $('.brand span'); if (sub) sub.textContent = 'Valdivia · December 13–18'; }
  function go(tab) { st.tab = tab; save(); window.scrollTo(0, 0); render(); }
  $$('.tabs button').forEach((b) => b.addEventListener('click', () => go(b.dataset.tab)));
  // refrescar "Ahora" cada minuto
  setInterval(() => { if (st.tab === 'ahora' && $('#sheet').hidden) render(); }, 60000);
  render();
  if (window.showNews) window.showNews();
  Push.later(2000);
  const agp = new URLSearchParams(location.search).get('ag'); if (agp) { history.replaceState(null, '', location.pathname); setTimeout(() => importAgenda(agp), 300); }
  const ab = new URLSearchParams(location.search).get('abrir'); if (ab && byId[ab]) { openItem(ab); history.replaceState(null, '', location.pathname); }
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', (e) => { const u = e.data && e.data.open; if (u) { const id = new URL(u, location.href).searchParams.get('abrir'); if (id && byId[id]) openItem(id); } });
  if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('../sw.js').catch(() => {}));
})();
