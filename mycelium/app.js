// Mycelium RP — app. Usa window.MYC (core.js) para cifrado, servidor y almacenamiento.
(() => {
  'use strict';
  const M = window.MYC;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const squash = (s) => norm(s).replace(/[^a-z0-9]/g, '');
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const fmtD = (d) => { if (!d) return ''; const [y, m, dd] = String(d).slice(0, 10).split('-').map(Number); return new Date(y, m - 1, dd).toLocaleDateString('es-CL', { day: 'numeric', month: 'short', year: 'numeric' }); };
  const ago = (iso) => { const s = (Date.now() - new Date(iso).getTime()) / 1000; if (s < 60) return 'recién'; if (s < 3600) return `hace ${Math.floor(s / 60)} min`; if (s < 86400) return `hace ${Math.floor(s / 3600)} h`; if (s < 172800) return 'ayer'; return fmtD(iso); };
  const view = $('#view');
  const BASE = 'https://matinavea-lab.github.io/mycelium/';

  // ---------- textura de hifas ----------
  function hyphae(seed, w = 360, h = 180, n = 5) {
    let s = (seed * 7919) % 233280; const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    const paths = [];
    const grow = (x, y, a, len, depth) => {
      if (depth > 5 || len < 6) return;
      let d = `M${x.toFixed(1)} ${y.toFixed(1)}`; const steps = 4 + Math.floor(rnd() * 4);
      for (let i = 0; i < steps; i++) { a += (rnd() - 0.5) * 0.7; x += Math.cos(a) * len / steps; y += Math.sin(a) * len / steps; d += ` L${x.toFixed(1)} ${y.toFixed(1)}`; if (rnd() < 0.28) grow(x, y, a + (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 0.7), len * 0.62, depth + 1); }
      paths.push(`<path d="${d}" stroke-width="${Math.max(0.5, 1.6 - depth * 0.25).toFixed(2)}"/>`);
    };
    for (let i = 0; i < n; i++) grow(w * (0.45 + rnd() * 0.6), h * rnd(), Math.PI * (0.75 + rnd() * 0.5), w * 0.55, 0);
    return `<svg class="hyphae" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${paths.join('')}</svg>`;
  }
  const seedOf = (str) => String(str).split('').reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7);

  const ICON = {
    back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>', qr: '<svg viewBox="0 0 24 24"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2M14 18h2v2M18 18h2v2h-2z"/></svg>',
    pin: '<svg viewBox="0 0 24 24"><path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/></svg>', box: '<svg viewBox="0 0 24 24"><path d="M4 8l8-4 8 4v8l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v8"/></svg>',
    chev: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>', cam: '<svg viewBox="0 0 24 24"><path d="M4 8h3l2-2h6l2 2h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
    gps: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/><circle cx="12" cy="12" r="7"/></svg>', lock: '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
    plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>', exp: '<svg viewBox="0 0 24 24"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>', up: '<svg viewBox="0 0 24 24"><path d="M12 20V9M7 14l5-5 5 5M5 4h14"/></svg>',
    file: '<svg viewBox="0 0 24 24"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/></svg>', edit: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>', sync: '<svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 0 1-14 5.3M4 12a8 8 0 0 1 14-5.3M18 3v4h-4M6 21v-4h4"/></svg>',
  };

  // ---------- plantillas por disciplina ----------
  const F = (k, l) => ({ k, l });
  const STD = { code: 'Código', date: 'Fecha', lat: 'Latitud', lon: 'Longitud', alt: 'Altura (m)', unit: 'Unidad', litho: 'Litología', strike: 'Rumbo / manteo', desc: 'Descripción', where: 'Dónde está' };
  const TEMPLATES = {
    'Geología': { unit: 'Muestra', fields: [F('unit', 'Unidad'), F('litho', 'Litología'), F('strike', 'Rumbo / manteo'), F('desc', 'Descripción'), F('where', 'Dónde está')], analyses: ['Corte transparente', 'Roca total', 'U-Pb en circón', 'Microsonda', 'Isótopos Sr-Nd'], kids: ['Corte', 'Polvo', 'Concentrado de circón', 'Montaje'] },
    'Biología': { unit: 'Espécimen', fields: [F('litho', 'Taxón'), F('unit', 'Hábitat'), F('x:Colector', 'Colector'), F('x:Preservación', 'Preservación'), F('desc', 'Descripción'), F('where', 'Dónde está')], analyses: ['Extracción de ADN', 'PCR', 'Secuenciación', 'Morfometría'], kids: ['Tejido', 'ADN extraído'] },
    'Ecología': { unit: 'Parcela', fields: [F('unit', 'Tipo (parcela, transecto)'), F('x:Cobertura', 'Cobertura'), F('litho', 'Especies observadas'), F('desc', 'Descripción'), F('where', 'Dónde está')], analyses: ['Identificación', 'Biomasa', 'Análisis de suelo'], kids: ['Submuestra de suelo', 'Ejemplar de herbario'] },
    'Química': { unit: 'Lote', fields: [F('litho', 'Compuesto'), F('x:Condiciones', 'Condiciones de síntesis'), F('x:Rendimiento', 'Rendimiento'), F('desc', 'Descripción'), F('where', 'Dónde está')], analyses: ['RMN', 'IR', 'DRX', 'Espectrometría de masas', 'HPLC'], kids: ['Fracción', 'Cristal'] },
    'Ciencias ambientales': { unit: 'Punto de muestreo', fields: [F('unit', 'Matriz (agua, suelo, aire)'), F('x:pH', 'pH'), F('x:Temperatura', 'Temperatura'), F('x:Conductividad', 'Conductividad'), F('desc', 'Descripción'), F('where', 'Dónde está')], analyses: ['Metales (ICP-MS)', 'Aniones', 'Microbiología'], kids: ['Duplicado', 'Blanco'] },
    'Arqueología y paleontología': { unit: 'Hallazgo', fields: [F('unit', 'Unidad y capa'), F('litho', 'Material'), F('x:Contexto', 'Contexto'), F('desc', 'Descripción'), F('where', 'Dónde está')], analyses: ['Datación 14C', 'Petrografía', 'Identificación taxonómica'], kids: ['Fragmento', 'Molde'] },
    'Otra disciplina': { unit: 'Muestra', fields: [F('unit', 'Grupo'), F('litho', 'Tipo'), F('desc', 'Descripción'), F('where', 'Dónde está')], analyses: ['Análisis 1', 'Análisis 2'], kids: ['Submuestra'] },
  };
  const STEPS = ['Tomada', 'Preparada', 'Enviada', 'Resultados'];

  // ---------- estado ----------
  let api = M.makeApi(), user = null, me = null, cache = null, online = navigator.onLine, syncing = false, syncAgain = false;
  const ck = () => `myc-cache-${user.id}`, ik = () => `myc-id-${user.id}`;
  const blank = () => ({ projects: {}, items: {}, queue: [], logs: {}, names: {}, onboarded: false, area: '', pendingJoin: '' });
  function loadCache() { try { cache = Object.assign(blank(), JSON.parse(localStorage.getItem(ck()) || '{}')); } catch (e) { cache = blank(); } }
  function saveCache() { try { localStorage.setItem(ck(), JSON.stringify(cache)); } catch (e) { toast('El teléfono no tiene espacio para guardar'); } }
  const P = (id) => cache.projects[id];
  const projects = () => Object.values(cache.projects).sort((a, b) => (a.meta.name || '').localeCompare(b.meta.name || '', 'es'));
  const itemsOf = (pid, kind = 'sample') => Object.values(cache.items).filter((i) => i.p === pid && i.kind === kind && !i.deleted);
  const samplesAll = () => Object.values(cache.items).filter((i) => i.kind === 'sample' && !i.deleted && P(i.p));
  const canEdit = (pid) => ['owner', 'editor'].includes((P(pid) || {}).role);
  const nameOf = (uid) => (uid === user.id ? (me && me.name) || 'Tú' : cache.names[uid] || 'Miembro');
  const ini = (name) => String(name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '?';
  const av = (uid, cls = '') => `<span class="av ${cls}" title="${esc(nameOf(uid))}">${esc(ini(nameOf(uid)))}</span>`;

  // ---------- cambios locales y cola ----------
  function putItem(pid, kind, data, id = M.uuid()) {
    const prev = cache.items[id];
    cache.items[id] = { id, p: pid, kind, data, deleted: false, updated_at: new Date().toISOString(), updated_by: user.id, local: true, rev: ((prev && prev.rev) || 0) + 1 };
    if (!cache.queue.some((q) => q.t === 'item' && q.id === id)) cache.queue.push({ t: 'item', id });
    saveCache(); kick(); return cache.items[id] || prev;
  }
  function delItem(id) { const it = cache.items[id]; if (!it) return; it.deleted = true; it.updated_at = new Date().toISOString(); it.local = true; it.rev = (it.rev || 0) + 1; if (!cache.queue.some((q) => q.t === 'item' && q.id === id)) cache.queue.push({ t: 'item', id }); saveCache(); kick(); }
  function logAct(pid, text, sid) { cache.logs[pid] = cache.logs[pid] || []; const e = { user_id: user.id, text, sid, created_at: new Date().toISOString() }; cache.logs[pid].unshift(e); cache.queue.push({ t: 'log', p: pid, e: { text, sid } }); saveCache(); kick(); }

  // ---------- sincronización ----------
  let kickT = null;
  function kick() { clearTimeout(kickT); kickT = setTimeout(() => sync(), 600); }
  async function sync() {
    if (!api || !user || !me || !navigator.onLine) { setSync(); return; }
    if (syncing) { syncAgain = true; return; }
    syncing = true; setSync();
    try {
      // 1) subir lo pendiente
      const q = cache.queue.slice(), done = [], revs = new Map();
      const rows = [];
      for (const it of q) {
        const p = P(it.p || (cache.items[it.id] || {}).p); if (!p) { done.push(it); continue; }
        if (it.t === 'item') { const x = cache.items[it.id]; if (!x) { done.push(it); continue; } revs.set(x.id, x.rev); rows.push({ id: x.id, project_id: x.p, kind: x.kind, data_enc: x.deleted ? null : await M.seal(p.key, x.data), deleted: !!x.deleted }); }
      }
      if (rows.length) await api.putItems(rows);
      // solo se da por subido si nadie lo cambió mientras se subía
      for (const it of q) if (it.t === 'item' && revs.has(it.id)) { const x = cache.items[it.id]; if (!x || x.rev === revs.get(it.id)) { if (x) delete x.local; done.push(it); } }
      for (const it of q) {
        if (it.t === 'log' && P(it.p)) { await api.addLog(it.p, await M.seal(P(it.p).key, it.e)); done.push(it); }
        if (it.t === 'file' && P(it.p)) { const bytes = await M.idb.get('pend:' + it.path); if (bytes) { await api.upload(it.path, await M.sealBytes(P(it.p).key, bytes)); await M.idb.del('pend:' + it.path); } done.push(it); }
        if (it.t === 'meta' && P(it.p)) { await api.updateProject(it.p, await M.seal(P(it.p).key, P(it.p).meta)); done.push(it); }
      }
      cache.queue = cache.queue.filter((x) => !done.includes(x));
      // 2) proyectos y llaves
      const ms = await api.memberships();
      const seen = new Set();
      for (const m of ms) {
        const pr = m.myc_projects; if (!pr) continue; seen.add(pr.id);
        let p = P(pr.id);
        if (!p || !p.key) { try { const key = await M.unwrapWith(me.pk8, m.key_enc); p = cache.projects[pr.id] = { id: pr.id, key, since: '', meta: {}, members: [], requests: [] }; } catch (e) { continue; } }
        p.role = m.role; p.owner = pr.owner;
        try { if (!cache.queue.some((x) => x.t === 'meta' && x.p === pr.id)) p.meta = await M.open(p.key, pr.meta_enc); } catch (e) {}
      }
      Object.keys(cache.projects).forEach((id) => { if (!seen.has(id) && !cache.queue.some((x) => x.p === id)) { delete cache.projects[id]; Object.keys(cache.items).forEach((k) => { if (cache.items[k].p === id) delete cache.items[k]; }); } });
      // 3) datos de cada proyecto
      const uids = new Set();
      for (const p of Object.values(cache.projects)) {
        const rows2 = await api.itemsSince(p.id, p.since);
        for (const r of rows2) {
          const loc = cache.items[r.id]; if (loc && loc.local) continue;
          if (r.deleted) { cache.items[r.id] = { id: r.id, p: p.id, kind: r.kind, data: (loc && loc.data) || {}, deleted: true, updated_at: r.updated_at, updated_by: r.updated_by }; }
          else { try { cache.items[r.id] = { id: r.id, p: p.id, kind: r.kind, data: await M.open(p.key, r.data_enc), deleted: false, updated_at: r.updated_at, updated_by: r.updated_by }; } catch (e) {} }
          if (!p.since || r.updated_at > p.since) p.since = r.updated_at;
          if (r.updated_by) uids.add(r.updated_by);
        }
        p.members = await api.members(p.id); p.members.forEach((x) => uids.add(x.user_id));
        if (p.role === 'owner') { p.requests = await api.requests(p.id); p.requests.forEach((x) => uids.add(x.user_id)); } else p.requests = [];
        const lg = await api.log(p.id); const out = [];
        for (const l of lg) { try { out.push({ user_id: l.user_id, created_at: l.created_at, ...(await M.open(p.key, l.data_enc)) }); uids.add(l.user_id); } catch (e) {} }
        cache.logs[p.id] = out;
      }
      const ks = await api.keys([...uids].filter((u) => u !== user.id));
      ks.forEach((k) => { cache.names[k.user_id] = k.name; });
      cache.lastSync = new Date().toISOString();
      if (cache.pendingJoin) { const t = cache.pendingJoin; cache.pendingJoin = ''; try { await api.requestJoin(t); cache.joinSent = true; toast('Solicitud enviada: el dueño del proyecto debe aprobarla'); } catch (e) { toast(M.errText(e)); } }
      saveCache();
    } catch (e) { console.warn('sync', e); if (!/conexión/.test(M.errText(e))) toast(M.errText(e)); }
    syncing = false; setSync();
    if (projects().length && !cache.onboarded) { cache.onboarded = true; saveCache(); if (document.body.dataset.r === 'ob' && ob.step === 1 && !/bienvenida/.test(location.hash)) { document.body.dataset.r = ''; route(false); return; } }
    if (syncAgain) { syncAgain = false; kick(); } else rerender();
  }
  function setSync() { const b = $('#sync'); if (!b) return; const n = cache ? cache.queue.length : 0; b.classList.toggle('busy', syncing); b.classList.toggle('off', !navigator.onLine); b.title = !navigator.onLine ? `Sin señal · ${n} cambios por subir` : syncing ? 'Sincronizando' : n ? `${n} cambios por subir` : 'Al día'; b.dataset.n = n || ''; }
  window.addEventListener('online', () => { setSync(); kick(); });
  window.addEventListener('offline', setSync);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') kick(); });

  // ---------- fotos y archivos ----------
  function compressImage(file, max = 1600, q = 0.8) {
    return new Promise((ok, fail) => {
      const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => { const k = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); c.toBlob(async (b) => ok(new Uint8Array(await b.arrayBuffer())), 'image/jpeg', q); };
      img.onerror = () => { URL.revokeObjectURL(url); fail(new Error('No se pudo leer la foto')); };
      img.src = url;
    });
  }
  async function storeFile(pid, bytes, name, type) {
    const path = `${pid}/${M.uuid()}`;
    await M.idb.set('pend:' + path, bytes); await M.idb.set('f:' + path, bytes);
    cache.queue.push({ t: 'file', p: pid, path }); saveCache(); kick();
    return { path, name, type, size: bytes.length };
  }
  async function fileBytes(pid, path) {
    let b = await M.idb.get('f:' + path).catch(() => null); if (b) return b;
    const enc = await api.download(path); b = await M.openBytes(P(pid).key, enc); await M.idb.set('f:' + path, b).catch(() => {}); return b;
  }
  async function paintPhotos(root) {
    for (const el of $$('[data-photo]', root)) {
      try { const b = await fileBytes(el.dataset.p, el.dataset.photo); el.style.backgroundImage = `url(${URL.createObjectURL(new Blob([b], { type: 'image/jpeg' }))})`; el.classList.add('loaded'); } catch (e) { el.classList.add('fail'); }
    }
  }
  async function openFile(pid, f) {
    try { const b = await fileBytes(pid, f.path); const url = URL.createObjectURL(new Blob([b], { type: f.type || 'application/octet-stream' })); const a = document.createElement('a'); a.href = url; a.download = f.name || 'archivo'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000); }
    catch (e) { toast('No se pudo abrir el archivo; revisa la conexión'); }
  }

  // ---------- pantallas de cuenta ----------
  function authScreen(mode = 'in') {
    document.body.dataset.r = 'ob';
    view.innerHTML = `<div class="ob"><div class="ob-hero dark">${hyphae(41, 360, 300, 7)}<img src="icons/logo.svg" alt="" class="ob-logo"><h1>Mycelium RP</h1><p>Tus muestras, análisis y equipo, conectados y cifrados.</p></div>
      <form class="form" id="auth">
        ${mode === 'up' ? '<label class="fl"><span>Tu nombre</span><input id="a-name" autocomplete="name" required placeholder="Como te verán tus compañeros"></label>' : ''}
        <label class="fl"><span>Correo</span><input id="a-email" type="email" autocomplete="email" required placeholder="tu@correo.cl"></label>
        <label class="fl"><span>Contraseña</span><input id="a-pass" type="password" autocomplete="${mode === 'up' ? 'new-password' : 'current-password'}" required minlength="6"></label>
        <button class="btn pri block" type="submit">${mode === 'up' ? 'Crear cuenta' : 'Entrar'}</button>
        <button class="btn ghost block" type="button" id="a-swap" style="margin-top:8px">${mode === 'up' ? 'Ya tengo cuenta' : 'Crear cuenta'}</button>
        ${mode === 'in' ? '<button class="link" type="button" id="a-forgot" style="margin-top:6px">Olvidé mi contraseña</button>' : ''}
        <p class="note">Es la misma cuenta de tus apps de matinavea-lab (Phinance, Deltask, Sigma Fit). Tus datos se cifran en tu teléfono antes de subirse: ni el servidor puede leerlos.</p>
      </form></div>`;
    $('#a-swap').addEventListener('click', () => authScreen(mode === 'up' ? 'in' : 'up'));
    const fg = $('#a-forgot'); if (fg) fg.addEventListener('click', async () => { const em = $('#a-email').value.trim(); if (!em) { toast('Escribe tu correo arriba'); return; } try { await api.resetPassword(em); toast('Te enviamos un correo para cambiarla'); } catch (e) { toast(M.errText(e)); } });
    $('#auth').addEventListener('submit', async (e) => {
      e.preventDefault(); const btn = $('#auth button[type=submit]'); btn.disabled = true;
      const email = $('#a-email').value.trim(), pass = $('#a-pass').value;
      try {
        if (mode === 'up') { const r = await api.signUp(email, pass, $('#a-name').value.trim()); if (r.needsConfirm) { toast('Revisa tu correo para confirmar la cuenta y luego entra'); authScreen('in'); return; } user = r.user; }
        else user = await api.signIn(email, pass);
        loadCache(); await ensureIdentity(pass, mode === 'up' ? $('#a-name') && $('#a-name').value.trim() : '');
        start();
      } catch (err) { toast(M.errText(err)); btn.disabled = false; }
    });
  }
  async function ensureIdentity(password, name) {
    try { const raw = localStorage.getItem(ik()); if (raw) { me = JSON.parse(raw); return; } } catch (e) {}
    const row = await api.myKey();
    if (row) { const pk8 = await M.openIdentity(password, row.priv_enc); me = { pk8, pub: row.pub, name: row.name }; }
    else { const id = await M.newIdentity(password); me = { pk8: id.pk8, pub: id.pub, name: name || user.name || user.email.split('@')[0] }; await api.putKey({ user_id: user.id, name: me.name, pub: id.pub, priv_enc: id.priv_enc }); }
    localStorage.setItem(ik(), JSON.stringify(me));
  }
  function unlockScreen() {
    document.body.dataset.r = 'ob';
    view.innerHTML = `<div class="ob"><div class="ob-hero dark">${hyphae(13, 360, 260, 6)}<img src="icons/logo.svg" alt="" class="ob-logo"><h1>Abre tu llave</h1><p>Ya tienes sesión iniciada en matinavea-lab. Escribe tu contraseña una vez en este teléfono para descifrar tus proyectos.</p></div>
      <form class="form" id="unl"><label class="fl"><span>Contraseña de ${esc(user.email)}</span><input id="u-pass" type="password" autocomplete="current-password" required></label><button class="btn pri block" type="submit">Continuar</button><button class="btn ghost block" type="button" id="u-out" style="margin-top:8px">Usar otra cuenta</button></form></div>`;
    $('#u-out').addEventListener('click', async () => { await api.signOut(); user = null; authScreen('in'); });
    $('#unl').addEventListener('submit', async (e) => { e.preventDefault(); const pw = $('#u-pass').value; try { await api.signIn(user.email, pw); await ensureIdentity(pw, ''); start(); } catch (err) { toast(M.errText(err)); } });
  }

  // ---------- bienvenida: disciplina → forma de trabajo → plantilla → primer proyecto ----------
  let ob = { step: 1, area: 'Geología', does: ['Terreno', 'Laboratorio'], team: 'Con mi grupo', tpl: null, pname: '' };
  function onboarding() {
    document.body.dataset.r = 'ob';
    const bar = `<div class="ob-bar">${[1, 2, 3].map((i) => `<i class="${i <= ob.step ? 'on' : ''}"></i>`).join('')}</div>`;
    let body = '';
    if (ob.step === 1) body = `<h1 class="ob-h">Hola${me && me.name ? `, ${esc(me.name.split(' ')[0])}` : ''}. ¿A qué te dedicas?</h1><p class="lead">Así preparo una plantilla útil para tu trabajo. La puedes cambiar después.</p>
      <div class="opts">${Object.keys(TEMPLATES).map((a) => `<button class="opt ${ob.area === a ? 'on' : ''}" data-area="${a}">${a}</button>`).join('')}</div><button class="btn pri block" data-ob="next">Continuar</button>`;
    if (ob.step === 2) body = `<h1 class="ob-h">¿Cómo trabajas?</h1><p class="lead">Elige todo lo que aplique.</p>
      <div class="chips wrap" id="ob-does">${['Terreno', 'Laboratorio', 'Colecciones', 'Docencia', 'Datos de instrumentos'].map((d) => `<button class="${ob.does.includes(d) ? 'on' : ''}" data-d="${d}">${d}</button>`).join('')}</div>
      <p class="lead" style="margin-top:22px">¿Con quién?</p><div class="opts">${['Solo', 'Con mi grupo', 'Con varios grupos'].map((t) => `<button class="opt ${ob.team === t ? 'on' : ''}" data-team="${t}">${t}</button>`).join('')}</div><button class="btn pri block" data-ob="next">Continuar</button>`;
    if (ob.step === 3) {
      const base = TEMPLATES[ob.area];
      if (!ob.tpl || ob.tpl.area !== ob.area) ob.tpl = { area: ob.area, unit: base.unit, fields: base.fields.map((f) => ({ ...f, on: true })), analyses: base.analyses.map((t) => ({ t, on: true })), kids: base.kids.map((t) => ({ t, on: true })) };
      const t = ob.tpl;
      body = `<h1 class="ob-h">Tu primer proyecto</h1><p class="lead">Con una plantilla para ${esc(ob.area.toLowerCase())}. Quita o agrega lo que quieras.</p>
      <label class="fl" style="margin-top:14px"><span>Nombre del proyecto</span><input id="ob-pname" value="${esc(ob.pname)}" placeholder="Ej. Tesis doctoral" maxlength="60"></label>
      <div class="tpl dark">${hyphae(9, 360, 200, 4)}<span>Cada registro será un(a)</span><b>${esc(t.unit)}</b><span>con código, fecha, coordenadas, fotos y estos datos:</span></div>
      <h3 class="tpl-h">Campos</h3><div class="chips wrap" data-tg="fields">${t.fields.map((f, i) => `<button class="${f.on ? 'on' : ''}" data-i="${i}">${esc(f.l)}</button>`).join('')}<button class="add" data-add="fields">+ Campo propio</button></div>
      <h3 class="tpl-h">Análisis</h3><div class="chips wrap" data-tg="analyses">${t.analyses.map((f, i) => `<button class="${f.on ? 'on' : ''}" data-i="${i}">${esc(f.t)}</button>`).join('')}<button class="add" data-add="analyses">+ Otro</button></div>
      <h3 class="tpl-h">Submuestras</h3><div class="chips wrap" data-tg="kids">${t.kids.map((f, i) => `<button class="${f.on ? 'on' : ''}" data-i="${i}">${esc(f.t)}</button>`).join('')}<button class="add" data-add="kids">+ Otra</button></div>
      <button class="btn pri block" data-ob="done">Crear proyecto cifrado</button>`;
    }
    view.innerHTML = `<div class="ob"><header class="top">${ob.step > 1 ? `<button class="iconbtn" data-ob="back" aria-label="Volver">${ICON.back}</button>` : '<span></span>'}${bar}<span></span></header>${body}</div>`;
    $$('[data-area]').forEach((b) => b.addEventListener('click', () => { ob.area = b.dataset.area; onboarding(); }));
    $$('[data-team]').forEach((b) => b.addEventListener('click', () => { ob.team = b.dataset.team; onboarding(); }));
    $$('#ob-does button').forEach((b) => b.addEventListener('click', () => { const d = b.dataset.d; ob.does = ob.does.includes(d) ? ob.does.filter((x) => x !== d) : ob.does.concat(d); b.classList.toggle('on'); }));
    const pn = $('#ob-pname'); if (pn) pn.addEventListener('input', () => { ob.pname = pn.value; });
    $$('[data-tg] [data-i]').forEach((b) => b.addEventListener('click', () => { const g = b.parentElement.dataset.tg; ob.tpl[g][+b.dataset.i].on = !ob.tpl[g][+b.dataset.i].on; b.classList.toggle('on'); }));
    $$('[data-add]').forEach((b) => b.addEventListener('click', () => { const g = b.dataset.add, n = prompt(g === 'fields' ? 'Nombre del campo' : 'Nombre'); if (!n || !n.trim()) return; const v = n.trim().slice(0, 40); if (g === 'fields') ob.tpl.fields.push({ k: 'x:' + v, l: v, on: true }); else ob.tpl[g].push({ t: v, on: true }); onboarding(); }));
    $$('[data-ob]').forEach((b) => b.addEventListener('click', async () => {
      const k = b.dataset.ob;
      if (k === 'next') { ob.step++; onboarding(); return; }
      if (k === 'back') { ob.step--; onboarding(); return; }
      const name = (ob.pname || '').trim(); if (!name) { toast('Ponle nombre al proyecto'); $('#ob-pname').focus(); return; }
      b.disabled = true;
      try {
        const t = ob.tpl, tpl = { area: ob.area, unit: t.unit, fields: t.fields.filter((f) => f.on).map(({ k: kk, l }) => ({ k: kk, l })), analyses: t.analyses.filter((f) => f.on).map((f) => f.t), kids: t.kids.filter((f) => f.on).map((f) => f.t) };
        const pid = await createProject({ name, sub: '', tpl, prefix: ini(me.name) });
        cache.onboarded = true; cache.area = ob.area; saveCache(); location.hash = `#/p/${pid}`; start();
      } catch (err) { toast(M.errText(err)); b.disabled = false; }
    }));
  }
  async function createProject(meta) {
    if (!navigator.onLine) throw new Error('Para crear un proyecto necesitas conexión (una sola vez)');
    const id = M.uuid(), key = M.newProjectKey();
    meta.created = today();
    await api.createProject(id, await M.seal(key, meta));
    await api.addMember(id, user.id, 'owner', await M.wrapFor(me.pub, key));
    cache.projects[id] = { id, key, meta, role: 'owner', owner: user.id, since: '', members: [{ user_id: user.id, role: 'owner' }], requests: [] };
    saveCache(); logAct(id, `creó el proyecto «${meta.name}»`);
    return id;
  }

  // ---------- inicio ----------
  const pendings = () => samplesAll().flatMap((s) => (s.data.analyses || []).filter((a) => a.st < 3).map((a) => ({ s, a }))).sort((x, y) => (x.a.d[x.a.st] || '').localeCompare(y.a.d[y.a.st] || ''));
  const progress = (pid) => { const as = itemsOf(pid).flatMap((s) => s.data.analyses || []); return as.length ? Math.round((as.filter((a) => a.st === 3).length / as.length) * 100) : 0; };
  function home() {
    const ps = projects(), pend = pendings();
    const acts = Object.entries(cache.logs).flatMap(([pid, l]) => (P(pid) ? l.map((e) => ({ ...e, pid })) : [])).sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 6);
    view.innerHTML = `<section class="hero dark">${hyphae(11, 360, 200, 6)}
        <div class="hero-in"><p class="hi">Hola, ${esc((me.name || '').split(' ')[0])}</p><h1>Tus muestras,<br>conectadas.</h1></div>
        <button class="me" id="me-btn" aria-label="Perfil">${av(user.id, 'lg')}</button>
        <button class="sync" id="sync" aria-label="Estado de sincronización">${ICON.sync}</button></section>
      <label class="search float"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input id="q" type="search" placeholder="Buscar código, unidad o tipo" autocomplete="off"><button class="sq-btn" data-sheet="scan" aria-label="Escanear QR">${ICON.qr}</button></label>
      <div id="qres"></div>
      ${cache.joinSent && !ps.length ? '<div class="warn-box"><b>Solicitud enviada</b><span>Cuando el dueño del proyecto la apruebe, aparecerá aquí.</span></div>' : ''}
      <div class="sec"><h2>Proyectos</h2><button class="link" data-sheet="nuevo-proyecto">Nuevo</button></div>
      ${ps.length ? `<div class="hscroll">${ps.map((p, i) => { const n = itemsOf(p.id).length; return `<a class="pcard ${i % 2 ? 'light' : 'dark'}" href="#/p/${p.id}">${i % 2 ? '' : hyphae(seedOf(p.id), 220, 240, 4)}
          <span class="pc-ic">${ICON.box}</span><h3>${esc(p.meta.name)}</h3><p>${esc(p.meta.sub || (p.meta.tpl && p.meta.tpl.area) || '')}</p>
          <div class="pc-foot"><span class="avs">${(p.members || []).slice(0, 4).map((m) => av(m.user_id, 'sm')).join('')}</span><span class="pc-n">${n} ${n === 1 ? 'registro' : 'registros'}</span></div>
          <div class="bar"><i style="width:${progress(p.id)}%"></i></div></a>`; }).join('')}</div>` : `<div class="empty-card"><b>Aún no tienes proyectos</b><span>Crea uno o pide a tu grupo que te invite con un link.</span><button class="btn pri" data-sheet="nuevo-proyecto">Crear proyecto</button></div>`}
      <div class="quick"><a href="#/importar">${ICON.up}<span>Importar Excel, fotos o resultados</span></a><a href="#/muestras">${ICON.box}<span>Todas las muestras</span></a></div>
      ${pend.length ? `<div class="sec"><h2>Análisis pendientes</h2><a class="link" href="#/muestras?f=pend">Ver todo</a></div>
      <div class="tasks">${pend.slice(0, 5).map(({ s, a }) => `<a class="task" href="#/s/${s.id}"><span class="chk ${a.st >= 2 ? 'half' : ''}"></span><div><b>${esc(s.data.code)} · ${esc(a.t)}</b><span>${STEPS[a.st]} → ${STEPS[a.st + 1]}${a.lab ? ` · ${esc(a.lab)}` : ''}${a.d[a.st] ? ` · desde ${fmtD(a.d[a.st])}` : ''}</span></div><i class="dot"></i></a>`).join('')}</div>` : ''}
      ${acts.length ? `<div class="sec"><h2>Actividad</h2></div><div class="feed">${acts.map((e) => `<a class="act" href="${e.sid && cache.items[e.sid] ? `#/s/${e.sid}` : `#/p/${e.pid}`}">${av(e.user_id, 'sm')}<p><b>${esc(nameOf(e.user_id).split(' ')[0])}</b> ${esc(e.text)}<span>${esc(P(e.pid).meta.name)} · ${ago(e.created_at)}</span></p></a>`).join('')}</div>` : ''}`;
    $('#q').addEventListener('input', (e) => {
      const t = norm(e.target.value).trim(), box = $('#qres');
      if (!t) { box.innerHTML = ''; return; }
      const r = samplesAll().filter((s) => norm([s.data.code, s.data.unit, s.data.litho, s.data.desc, ...Object.values(s.data.x || {})].join(' ')).includes(t)).slice(0, 30);
      box.innerHTML = `<div class="list">${r.map(sampleRow).join('') || '<p class="empty">Sin resultados</p>'}</div>`;
    });
    setSync();
  }
  const statusDots = (s) => `<span class="mini-tl">${(s.data.analyses || []).map((a) => `<i class="st-${a.st}" title="${esc(a.t)}: ${STEPS[a.st]}"></i>`).join('')}</span>`;
  const sampleRow = (s) => `<a class="srow" href="#/s/${s.id}"><span class="s-ic">${s.data.parent ? '↳' : ICON.box}</span><div><b>${esc(s.data.code)}</b><span>${esc([s.data.litho, s.data.unit].filter(Boolean).join(' · ') || fmtD(s.data.date))}</span></div>${statusDots(s)}${s.local ? '<i class="unsynced" title="Por subir"></i>' : ''}</a>`;

  // ---------- proyecto ----------
  let pFilter = 'Todas';
  function project(id) {
    const p = P(id); if (!p) return home();
    const all = itemsOf(id).sort((a, b) => (b.data.date || '').localeCompare(a.data.date || '') || (b.data.code || '').localeCompare(a.data.code || ''));
    const an = all.flatMap((s) => s.data.analyses || []);
    const list = all.filter((s) => pFilter === 'Todas' || (pFilter === 'Pendientes' && (s.data.analyses || []).some((a) => a.st < 3)) || (pFilter === 'Con resultados' && (s.data.analyses || []).some((a) => a.st === 3)) || (pFilter === 'Hijas' && s.data.parent));
    const reqs = (p.requests || []).length;
    view.innerHTML = `<section class="phead dark">${hyphae(seedOf(id), 360, 220, 5)}
        <div class="ph-top"><a class="iconbtn light" href="#/" aria-label="Volver">${ICON.back}</a>${canEdit(id) ? `<button class="iconbtn light" data-sheet="editar-proyecto" aria-label="Editar proyecto">${ICON.edit}</button>` : ''}</div>
        <div class="ph-in"><span class="lock">${ICON.lock} Cifrado de extremo a extremo · ${roleName(p.role)}</span><h1>${esc(p.meta.name)}</h1>${p.meta.sub ? `<p>${esc(p.meta.sub)}</p>` : ''}
        <div class="ph-foot"><button class="avs big" data-sheet="miembros" aria-label="Miembros">${(p.members || []).map((m) => av(m.user_id)).join('')}<span class="av add">+</span>${reqs ? `<span class="badge">${reqs}</span>` : ''}</button><span class="pct">${progress(id)} % de análisis listos</span></div></div></section>
      <div class="stats">${[[p.meta.tpl.unit === 'Muestra' ? 'Muestras' : 'Registros', all.length], ['Análisis', an.length], ['Pendientes', an.filter((a) => a.st < 3).length]].map(([k, v]) => `<div><b>${v}</b><span>${k}</span></div>`).join('')}</div>
      <div class="chips" role="tablist">${['Todas', 'Pendientes', 'Con resultados', 'Hijas'].map((c) => `<button class="${pFilter === c ? 'on' : ''}" data-f="${c}">${c}</button>`).join('')}</div>
      <div class="list">${list.map(sampleRow).join('') || `<p class="empty">${all.length ? 'Nada con este filtro.' : `Agrega tu primer(a) ${esc(p.meta.tpl.unit.toLowerCase())} con el botón + o importa una planilla.`}</p>`}</div>
      <div class="row-acts">${canEdit(id) ? `<a class="btn ghost" href="#/importar?p=${id}">${ICON.up} Importar</a>` : ''}<button class="btn ghost" data-sheet="exportar">${ICON.exp} Exportar</button><a class="btn ghost" href="#/mapa?p=${id}">${ICON.pin} Mapa</a></div>
      <a class="btn ghost block" href="#/etiquetas/${id}">${ICON.qr} Imprimir etiquetas QR</a>`;
    $$('[data-f]').forEach((b) => b.addEventListener('click', () => { pFilter = b.dataset.f; project(id); }));
    curP = id;
  }
  let curP = null;
  const roleName = (r) => ({ owner: 'Dueño', editor: 'Editor', reader: 'Lector' }[r] || r);

  // ---------- muestra ----------
  function fieldsOf(pid) { const t = (P(pid).meta.tpl || TEMPLATES['Otra disciplina']); return t.fields || []; }
  const getF = (d, k) => (k.startsWith('x:') ? (d.x || {})[k.slice(2)] : d[k]);
  function sample(id) {
    const s = cache.items[id]; if (!s || s.deleted || !P(s.p)) return home();
    const d = s.data, p = P(s.p), parent = d.parent && cache.items[d.parent], kids = itemsOf(s.p).filter((k) => k.data.parent === id), ed = canEdit(s.p);
    const hist = (cache.logs[s.p] || []).filter((e) => e.sid === id);
    view.innerHTML = `<header class="top"><a class="iconbtn" href="#/p/${p.id}" aria-label="Volver">${ICON.back}</a><span class="top-t">${esc(p.meta.name)}</span><span class="top-r">${ed ? `<a class="iconbtn" href="#/editar/${id}" aria-label="Editar">${ICON.edit}</a>` : ''}<a class="iconbtn" href="#/qr/${id}" aria-label="Etiqueta QR">${ICON.qr}</a></span></header>
      <p class="date">${fmtD(d.date)} · ${av(d.by || s.updated_by, 'xs')} ${esc(nameOf(d.by || s.updated_by).split(' ')[0])}${s.local ? ' · <span class="pend-txt">por subir</span>' : ''}</p>
      <h1 class="big">${esc(d.code)}</h1>
      <p class="lead">${esc(d.litho || d.unit || '')}</p>
      ${parent ? `<a class="parent" href="#/s/${parent.id}">${esc(d.kind || 'Submuestra')} de <b>${esc(parent.data.code)}</b></a>` : ''}
      <div class="photos">${(d.photos || []).map((ph) => `<button class="ph img" data-photo="${esc(ph.path)}" data-p="${s.p}" data-view="${esc(ph.path)}" aria-label="Foto ${esc(ph.name || '')}"></button>`).join('')}${ed ? `<label class="ph add">${ICON.cam}<span>Agregar foto</span><input type="file" accept="image/*" multiple hidden id="add-photo"></label>` : ''}</div>
      <dl class="facts">${d.lat != null && d.lat !== '' ? `<div><dt>Coordenadas</dt><dd>${(+d.lat).toFixed(5)}, ${(+d.lon).toFixed(5)}${d.alt ? ` · ${esc(d.alt)} m` : ''}</dd></div>` : ''}${fieldsOf(s.p).filter((f) => f.k !== 'desc' && getF(d, f.k)).map((f) => `<div><dt>${esc(f.l)}</dt><dd>${esc(getF(d, f.k))}</dd></div>`).join('')}</dl>
      ${d.desc ? `<p class="desc">${esc(d.desc)}</p>` : ''}
      <div class="sec"><h2>Análisis</h2>${ed ? '<button class="link" data-sheet="nuevo-analisis">Agregar</button>' : ''}</div>
      ${(d.analyses || []).map((a, ai) => `<section class="tl-card">
          <div class="tl-h"><div><b>${esc(a.t)}</b><span>${esc(a.lab || 'Sin laboratorio')}</span></div><span class="tag ${a.st === 3 ? 'ok' : ''}">${STEPS[a.st]}</span></div>
          <ol class="tl">${STEPS.map((st, i) => `<li class="${i < a.st ? 'done' : i === a.st ? 'now' : ''}"><span class="node"></span><div><b>${st}</b><span>${a.d[i] ? fmtD(a.d[i]) : i === a.st + 1 && ed ? `<button class="mini" data-adv="${ai}">Marcar</button>` : '—'}</span></div></li>`).join('')}</ol>
          ${resultsHtml(a)}
          ${(a.files || []).map((f, fi) => `<button class="file" data-af="${ai}:${fi}">${ICON.file} ${esc(f.name)}</button>`).join('')}
          ${ed ? `<div class="tl-acts">${a.st > 0 ? `<button class="link sm" data-undo="${ai}">Deshacer paso</button>` : ''}<label class="link sm">Adjuntar archivo<input type="file" hidden data-attach="${ai}"></label><button class="link sm" data-labedit="${ai}">Laboratorio</button><button class="link sm danger" data-adel="${ai}">Quitar</button></div>` : ''}
        </section>`).join('') || '<p class="empty">Sin análisis todavía.</p>'}
      ${(d.files || []).length ? `<div class="sec"><h2>Archivos</h2></div>${d.files.map((f, fi) => `<button class="file" data-sf="${fi}">${ICON.file} ${esc(f.name)}</button>`).join('')}` : ''}
      <div class="sec"><h2>Submuestras</h2>${ed ? '<button class="link" data-sheet="hija">Agregar</button>' : ''}</div>
      <div class="list">${kids.map(sampleRow).join('') || `<p class="empty">${esc((P(s.p).meta.tpl.kids || []).join(', ') || 'Cortes, polvos o concentrados')} que salgan de este registro aparecerán aquí.</p>`}</div>
      ${hist.length ? `<div class="sec"><h2>Historial</h2></div><ul class="hist">${hist.map((e) => `<li><b>${esc(nameOf(e.user_id).split(' ')[0])}</b> ${esc(e.text)} · ${ago(e.created_at)}</li>`).join('')}</ul>` : ''}
      ${ed ? `<button class="link danger" id="del-s" style="margin-top:20px">Eliminar ${esc(P(s.p).meta.tpl.unit.toLowerCase())}</button>` : ''}`;
    curS = id; curP = s.p;
    paintPhotos(view);
    const save = (msg) => { putItem(s.p, 'sample', s.data, id); if (msg) logAct(s.p, msg, id); sample(id); };
    $$('[data-adv]').forEach((b) => b.addEventListener('click', () => { const a = d.analyses[+b.dataset.adv]; const dt = prompt(`Fecha de "${STEPS[a.st + 1]}" (AAAA-MM-DD)`, today()); if (!dt) return; a.st++; a.d[a.st] = dt.slice(0, 10); save(`marcó ${a.t}: ${STEPS[a.st]}`); }));
    $$('[data-undo]').forEach((b) => b.addEventListener('click', () => { const a = d.analyses[+b.dataset.undo]; a.d[a.st] = ''; a.st--; save(); }));
    $$('[data-adel]').forEach((b) => b.addEventListener('click', () => { const a = d.analyses[+b.dataset.adel]; if (!confirm(`¿Quitar ${a.t}?`)) return; d.analyses.splice(+b.dataset.adel, 1); save(`quitó ${a.t}`); }));
    $$('[data-labedit]').forEach((b) => b.addEventListener('click', () => { const a = d.analyses[+b.dataset.labedit]; const v = prompt('Laboratorio', a.lab || ''); if (v == null) return; a.lab = v.trim().slice(0, 60); save(); }));
    $$('[data-attach]').forEach((inp) => inp.addEventListener('change', async () => { const f = inp.files[0]; if (!f) return; const a = d.analyses[+inp.dataset.attach]; const meta = await storeFile(s.p, new Uint8Array(await f.arrayBuffer()), f.name, f.type); (a.files = a.files || []).push(meta); save(`adjuntó ${f.name}`); }));
    $$('[data-af]').forEach((b) => b.addEventListener('click', () => { const [ai, fi] = b.dataset.af.split(':').map(Number); openFile(s.p, d.analyses[ai].files[fi]); }));
    $$('[data-sf]').forEach((b) => b.addEventListener('click', () => openFile(s.p, d.files[+b.dataset.sf])));
    $$('[data-view]').forEach((b) => b.addEventListener('click', () => { const ph = d.photos.find((x) => x.path === b.dataset.view); openSheet('foto', ph); }));
    const ap = $('#add-photo'); if (ap) ap.addEventListener('change', async () => { const fs = [...ap.files]; for (const f of fs) { const bytes = await compressImage(f); (d.photos = d.photos || []).push(await storeFile(s.p, bytes, f.name, 'image/jpeg')); } save(`agregó ${fs.length} ${fs.length === 1 ? 'foto' : 'fotos'}`); });
    const del = $('#del-s'); if (del) del.addEventListener('click', () => { if (!confirm(`¿Eliminar ${d.code}? No se puede deshacer.`)) return; delItem(id); logAct(s.p, `eliminó ${d.code}`); location.hash = `#/p/${s.p}`; });
  }
  let curS = null;
  function resultsHtml(a) {
    const ts = a.tables || [];
    if (!ts.length) return a.res ? `<details class="res"><summary>Datos de resultados</summary><dl>${Object.entries(a.res).slice(0, 60).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></details>` : '';
    return ts.map((t) => t.rows.length === 1
      ? `<details class="res"><summary>Resultados · ${esc(t.src)}</summary><dl>${t.cols.map((h, i) => [h, t.rows[0][i]]).filter(([, v]) => String(v).trim()).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></details>`
      : `<details class="res"><summary>${t.rows.length} filas · ${esc(t.src)}</summary><div class="res-tbl"><table><tr>${t.cols.map((h) => `<th>${esc(h)}</th>`).join('')}</tr>${t.rows.map((r) => `<tr>${r.map((v) => `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</table></div></details>`).join('');
  }

  // ---------- formulario ----------
  function nextCode(pid) {
    const pre = P(pid).meta.prefix || ini(me.name), yy = String(new Date().getFullYear()).slice(2);
    const nums = itemsOf(pid).map((s) => (s.data.code || '').match(new RegExp(`^${pre}-${yy}-(\\d+)$`))).filter(Boolean).map((m) => +m[1]);
    return `${pre}-${yy}-${String((nums.length ? Math.max(...nums) : 0) + 1).padStart(3, '0')}`;
  }
  function form(id, pidArg, parentId, kind) {
    const ex = id && cache.items[id];
    const editable = projects().filter((p) => canEdit(p.id));
    if (!editable.length) { toast('Primero crea un proyecto o pide permiso de edición'); location.hash = '#/'; return; }
    let pid = ex ? ex.p : pidArg && canEdit(pidArg) ? pidArg : curP && canEdit(curP) ? curP : editable[0].id;
    const parent = parentId && cache.items[parentId];
    const d = ex ? JSON.parse(JSON.stringify(ex.data)) : { code: parent ? `${parent.data.code}-${(kind || 'S').slice(0, 1).toUpperCase()}` : nextCode(pid), date: today(), lat: parent ? parent.data.lat : '', lon: parent ? parent.data.lon : '', alt: '', analyses: [], photos: [], x: {}, by: user.id, parent: parentId || '', kind: kind || '' };
    if (parent && !ex) { d.unit = parent.data.unit; d.litho = kind ? `${kind} de ${parent.data.code}` : parent.data.litho; }
    const draw = () => {
      const t = P(pid).meta.tpl;
      view.innerHTML = `<header class="top"><a class="iconbtn" href="${ex ? `#/s/${id}` : parent ? `#/s/${parent.id}` : `#/p/${pid}`}" aria-label="Cancelar">${ICON.back}</a><span class="top-t">${ex ? 'Editar' : parent ? `Nueva ${esc(kind || 'submuestra').toLowerCase()}` : `Nuevo registro`}</span><span></span></header>
        <form class="form" id="sf">
          ${ex || parent ? '' : `<label class="fl"><span>Proyecto</span><select id="f-p">${editable.map((p) => `<option value="${p.id}" ${p.id === pid ? 'selected' : ''}>${esc(p.meta.name)}</option>`).join('')}</select></label>`}
          <div class="two"><label class="fl"><span>Código</span><input id="f-code" value="${esc(d.code)}" required maxlength="40"></label><label class="fl"><span>Fecha</span><input id="f-date" type="date" value="${esc(d.date)}"></label></div>
          <div class="gps-card dark">${hyphae(5, 360, 120, 3)}<div>${ICON.gps}<b id="f-gpsv">${d.lat !== '' && d.lat != null ? `${(+d.lat).toFixed(5)}, ${(+d.lon).toFixed(5)}` : 'Sin coordenadas'}</b><span id="f-gpsa">${d.alt ? `${esc(d.alt)} m s.n.m.` : 'Toca para usar tu ubicación'}</span></div><button class="btn light sm" type="button" id="f-gps">Ubicar</button></div>
          <div class="two"><label class="fl"><span>Latitud</span><input id="f-lat" inputmode="decimal" value="${esc(d.lat)}" placeholder="-23.9"></label><label class="fl"><span>Longitud</span><input id="f-lon" inputmode="decimal" value="${esc(d.lon)}" placeholder="-70.4"></label></div>
          ${t.fields.map((f, i) => f.k === 'desc' ? `<label class="fl"><span>${esc(f.l)}</span><textarea data-fk="${esc(f.k)}" rows="3">${esc(getF(d, f.k) || '')}</textarea></label>` : `<label class="fl"><span>${esc(f.l)}</span><input data-fk="${esc(f.k)}" value="${esc(getF(d, f.k) || '')}" maxlength="200"></label>`).join('')}
          ${ex ? '' : `<label class="fl"><span>Análisis previstos</span></label><div class="chips wrap" id="f-an">${t.analyses.map((a) => `<button type="button" data-a="${esc(a)}">${esc(a)}</button>`).join('')}</div>`}
          <button class="btn pri block" type="submit">Guardar</button>
          <p class="note">Sin señal se guarda en el teléfono y se sube al volver a tener conexión.</p>
        </form>`;
      const fp = $('#f-p'); if (fp) fp.addEventListener('change', () => { collect(); pid = fp.value; if (!ex) d.code = nextCode(pid); draw(); });
      $$('#f-an button').forEach((b) => b.addEventListener('click', () => b.classList.toggle('on')));
      $('#f-gps').addEventListener('click', () => {
        if (!navigator.geolocation) { toast('Este equipo no tiene GPS disponible'); return; }
        $('#f-gpsa').textContent = 'Buscando señal GPS…';
        navigator.geolocation.getCurrentPosition((pos) => { const c = pos.coords; $('#f-lat').value = c.latitude.toFixed(6); $('#f-lon').value = c.longitude.toFixed(6); d.alt = c.altitude != null ? Math.round(c.altitude) : d.alt; $('#f-gpsv').textContent = `${c.latitude.toFixed(5)}, ${c.longitude.toFixed(5)}`; $('#f-gpsa').textContent = `Precisión ± ${Math.round(c.accuracy)} m${c.altitude != null ? ` · ${Math.round(c.altitude)} m s.n.m.` : ''}`; },
          (err) => { $('#f-gpsa').textContent = err.code === 1 ? 'Permiso de ubicación denegado' : 'No se pudo obtener la ubicación'; }, { enableHighAccuracy: true, timeout: 20000 });
      });
      $('#sf').addEventListener('submit', (e) => {
        e.preventDefault(); collect();
        if (!d.code) { toast('Falta el código'); return; }
        if (itemsOf(pid).some((s) => s.id !== id && squash(s.data.code) === squash(d.code)) && !confirm(`Ya existe ${d.code} en este proyecto. ¿Guardar igual?`)) return;
        if (!ex) d.analyses = $$('#f-an button.on').map((b) => ({ id: M.uuid(), t: b.dataset.a, lab: '', st: 0, d: [d.date] }));
        const it = putItem(pid, 'sample', d, id || M.uuid());
        logAct(pid, ex ? `editó ${d.code}` : parent ? `creó ${d.code} desde ${parent.data.code}` : `registró ${d.code}`, it.id);
        location.hash = `#/s/${it.id}`;
      });
    };
    const collect = () => {
      d.code = $('#f-code').value.trim(); d.date = $('#f-date').value || today();
      const la = $('#f-lat').value.trim().replace(',', '.'), lo = $('#f-lon').value.trim().replace(',', '.'); d.lat = la === '' ? '' : +la; d.lon = lo === '' ? '' : +lo;
      $$('[data-fk]').forEach((el) => { const k = el.dataset.fk, v = el.value.trim(); if (k.startsWith('x:')) { d.x = d.x || {}; d.x[k.slice(2)] = v; } else d[k] = v; });
    };
    draw();
  }

  // ---------- lista y mapa ----------
  function samplesView(filter) {
    const all = samplesAll(), ps = projects();
    view.innerHTML = `<header class="page-h"><h1>Muestras</h1><p>${all.length} en ${ps.length} ${ps.length === 1 ? 'proyecto' : 'proyectos'}</p></header>
      <label class="search"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input id="sq" type="search" placeholder="Buscar" autocomplete="off"></label>
      <div id="sl"></div>`;
    const draw = () => { const t = norm($('#sq').value).trim(); $('#sl').innerHTML = ps.map((p) => { const ss = itemsOf(p.id).filter((s) => (filter !== 'pend' || (s.data.analyses || []).some((a) => a.st < 3)) && (!t || norm([s.data.code, s.data.unit, s.data.litho, s.data.desc].join(' ')).includes(t))); return ss.length ? `<div class="sec"><h2>${esc(p.meta.name)}</h2><span class="muted">${ss.length}</span></div><div class="list">${ss.map(sampleRow).join('')}</div>` : ''; }).join('') || '<p class="empty">Sin resultados.</p>'; };
    $('#sq').addEventListener('input', draw); draw();
  }
  let leafP = null;
  function leaflet() {
    if (window.L) return Promise.resolve(window.L); if (leafP) return leafP;
    leafP = new Promise((ok, fail) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css'; document.head.appendChild(l); const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js'; s.onload = () => ok(window.L); s.onerror = () => { leafP = null; fail(new Error('Sin conexión para cargar el mapa')); }; document.head.appendChild(s); });
    return leafP;
  }
  async function mapView(pid) {
    const ss = (pid ? itemsOf(pid) : samplesAll()).filter((s) => s.data.lat !== '' && s.data.lat != null && !isNaN(+s.data.lat) && !s.data.parent);
    view.innerHTML = `<header class="page-h"><h1>Mapa</h1><p>${pid && P(pid) ? esc(P(pid).meta.name) : 'Todos tus proyectos'} · ${ss.length} con coordenadas</p></header><div class="mapbox" id="map"></div><div class="legend">${projects().map((p, i) => `<span><i class="${i % 2 ? 'alt' : ''}"></i>${esc(p.meta.name)}</span>`).join('')}</div>`;
    try {
      const L = await leaflet(); const map = L.map('map', { zoomControl: false, attributionControl: true });
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© OpenStreetMap' }).addTo(map);
      const ids = projects().map((p) => p.id); const pts = [];
      ss.forEach((s) => { const alt = ids.indexOf(s.p) % 2; const m = L.circleMarker([+s.data.lat, +s.data.lon], { radius: 7, color: alt ? '#2A2B2E' : '#fff', weight: 3, fillColor: alt ? '#fff' : '#2A2B2E', fillOpacity: 1 }).addTo(map); m.bindTooltip(esc(s.data.code), { direction: 'top' }); m.on('click', () => { location.hash = `#/s/${s.id}`; }); pts.push([+s.data.lat, +s.data.lon]); });
      if (pts.length) map.fitBounds(pts, { padding: [40, 40], maxZoom: 14 }); else map.setView([-23.65, -70.4], 8);
    } catch (e) { $('#map').innerHTML = `<p class="map-note">${esc(e.message)}</p>`; }
  }

  // ---------- QR ----------
  let qrP = null;
  function qrLib() { if (window.qrcode) return Promise.resolve(window.qrcode); if (qrP) return qrP; qrP = new Promise((ok, fail) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js'; s.onload = () => ok(window.qrcode); s.onerror = () => { qrP = null; fail(new Error('Sin conexión para generar el QR')); }; document.head.appendChild(s); }); return qrP; }
  async function qrSvg(text) { const q = (await qrLib())(0, 'M'); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); }
  async function qrView(id) {
    const s = cache.items[id]; if (!s) return home();
    view.innerHTML = `<header class="top"><a class="iconbtn" href="#/s/${id}" aria-label="Volver">${ICON.back}</a><span class="top-t">Etiqueta</span><span></span></header><div class="labels" id="lbls"></div>
      <div class="row-acts noprint"><button class="btn pri" id="pr">Imprimir</button></div><p class="note noprint">El QR abre este registro, solo para miembros del proyecto. Con la cámara del celular basta para escanearlo.</p>`;
    $('#pr').addEventListener('click', () => window.print());
    $('#lbls').innerHTML = await labelHtml(s).catch((e) => `<p class="empty">${esc(e.message)}</p>`);
  }
  async function labelHtml(s) { return `<div class="label-card"><div class="qrbox">${await qrSvg(`${BASE}#/s/${s.id}`)}</div><div><b>${esc(s.data.code)}</b><span>${esc(s.data.litho || s.data.unit || '')}</span><span>${fmtD(s.data.date)}${s.data.lat !== '' && s.data.lat != null ? ` · ${(+s.data.lat).toFixed(4)}, ${(+s.data.lon).toFixed(4)}` : ''}</span><span>${esc(P(s.p).meta.name)}</span></div></div>`; }
  async function labelsView(pid) {
    const ss = itemsOf(pid).sort((a, b) => (a.data.code || '').localeCompare(b.data.code || ''));
    view.innerHTML = `<header class="top noprint"><a class="iconbtn" href="#/p/${pid}" aria-label="Volver">${ICON.back}</a><span class="top-t">${ss.length} etiquetas</span><button class="btn pri sm" id="pr">Imprimir</button></header><div class="labels grid" id="lbls"><p class="empty">Generando…</p></div>`;
    $('#pr').addEventListener('click', () => window.print());
    try { const parts = []; for (const s of ss) parts.push(await labelHtml(s)); $('#lbls').innerHTML = parts.join(''); } catch (e) { $('#lbls').innerHTML = `<p class="empty">${esc(e.message)}</p>`; }
  }

  // ---------- exportar ----------
  function download(name, text, type) { const url = URL.createObjectURL(new Blob([text], { type })); const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 3000); }
  function exportCSV(pid) {
    const p = P(pid), ss = itemsOf(pid), fs = fieldsOf(pid), ans = [...new Set(ss.flatMap((s) => (s.data.analyses || []).map((a) => a.t)))];
    const head = ['Código', 'Fecha', 'Latitud', 'Longitud', 'Altura', ...fs.map((f) => f.l), 'Proviene de', ...ans];
    const q = (v) => { const s = String(v ?? ''); return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    const rows = ss.map((s) => { const d = s.data; return [d.code, d.date, d.lat, d.lon, d.alt, ...fs.map((f) => getF(d, f.k) || ''), d.parent && cache.items[d.parent] ? cache.items[d.parent].data.code : '', ...ans.map((t) => { const a = (d.analyses || []).find((x) => x.t === t); return a ? STEPS[a.st] : ''; })].map(q).join(','); });
    download(`${p.meta.name.replace(/[^\w\- ]+/g, '')}.csv`, '﻿' + [head.map(q).join(','), ...rows].join('\n'), 'text/csv');
  }
  function exportGeo(pid) {
    const p = P(pid), fs = fieldsOf(pid);
    const feats = itemsOf(pid).filter((s) => s.data.lat !== '' && s.data.lat != null).map((s) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [+s.data.lon, +s.data.lat] }, properties: Object.assign({ codigo: s.data.code, fecha: s.data.date }, ...fs.map((f) => ({ [f.l]: getF(s.data, f.k) || '' })), { analisis: (s.data.analyses || []).map((a) => `${a.t}: ${STEPS[a.st]}`).join('; ') }) }));
    download(`${p.meta.name.replace(/[^\w\- ]+/g, '')}.geojson`, JSON.stringify({ type: 'FeatureCollection', features: feats }, null, 1), 'application/geo+json');
  }

  // ---------- importar ----------
  let xlsxP = null;
  function xlsx() { if (window.XLSX) return Promise.resolve(window.XLSX); if (xlsxP) return xlsxP; xlsxP = new Promise((ok, fail) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'; s.onload = () => ok(window.XLSX); s.onerror = () => { xlsxP = null; fail(new Error('Necesitas conexión para leer planillas Excel la primera vez')); }; document.head.appendChild(s); }); return xlsxP; }
  // Lee una planilla en cualquier formato razonable: busca la fila de encabezados (la más completa de las primeras),
  // recuerda los títulos agrupadores de arriba (celdas combinadas) y permite elegir la hoja.
  function toTable(arr, sheet, sheets) {
    const cnt = (r) => (r || []).filter((x) => String(x ?? '').trim()).length;
    const top = arr.slice(0, 15); let hi = 0, best = -1;
    top.forEach((r, i) => { const c = cnt(r); if (c > best) { best = c; hi = i; } });
    const width = Math.max(...arr.slice(hi, hi + 50).map((r) => (r || []).length), 0);
    const clean = (h) => String(h ?? '').replace(/\s+/g, ' ').trim();
    const raw = Array.from({ length: width }, (_, i) => clean((arr[hi] || [])[i]));
    // títulos agrupadores: la fila de arriba, arrastrando el último título hacia la derecha (celdas combinadas)
    const groups = []; if (hi > 0) { let g = ''; for (let i = 0; i < width; i++) { const v = clean((arr[hi - 1] || [])[i]); if (v) g = v; groups.push(g); } }
    const seen = {}, head = raw.map((h, i) => { let x = h || `Columna ${i + 1}`; if (seen[x]) x = `${x} (${++seen[x]})`; else seen[x] = 1; return x; });
    const rows = arr.slice(hi + 1).filter((r) => cnt(r) >= 2).map((r) => Object.fromEntries(head.map((h, i) => [h, clean((r || [])[i])])));
    const used = head.filter((h) => rows.some((r) => r[h]));
    return { head: used, groups: Object.fromEntries(head.map((h, i) => [h, groups[i] || ''])), rows, sheet, sheets };
  }
  async function readTable(file, sheetName) {
    if (/\.(csv|txt|tsv)$/i.test(file.name)) {
      const text = (await file.text()).replace(/^﻿/, ''); const l0 = text.split('\n').slice(0, 5).join('\n');
      const sep = /\t/.test(l0) ? '\t' : (l0.match(/;/g) || []).length > (l0.match(/,/g) || []).length ? ';' : ',';
      const rows = []; let row = [], cur = '', inQ = false;
      for (let i = 0; i < text.length; i++) { const c = text[i]; if (inQ) { if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') inQ = false; else cur += c; } else if (c === '"' && cur === '') inQ = true; else if (c === sep) { row.push(cur); cur = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; } else cur += c; }
      if (cur || row.length) { row.push(cur); rows.push(row); }
      return toTable(rows, '', []);
    }
    const X = await xlsx(); const wb = X.read(await file.arrayBuffer(), { type: 'array', cellDates: true });
    const data = (n) => X.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: false, defval: '' });
    // por defecto, la hoja con más filas con datos
    const sheets = wb.SheetNames.map((n) => ({ n, rows: data(n).filter((r) => r.some((x) => String(x).trim())).length }));
    const pick = sheetName || sheets.slice().sort((x, y) => y.rows - x.rows)[0].n;
    return toTable(data(pick), pick, sheets);
  }
  // Reconoce columnas por palabras clave (español e inglés), sin importar unidades ni texto extra.
  const KEYS = [
    ['code', /^(codigo|code|sample|samples|sampleid|muestra|muestras|idmuestra|id|nombredemuestra|specimen|especimen)$|^(sample|muestra)(id|code|codigo|name|nombre|no|n)$/],
    ['date', /^(fecha|date)|samplingdate|fechademuestreo|collected/],
    ['utmE', /^(easting|este|utme|xutm|coordeste)|^e(utm|m)?$/],
    ['utmN', /^(northing|norte|utmn|yutm|coordnorte)|^n(utm|m)?$/],
    ['lat', /^(lat|latitud|latitude|y)$|^lat(itud|itude)?(deg|dd|wgs84)?/],
    ['lon', /^(lon|lng|long|longitud|longitude|x)$|^lon(gitud|gitude)?(deg|dd|wgs84)?/],
    ['alt', /^(alt|altura|altitud|elevacion|elevation|z|msnm|cota)/],
    ['litho', /litolog|litholog|rockname|rocktype|tipoderoca|nombreroca|^roca$|^tipo$|taxon|especie|compuesto|^material/],
    ['unit', /unidad|unit|formacion|formation|^fm|habitat|matriz|^capa/],
    ['strike', /rumbo|strike|actitud|^dip|manteo/],
    ['desc', /descrip|^notas?$|^notes?$|^obs|observac|comentario/],
    ['where', /caja|^box|ubicacion|donde|almacen|storage|bodega/],
  ];
  const YESNO = /^(s[ií]|si|yes|y|no|n|x|1|0|true|false|✓|✔|-)$/i;
  function guessMap(tb, fields) {
    const has = (k) => ['code', 'date', 'lat', 'lon', 'alt', 'utmE', 'utmN'].includes(k) || fields.some((f) => f.k === k);
    const taken = new Set(), map = {};
    for (const h of tb.head) {
      const s = squash(h.replace(/\(.*?\)/g, '')) || squash(h);
      const vals = tb.rows.map((r) => r[h]).filter(Boolean);
      let k = '';
      const f = fields.find((ff) => squash(ff.l) === s); if (f && !taken.has(f.k)) k = f.k;
      if (!k) for (const [key, re] of KEYS) if (re.test(s) && has(key) && !taken.has(key)) { k = key; break; }
      if (!k && vals.length && vals.filter((v) => YESNO.test(v)).length / vals.length >= 0.8) k = 'an';
      if (!k && vals.length) k = 'new';
      if (k && !['an', 'new'].includes(k)) taken.add(k);
      map[h] = k;
    }
    return map;
  }
  // UTM → latitud/longitud (WGS84)
  function utmToLatLon(E, N, zone, south) {
    const a = 6378137, f = 1 / 298.257223563, k0 = 0.9996, e2 = f * (2 - f), ep2 = e2 / (1 - e2);
    const x = E - 500000, y = south ? N - 10000000 : N, m = y / k0, mu = m / (a * (1 - e2 / 4 - 3 * e2 * e2 / 64 - 5 * e2 ** 3 / 256));
    const e1 = (1 - Math.sqrt(1 - e2)) / (1 + Math.sqrt(1 - e2));
    const p1 = mu + (3 * e1 / 2 - 27 * e1 ** 3 / 32) * Math.sin(2 * mu) + (21 * e1 * e1 / 16 - 55 * e1 ** 4 / 32) * Math.sin(4 * mu) + (151 * e1 ** 3 / 96) * Math.sin(6 * mu) + (1097 * e1 ** 4 / 512) * Math.sin(8 * mu);
    const n1 = a / Math.sqrt(1 - e2 * Math.sin(p1) ** 2), t1 = Math.tan(p1) ** 2, c1 = ep2 * Math.cos(p1) ** 2, r1 = a * (1 - e2) / (1 - e2 * Math.sin(p1) ** 2) ** 1.5, d = x / (n1 * k0);
    const lat = p1 - (n1 * Math.tan(p1) / r1) * (d * d / 2 - (5 + 3 * t1 + 10 * c1 - 4 * c1 * c1 - 9 * ep2) * d ** 4 / 24 + (61 + 90 * t1 + 298 * c1 + 45 * t1 * t1 - 252 * ep2 - 3 * c1 * c1) * d ** 6 / 720);
    const lon = (d - (1 + 2 * t1 + c1) * d ** 3 / 6 + (5 - 2 * c1 + 28 * t1 - 3 * c1 * c1 + 8 * ep2 + 24 * t1 * t1) * d ** 5 / 120) / Math.cos(p1);
    return [lat * 180 / Math.PI, (zone - 1) * 6 - 180 + 3 + lon * 180 / Math.PI];
  }
  const parseCoord = (v) => { if (v == null || v === '') return ''; const s = String(v).trim().replace(',', '.'); const n = parseFloat(s); if (!isNaN(n) && /^-?\d+(\.\d+)?$/.test(s)) return n; const m = s.match(/(-?\d+)[°º\s]+(\d+)['’\s]*([\d.]+)?["”]?\s*([NSEWOnsewo])?/); if (m) { let x = +m[1] + (+m[2] || 0) / 60 + (+m[3] || 0) / 3600; if (/[SWOswo]/.test(m[4] || '') || m[1].startsWith('-')) x = -Math.abs(x); return x; } return isNaN(n) ? '' : n; };
  const parseDate = (v) => { if (!v) return ''; const s = String(v).trim(); let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`; m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/); if (m) { const y = m[3].length === 2 ? '20' + m[3] : m[3]; return `${y}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`; } return ''; };

  function importer(kind, pidArg) {
    const editable = projects().filter((p) => canEdit(p.id));
    if (!editable.length) { toast('Primero crea un proyecto'); location.hash = '#/'; return; }
    let pid = pidArg && canEdit(pidArg) ? pidArg : curP && canEdit(curP) ? curP : editable[0].id;
    const head = `<header class="top"><a class="iconbtn" href="${kind ? `#/importar?p=${pid}` : `#/p/${pid}`}" aria-label="Volver">${ICON.back}</a><span class="top-t">Importar</span><span></span></header>`;
    const projSel = `<label class="fl"><span>Proyecto</span><select id="i-p">${editable.map((p) => `<option value="${p.id}" ${p.id === pid ? 'selected' : ''}>${esc(p.meta.name)}</option>`).join('')}</select></label>`;
    const bindP = () => { const s = $('#i-p'); if (s) s.addEventListener('change', () => { pid = s.value; }); };
    if (!kind) {
      view.innerHTML = `${head}<h1 class="big" style="font-size:30px">Trae lo que ya tienes</h1><p class="lead">Desde el celular o el computador. Todo se cifra antes de subir.</p>
        <div class="imp">${[['excel', 'Planilla Excel o CSV', 'Cada fila se convierte en un registro. Tú eliges qué columna es qué.', 'XLS'], ['fotos', 'Fotos', 'Se asocian solas si el nombre del archivo tiene el código. Las demás las asignas con un toque.', 'JPG'], ['resultados', 'Resultados de laboratorio', 'Si la tabla tiene una columna con códigos, cada fila queda en su registro y el análisis pasa a Resultados.', 'LAB']].map(([k, t, dd, tag]) => `<a class="imp-card ${k === 'excel' ? 'dark' : ''}" href="#/importar/${k}?p=${pid}">${k === 'excel' ? hyphae(17, 360, 160, 3) : ''}<span class="imp-tag">${tag}</span><div><b>${t}</b><span>${dd}</span></div></a>`).join('')}</div>`;
      return;
    }
    if (kind === 'excel' || kind === 'resultados') {
      view.innerHTML = `${head}${projSel}<label class="drop"><input type="file" accept=".xlsx,.xls,.csv,.tsv,.txt" hidden id="i-file">${ICON.up}<b>Elige la planilla</b><span>Excel (.xlsx, .xls) o CSV</span></label><div id="i-out"></div>`;
      bindP();
      $('#i-file').addEventListener('change', async (e) => {
        const f = e.target.files[0]; if (!f) return; $('#i-out').innerHTML = '<p class="empty">Leyendo…</p>';
        try { const tb = await readTable(f); if (!tb.rows.length) throw new Error('La planilla no tiene filas'); (kind === 'excel' ? mapTable : matchResults)(pid, f.name, tb, f); }
        catch (err) { $('#i-out').innerHTML = `<div class="warn-box"><b>No se pudo leer</b><span>${esc(err.message)}</span></div>`; }
      });
      return;
    }
    if (kind === 'fotos') {
      view.innerHTML = `${head}${projSel}<label class="drop"><input type="file" accept="image/*" multiple hidden id="i-file">${ICON.cam}<b>Elige las fotos</b><span>Si el nombre del archivo tiene el código (MN-25-014_afloramiento.jpg), se asocian solas.</span></label><div id="i-out"></div>`;
      bindP();
      $('#i-file').addEventListener('change', (e) => matchPhotos(pid, [...e.target.files]));
    }
  }
  function mapTable(pid, fname, tb, file) {
    const fields = fieldsOf(pid);
    const opts = [['', 'No importar'], ['code', 'Código'], ['date', 'Fecha'], ['lat', 'Latitud'], ['lon', 'Longitud'], ['utmE', 'UTM Este'], ['utmN', 'UTM Norte'], ['alt', 'Altura'], ...fields.map((f) => [f.k, f.l]), ['an', 'Análisis (columna sí/no)'], ['new', 'Campo nuevo con este nombre']];
    const map = guessMap(tb, fields);
    const zm = tb.head.join(' ').match(/(?:utm|zona|zone)\s*(\d{1,2})\s*([a-z])?/i);
    let zone = zm ? +zm[1] : 19, south = !(zm && zm[2] && /^n$/i.test(zm[2]));
    const label = (h) => h.replace(/\s*\((yes\/no|s[ií]\/no)\)\s*/i, '').trim();
    const draw = () => {
      const col = (k) => Object.keys(map).find((h) => map[h] === k);
      const codeCol = col('code');
      const codes = codeCol ? tb.rows.map((r) => squash(r[codeCol])) : [];
      const dup = codes.filter((c, i) => c && codes.indexOf(c) !== i).length, exist = codes.filter((c) => c && itemsOf(pid).some((s) => squash(s.data.code) === c)).length;
      const coordOk = (r) => (col('lat') && parseCoord(r[col('lat')]) !== '') || (col('utmE') && col('utmN') && r[col('utmE')] && r[col('utmN')]);
      const noC = tb.rows.filter((r) => !coordOk(r)).length, nNew = Object.values(map).filter((k) => k === 'new').length, nAn = Object.values(map).filter((k) => k === 'an').length;
      let lastG = null;
      $('#i-out').innerHTML = `<div class="file-pill">${ICON.file}<div><b>${esc(fname)}</b><span>${tb.sheet ? `Hoja "${esc(tb.sheet)}" · ` : ''}${tb.rows.length} filas · ${tb.head.length} columnas con datos</span></div></div>
        ${(tb.sheets || []).length > 1 ? `<label class="fl" style="margin-top:12px"><span>Hoja</span><select id="i-sheet">${tb.sheets.map((x) => `<option ${x.n === tb.sheet ? 'selected' : ''} value="${esc(x.n)}">${esc(x.n)} (${x.rows} filas)</option>`).join('')}</select></label>` : ''}
        <h3 class="tpl-h">Columnas</h3><p class="note" style="margin-top:0">Ya las ordené según sus nombres. Revisa y cambia lo que no calce.${nNew ? ` Las que no tienen campo se guardan como <b>campo nuevo</b> del proyecto, para no perder información.` : ''}</p>
        <div class="map-list">${tb.head.map((h) => { const g = tb.groups[h]; const gh = g && g !== lastG ? `<p class="map-grp">${esc(g)}</p>` : ''; lastG = g; const ex = tb.rows.map((r) => r[h]).find(Boolean) || ''; return `${gh}<div class="map-row"><span class="src" title="${esc(h)}">${esc(h)}<small>${esc(String(ex).slice(0, 40))}</small></span><span class="arrow">→</span><select class="dst" data-h="${esc(h)}">${opts.map(([k, l]) => `<option value="${k}" ${map[h] === k ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div>`; }).join('')}</div>
        ${col('utmE') || col('utmN') ? `<div class="two" style="margin-top:12px"><label class="fl"><span>Zona UTM</span><input id="i-zone" type="number" min="1" max="60" value="${zone}"></label><label class="fl"><span>Hemisferio</span><select id="i-hem"><option value="S" ${south ? 'selected' : ''}>Sur</option><option value="N" ${south ? '' : 'selected'}>Norte</option></select></label></div><p class="note" style="margin-top:0">Si una fila no trae latitud y longitud, se calculan desde UTM (WGS84).</p>` : ''}
        ${!codeCol ? '<div class="warn-box"><b>Falta la columna de código</b><span>Elige cuál columna tiene el código de cada registro.</span></div>' : dup || exist || noC ? `<div class="warn-box"><b>Para revisar</b><span>${[dup ? `${dup} códigos repetidos en la planilla` : '', exist ? `${exist} ya existen en el proyecto (se actualizarán)` : '', noC ? `${noC} filas sin coordenadas` : ''].filter(Boolean).join(' · ')}. Puedes importar igual y corregir después.</span></div>` : ''}
        <button class="btn pri block" id="i-go" ${codeCol ? '' : 'disabled'}>Importar ${tb.rows.length} registros${nAn ? ` · ${nAn} análisis` : ''}${nNew ? ` · ${nNew} campos nuevos` : ''}</button>`;
      $$('.dst').forEach((s) => s.addEventListener('change', () => { map[s.dataset.h] = s.value; draw(); }));
      const sh = $('#i-sheet'); if (sh) sh.addEventListener('change', async () => { try { mapTable(pid, fname, await readTable(file, sh.value), file); } catch (e) { toast(e.message); } });
      const zi = $('#i-zone'); if (zi) zi.addEventListener('change', () => { zone = Math.max(1, Math.min(60, +zi.value || 19)); });
      const hi = $('#i-hem'); if (hi) hi.addEventListener('change', () => { south = hi.value === 'S'; });
      const go = $('#i-go'); if (go) go.addEventListener('click', () => {
        // campos nuevos van a la plantilla del proyecto
        const p = P(pid), tpl = p.meta.tpl; let addF = 0;
        for (const [h, k] of Object.entries(map)) if (k === 'new') { const l = label(h).slice(0, 60); if (!tpl.fields.some((f) => f.k === 'x:' + l)) { tpl.fields.push({ k: 'x:' + l, l }); addF++; } map[h] = 'x:' + l; }
        if (Object.values(map).includes('utmE')) ['UTM Este', 'UTM Norte'].forEach((l) => { if (!tpl.fields.some((f) => f.k === 'x:' + l)) { tpl.fields.unshift({ k: 'x:' + l, l }); addF++; } });
        for (const [h, k] of Object.entries(map)) if (k === 'an') { const t = label(h); if (!tpl.analyses.includes(t)) tpl.analyses.push(t); }
        if (addF || Object.values(map).includes('an')) { if (!cache.queue.some((x) => x.t === 'meta' && x.p === pid)) cache.queue.push({ t: 'meta', p: pid }); }
        let n = 0, upd = 0;
        for (const r of tb.rows) {
          const code = String(r[codeCol] || '').trim(); if (!code) continue;
          const ex = itemsOf(pid).find((s) => squash(s.data.code) === squash(code));
          const d = ex ? JSON.parse(JSON.stringify(ex.data)) : { code, date: today(), lat: '', lon: '', alt: '', analyses: [], photos: [], x: {}, by: user.id, parent: '' };
          d.x = d.x || {}; d.analyses = d.analyses || [];
          let E = '', N = '';
          for (const [h, k] of Object.entries(map)) {
            const v = r[h]; if (!k || v === '' || v == null) continue;
            if (k === 'lat' || k === 'lon') d[k] = parseCoord(v); else if (k === 'date') d.date = parseDate(v) || d.date; else if (k === 'code') continue;
            else if (k === 'utmE') E = parseFloat(String(v).replace(',', '.')); else if (k === 'utmN') N = parseFloat(String(v).replace(',', '.'));
            else if (k === 'an') { const t = label(h); if (/^(s[ií]|si|x|yes|y|1|true|✓|✔)$/i.test(String(v).trim()) && !d.analyses.some((a) => a.t === t)) d.analyses.push({ id: M.uuid(), t, lab: '', st: 0, d: [d.date] }); }
            else if (k.startsWith('x:')) d.x[k.slice(2)] = v; else d[k] = v;
          }
          if ((d.lat === '' || d.lat == null) && isFinite(E) && isFinite(N) && E && N) { const [la, lo] = utmToLatLon(E, N, zone, south); d.lat = +la.toFixed(6); d.lon = +lo.toFixed(6); }
          if (isFinite(E) && E) { d.x['UTM Este'] = String(E); d.x['UTM Norte'] = String(N); }
          putItem(pid, 'sample', d, ex ? ex.id : M.uuid()); ex ? upd++ : n++;
        }
        saveCache(); kick();
        logAct(pid, `importó ${n} registros${upd ? ` y actualizó ${upd}` : ''} desde ${fname}`);
        toast(`Listo: ${n} nuevos${upd ? `, ${upd} actualizados` : ''}${addF ? ` · ${addF} campos nuevos` : ''}`); location.hash = `#/p/${pid}`;
      });
    };
    draw();
  }
  function matchPhotos(pid, files) {
    const ss = itemsOf(pid).map((s) => ({ s, k: squash(s.data.code) })).filter((x) => x.k.length >= 3).sort((a, b) => b.k.length - a.k.length);
    const list = files.map((f) => { const n = squash(f.name.replace(/\.[^.]+$/, '')); const hit = ss.find((x) => n.includes(x.k)); return { f, sid: hit ? hit.s.id : '' }; });
    const draw = () => {
      const ok = list.filter((x) => x.sid).length;
      $('#i-out').innerHTML = `<h1 class="big" style="font-size:26px;margin-top:14px">${list.length} ${list.length === 1 ? 'foto' : 'fotos'}</h1><p class="lead">${ok} ${ok === 1 ? 'asociada' : 'asociadas'} · ${list.length - ok} por asignar</p>
        <div class="photo-grid">${list.map((x, i) => `<div class="pg ${x.sid ? '' : 'todo'}"><div class="pg-img" style="background-image:url(${URL.createObjectURL(x.f)})"></div><b>${esc(x.f.name)}</b><select data-i="${i}"><option value="">Sin asignar</option>${itemsOf(pid).sort((a, b) => a.data.code.localeCompare(b.data.code)).map((s) => `<option value="${s.id}" ${x.sid === s.id ? 'selected' : ''}>${esc(s.data.code)}</option>`).join('')}</select></div>`).join('')}</div>
        <p class="note">Consejo: si nombras las fotos con el código (MN-25-014_algo.jpg) se asocian solas.</p>
        <button class="btn pri block" id="i-go" ${ok ? '' : 'disabled'}>Guardar ${ok} ${ok === 1 ? 'foto cifrada' : 'fotos cifradas'}</button>`;
      $$('.pg select').forEach((s) => s.addEventListener('change', () => { list[+s.dataset.i].sid = s.value; draw(); }));
      const go = $('#i-go'); if (go) go.addEventListener('click', async () => {
        go.disabled = true; go.textContent = 'Guardando…'; const touched = new Set();
        for (const x of list.filter((y) => y.sid)) { const s = cache.items[x.sid]; const bytes = await compressImage(x.f, /(lpp|ppl|xpl|nc|scan|corte)/i.test(x.f.name) ? 2600 : 1600, 0.82); (s.data.photos = s.data.photos || []).push(await storeFile(pid, bytes, x.f.name, 'image/jpeg')); touched.add(x.sid); }
        touched.forEach((sid) => putItem(pid, 'sample', cache.items[sid].data, sid));
        logAct(pid, `agregó ${list.filter((y) => y.sid).length} fotos`); toast('Fotos guardadas'); location.hash = `#/p/${pid}`;
      });
    };
    draw();
  }
  // Resultados de laboratorio: cada fila va a su muestra por código. Si una muestra tiene varias filas
  // (puntos de microsonda, granos, métodos), se guardan todas como una tabla dentro del análisis.
  function matchResults(pid, fname, tb, file) {
    const byCode = () => new Map(itemsOf(pid).map((s) => [squash(s.data.code), s]));
    let codes = byCode();
    const scores = tb.head.map((h) => ({ h, n: tb.rows.filter((r) => codes.has(squash(r[h]))).length })).sort((a, b) => b.n - a.n);
    const first = tb.head.find((h) => /^(sample|muestra|codigo|code|id)/.test(squash(h))) || tb.head[0];
    let col = scores[0] && scores[0].n ? scores[0].h : first;
    const ans = [...new Set([...itemsOf(pid).flatMap((s) => (s.data.analyses || []).map((a) => a.t)), ...(P(pid).meta.tpl.analyses || [])])];
    const fn = norm(fname + ' ' + (tb.sheet || ''));
    const guessAn = () => ans.find((a) => fn.includes(norm(a))) || (/epma|microsond|mineral/.test(fn) && ans.find((a) => /epma|microsond/i.test(a))) || (/geochron|geocron|u-pb|ar-ar|edad/.test(fn) && ans.find((a) => /geochron|geocron|u-pb/i.test(norm(a)))) || (/whole|roca total|geoquim/.test(fn) && ans.find((a) => /whole|roca total|geoquim/i.test(norm(a)))) || ans[0] || 'Análisis';
    let an = guessAn(), create = false;
    const src = `${fname}${tb.sheet ? ' · ' + tb.sheet : ''}`;
    const draw = () => {
      codes = byCode();
      const hits = tb.rows.filter((r) => codes.has(squash(r[col])));
      const missRows = tb.rows.filter((r) => { const c = String(r[col] || '').trim(); return c && c.length <= 30 && !codes.has(squash(r[col])); });
      const missCodes = [...new Set(missRows.map((r) => String(r[col]).trim()))];
      const per = {}; hits.forEach((r) => { const k = squash(r[col]); per[k] = (per[k] || 0) + 1; });
      const nS = Object.keys(per).length, maxRows = Math.max(0, ...Object.values(per));
      const total = hits.length + (create ? missRows.length : 0), totS = nS + (create ? missCodes.length : 0);
      $('#i-out').innerHTML = `<div class="file-pill">${ICON.file}<div><b>${esc(fname)}</b><span>${tb.sheet ? `Hoja "${esc(tb.sheet)}" · ` : ''}${tb.rows.length} filas · ${tb.head.length} columnas</span></div></div>
        ${(tb.sheets || []).length > 1 ? `<label class="fl" style="margin-top:12px"><span>Hoja</span><select id="i-sheet">${tb.sheets.map((x) => `<option ${x.n === tb.sheet ? 'selected' : ''} value="${esc(x.n)}">${esc(x.n)} (${x.rows} filas)</option>`).join('')}</select></label>` : ''}
        <label class="fl" style="margin-top:14px"><span>Columna con los códigos</span><select id="r-col">${tb.head.map((h) => `<option ${h === col ? 'selected' : ''}>${esc(h)}</option>`).join('')}</select></label>
        <label class="fl"><span>¿De qué análisis son estos resultados?</span><select id="r-an">${[...new Set([...ans, an])].map((a) => `<option ${a === an ? 'selected' : ''}>${esc(a)}</option>`).join('')}<option value="__new">+ Otro análisis…</option></select></label>
        <div class="tl-card" style="margin-top:14px"><div class="tl-h"><div><b>${hits.length} filas en ${nS} ${nS === 1 ? 'registro' : 'registros'}</b><span>${maxRows > 1 ? `Hay muestras con varias filas (hasta ${maxRows}): se guardan todas como tabla dentro de "${esc(an)}".` : `Cada fila queda en su registro dentro de "${esc(an)}".`} El análisis pasa a Resultados.</span></div><span class="tag ok">${hits.length}/${tb.rows.length}</span></div></div>
        ${missCodes.length ? `<div class="warn-box"><b>${missCodes.length} ${missCodes.length === 1 ? 'código no está' : 'códigos no están'} en el proyecto (${missRows.length} filas)</b><span>${esc(missCodes.slice(0, 8).join(', '))}${missCodes.length > 8 ? '…' : ''}. Pueden ser muestras de otros autores, estándares o blancos.</span></div>
          <label class="check"><input type="checkbox" id="r-create" ${create ? 'checked' : ''}> Crear un registro para cada uno, con sus coordenadas, unidad y referencia si la planilla las trae</label>` : ''}
        <label class="check"><input type="checkbox" id="r-file" checked> Guardar también la planilla original cifrada en el análisis</label>
        <p class="note">Si vuelves a importar la misma hoja, se reemplazan esos datos (no se duplican).</p>
        <button class="btn pri block" id="i-go" ${total ? '' : 'disabled'}>Asociar ${total} filas a ${totS} registros</button>`;
      const sh = $('#i-sheet'); if (sh) sh.addEventListener('change', async () => { try { matchResults(pid, fname, await readTable(file, sh.value), file); } catch (e) { toast(e.message); } });
      $('#r-col').addEventListener('change', (e) => { col = e.target.value; draw(); });
      $('#r-an').addEventListener('change', (e) => { if (e.target.value === '__new') { const t = (prompt('Nombre del análisis (ej. EPMA, U-Pb en circón)') || '').trim(); if (t) an = t.slice(0, 60); } else an = e.target.value; draw(); });
      const cr = $('#r-create'); if (cr) cr.addEventListener('change', () => { create = cr.checked; draw(); });
      const go = $('#i-go'); if (go) go.addEventListener('click', async () => {
        go.disabled = true; go.textContent = 'Guardando…';
        const tpl = P(pid).meta.tpl; let metaCh = false;
        if (!tpl.analyses.includes(an)) { tpl.analyses.push(an); metaCh = true; }
        // registros nuevos para códigos que no están (muestras de otros autores, etc.)
        let created = 0;
        if (create && missCodes.length) {
          const fm = guessMap(tb, fieldsOf(pid)), refCol = tb.head.find((h) => /^(reference|referencia|ref|fuente|source|autor|author)/.test(squash(h)));
          const zm = tb.head.join(' ').match(/(?:utm|zona|zone)\s*(\d{1,2})/i), zone = zm ? +zm[1] : 19;
          if (refCol && !tpl.fields.some((f) => f.k === 'x:Referencia')) { tpl.fields.push({ k: 'x:Referencia', l: 'Referencia' }); metaCh = true; }
          for (const c of missCodes) {
            const r = missRows.find((x) => String(x[col]).trim() === c), d = { code: c, date: '', lat: '', lon: '', alt: '', analyses: [], photos: [], x: {}, by: user.id, parent: '' };
            let E = NaN, N = NaN;
            for (const [h, k] of Object.entries(fm)) { const v = r[h]; if (!v || h === col) continue; if (k === 'lat' || k === 'lon') d[k] = parseCoord(v); else if (k === 'utmE') E = parseFloat(v); else if (k === 'utmN') N = parseFloat(v); else if (['unit', 'litho', 'desc', 'strike', 'where', 'alt'].includes(k)) d[k] = d[k] || v; }
            if (E > 100000 && N > 1000000 && (d.lat === '' || d.lat == null)) { const [la, lo] = utmToLatLon(E, N, zone, true); d.lat = +la.toFixed(6); d.lon = +lo.toFixed(6); }
            if (refCol && r[refCol]) d.x.Referencia = r[refCol];
            putItem(pid, 'sample', d); created++;
          }
          codes = byCode();
        }
        if (metaCh && !cache.queue.some((x) => x.t === 'meta' && x.p === pid)) cache.queue.push({ t: 'meta', p: pid });
        let fmeta = null;
        if ($('#r-file').checked && file) fmeta = await storeFile(pid, new Uint8Array(await file.arrayBuffer()), file.name, file.type);
        const groups = new Map();
        for (const r of tb.rows) { const s = codes.get(squash(r[col])); if (!s) continue; if (!groups.has(s.id)) groups.set(s.id, []); groups.get(s.id).push(r); }
        const cols = tb.head.filter((h) => h !== col);
        for (const [sid, rows] of groups) {
          const s = cache.items[sid], d = s.data; d.analyses = d.analyses || [];
          let a = d.analyses.find((x) => x.t === an); if (!a) { a = { id: M.uuid(), t: an, lab: '', st: 0, d: [d.date || today()] }; d.analyses.push(a); }
          const used = cols.filter((h) => rows.some((r) => String(r[h] ?? '').trim()));
          a.tables = (a.tables || []).filter((t) => t.src !== src);
          a.tables.push({ src, cols: used, rows: rows.map((r) => used.map((h) => r[h] ?? '')) });
          if (rows.length === 1) a.res = Object.fromEntries(used.map((h) => [h, rows[0][h]]).filter(([, v]) => String(v).trim()));
          for (let i = a.st + 1; i <= 3; i++) a.d[i] = a.d[i] || today(); a.st = 3;
          if (fmeta && !(a.files || []).some((x) => x.name === fmeta.name)) (a.files = a.files || []).push(fmeta);
          putItem(pid, 'sample', d, sid);
        }
        logAct(pid, `asoció resultados de ${an} (${src}) a ${groups.size} registros${created ? `; creó ${created}` : ''}`);
        toast(`Resultados en ${groups.size} registros${created ? ` · ${created} nuevos` : ''}`); location.hash = `#/p/${pid}`;
      });
    };
    draw();
  }

  // ---------- perfil ----------
  const PF_ACT = {
    name: async () => { const v = prompt('Tu nombre visible', me.name); if (!v || !v.trim()) return; me.name = v.trim().slice(0, 60); localStorage.setItem(ik(), JSON.stringify(me)); try { const row = await api.myKey(); await api.putKey({ user_id: user.id, name: me.name, pub: me.pub, priv_enc: row.priv_enc }); } catch (e) {} if (location.hash === '#/perfil') profileView(); },
    news: () => window.showNews && window.showNews({ all: true }),
    sync: () => { kick(); toast('Sincronizando…'); },
    key: async () => { const pw = prompt('Escribe tu contraseña para proteger el archivo'); if (!pw) return; const enc = await M.reseal(pw, me.pk8); download('mycelium-llave.json', JSON.stringify({ app: 'mycelium-rp', user: user.email, pub: me.pub, priv_enc: enc }, null, 1), 'application/json'); toast('Guarda este archivo en un lugar seguro'); },
    out: async () => { if (cache.queue.length && !confirm(`Tienes ${cache.queue.length} cambios sin subir. ¿Cerrar sesión igual?`)) return; if (!cache.queue.length && !confirm('¿Cerrar sesión?')) return; try { localStorage.removeItem(ik()); } catch (e) {} me = null; await api.signOut(); user = null; history.replaceState(null, '', location.pathname); authScreen('in'); },
  };
  // la burbuja del inicio abre la cinta lateral con las opciones del perfil
  const pfProxy = document.createElement('button'); pfProxy.hidden = true; document.body.appendChild(pfProxy);
  PfPanel.init({
    btn: pfProxy, root: document.body,
    header: () => `<div class="pfp-me">${av(user.id, 'lg')}<div><b>${esc(me.name)}</b><span>${esc(user.email)}</span></div></div>`,
    items: () => {
      const n = cache.queue.length;
      return [
        { id: 'name', title: 'Nombre visible', sub: me.name, run: PF_ACT.name },
        { id: 'sync', title: 'Sincronización', sub: !navigator.onLine ? 'Sin señal' : n ? `${n} cambios por subir` : 'Todo al día', run: PF_ACT.sync },
        { id: 'key', title: 'Llave de recuperación', group: 'Seguridad', run: PF_ACT.key },
        { id: 'tpl', title: 'Nuevo proyecto con plantilla', group: 'Proyectos', run: () => { location.hash = '#/bienvenida'; } },
        { id: 'news', title: 'Novedades', group: 'App', run: PF_ACT.news },
        { id: 'out', title: 'Cerrar sesión', group: 'App', run: PF_ACT.out },
      ];
    },
  });
  document.addEventListener('click', (e) => { if (e.target.closest('#me-btn')) PfPanel.open(); });
  function profileView() {
    const n = cache.queue.length;
    view.innerHTML = `<header class="page-h"><h1>Perfil</h1></header>
      <div class="me-card dark">${hyphae(3, 360, 160, 4)}${av(user.id, 'lg')}<div><b>${esc(me.name)}</b><span>${esc(user.email)} · cuenta de matinavea-lab</span></div></div>
      <div class="list menu">
        <button class="mrow" id="pf-name"><div><b>Nombre visible</b><span>${esc(me.name)}</span></div>${ICON.chev}</button>
        <button class="mrow" id="pf-sync"><div><b>Sincronización</b><span>${!navigator.onLine ? 'Sin señal' : n ? `${n} cambios por subir` : 'Todo al día'}${cache.lastSync ? ` · ${ago(cache.lastSync)}` : ''}</span></div>${ICON.chev}</button>
        <button class="mrow" id="pf-key"><div><b>Llave de recuperación</b><span>Descarga tu llave cifrada por si olvidas la contraseña</span></div>${ICON.chev}</button>
        <button class="mrow" id="pf-news"><div><b>Novedades</b><span>Qué hay de nuevo en Mycelium</span></div>${ICON.chev}</button>
        <a class="mrow" href="#/bienvenida"><div><b>Nuevo proyecto con plantilla</b><span>Elegir disciplina y campos</span></div>${ICON.chev}</a>
        <button class="mrow" id="pf-out"><div><b>Cerrar sesión</b><span>Los cambios sin subir se perderían</span></div>${ICON.chev}</button>
      </div>
      <p class="note">Tus proyectos se cifran en tu teléfono. El servidor solo guarda datos ilegibles y tu llave privada cifrada con tu contraseña.</p>`;
    ['name', 'news', 'sync', 'key', 'out'].forEach((k) => $('#pf-' + k).addEventListener('click', PF_ACT[k]));
  }

  // ---------- hojas ----------
  function openSheet(k, arg) {
    const p = P(curP), s = curS && cache.items[curS];
    let html = '';
    if (k === 'miembros') {
      html = `<h2>Miembros</h2><div class="list">${(p.members || []).map((m) => `<div class="mrow">${av(m.user_id)}<div><b>${esc(nameOf(m.user_id))}</b><span>${roleName(m.role)}</span></div>${p.role === 'owner' && m.user_id !== user.id ? `<select data-role="${m.user_id}"><option value="editor" ${m.role === 'editor' ? 'selected' : ''}>Editor</option><option value="reader" ${m.role === 'reader' ? 'selected' : ''}>Lector</option><option value="x">Quitar</option></select>` : ''}</div>`).join('')}</div>
        ${(p.requests || []).length ? `<h3 class="tpl-h">Solicitudes</h3><div class="list">${p.requests.map((r) => `<div class="mrow">${av(r.user_id)}<div><b>${esc(nameOf(r.user_id))}</b><span>Quiere unirse como ${roleName(r.role).toLowerCase()}</span></div><button class="btn pri sm" data-ok="${r.user_id}">Aprobar</button><button class="btn ghost sm" data-no="${r.user_id}">✕</button></div>`).join('')}</div>` : ''}
        ${p.role === 'owner' ? `<h3 class="tpl-h">Invitar</h3><div class="chips"><button class="on" data-ir="editor">Como editor</button><button data-ir="reader">Como lector</button></div><button class="btn pri block" id="inv">Crear link de invitación</button><p class="note">La persona abre el link, entra con su cuenta y te llega una solicitud. Al aprobarla, tu teléfono le entrega la llave del proyecto cifrada solo para ella. El link vence en 14 días.</p>` : `<button class="btn ghost block" id="leave">Salir del proyecto</button>`}`;
    }
    if (k === 'exportar') html = `<h2>Exportar</h2><div class="list">${[['csv', 'Excel / CSV', 'Registros con campos y estado de análisis'], ['geo', 'GeoJSON', 'Para QGIS y otros SIG']].map(([kk, a, b]) => `<button class="mrow" data-exp="${kk}"><div><b>${a}</b><span>${b}</span></div>${ICON.chev}</button>`).join('')}</div><p class="note">Los archivos exportados quedan sin cifrar en tu equipo.</p>`;
    if (k === 'nuevo-analisis') html = `<h2>Agregar análisis</h2><div class="chips wrap">${(p.meta.tpl.analyses || []).map((t) => `<button data-na="${esc(t)}">${esc(t)}</button>`).join('')}<button data-na="__otro">+ Otro</button></div>`;
    if (k === 'hija') html = `<h2>Nueva submuestra</h2><p class="note" style="margin-top:0">Queda vinculada a ${esc(s.data.code)}.</p><div class="chips wrap">${(p.meta.tpl.kids || []).map((t) => `<button data-kid="${esc(t)}">${esc(t)}</button>`).join('')}<button data-kid="__otra">+ Otra</button></div>`;
    if (k === 'nuevo-proyecto') html = `<h2>Nuevo proyecto</h2><label class="fl"><span>Nombre</span><input id="np-name" placeholder="Ej. FONDECYT 2027" maxlength="60"></label><label class="fl"><span>Descripción (opcional)</span><input id="np-sub" maxlength="100"></label><label class="fl"><span>Plantilla</span><select id="np-area">${Object.keys(TEMPLATES).map((a) => `<option ${a === (cache.area || 'Geología') ? 'selected' : ''}>${a}</option>`).join('')}</select></label><button class="btn pri block" id="np-go">Crear proyecto cifrado</button><a class="link" href="#/bienvenida" style="display:block;margin-top:10px">Elegir campos uno por uno</a>`;
    if (k === 'editar-proyecto') html = `<h2>Proyecto</h2><label class="fl"><span>Nombre</span><input id="ep-name" value="${esc(p.meta.name)}" maxlength="60"></label><label class="fl"><span>Descripción</span><input id="ep-sub" value="${esc(p.meta.sub || '')}" maxlength="100"></label><label class="fl"><span>Prefijo de códigos</span><input id="ep-pre" value="${esc(p.meta.prefix || '')}" maxlength="8"></label><button class="btn pri block" id="ep-go">Guardar</button>${p.role === 'owner' ? '<button class="link danger" id="ep-del" style="margin-top:14px">Eliminar proyecto</button>' : ''}`;
    if (k === 'scan') html = `<h2>Escanear etiqueta</h2><p class="note" style="margin-top:0">Abre la cámara del celular y apunta al QR de la bolsa: el link abre el registro directamente en Mycelium.</p><label class="fl"><span>O escribe el código</span><input id="sc-q" placeholder="MN-25-014" autocapitalize="characters"></label><div id="sc-r"></div>`;
    if (k === 'foto') html = `<div class="big-photo" data-photo="${esc(arg.path)}" data-p="${curP}"></div><p class="note">${esc(arg.name || '')}</p>${canEdit(curP) ? '<button class="link danger" id="ph-del">Quitar foto</button>' : ''}`;
    $('#sheet-in').innerHTML = `<div class="grab"></div><button class="sheet-x" data-close aria-label="Cerrar">×</button>${html}`;
    $('#sheet').hidden = false;
    const root = $('#sheet-in');
    if (k === 'miembros') {
      let ir = 'editor';
      $$('[data-ir]', root).forEach((b) => b.addEventListener('click', () => { ir = b.dataset.ir; $$('[data-ir]', root).forEach((x) => x.classList.toggle('on', x === b)); }));
      const inv = $('#inv', root); if (inv) inv.addEventListener('click', async () => {
        try { const t = await api.createInvite(p.id, ir); const link = `${BASE}#/unirse/${t}`; const text = `Te invito al proyecto "${p.meta.name}" en Mycelium RP:\n${link}`;
          if (navigator.share) { try { await navigator.share({ title: 'Mycelium RP', text }); } catch (e) {} } else { await navigator.clipboard.writeText(text).catch(() => {}); toast('Link copiado'); }
          root.insertAdjacentHTML('beforeend', `<p class="note">Link: <span class="sel">${esc(link)}</span></p>`);
        } catch (e) { toast(M.errText(e)); }
      });
      $$('[data-ok]', root).forEach((b) => b.addEventListener('click', async () => {
        b.disabled = true; const uid = b.dataset.ok, req = p.requests.find((r) => r.user_id === uid);
        try { const [k2] = await api.keys([uid]); if (!k2) throw new Error('Esa persona aún no tiene llave'); await api.addMember(p.id, uid, req.role, await M.wrapFor(k2.pub, p.key)); await api.dropRequest(p.id, uid); cache.names[uid] = k2.name; logAct(p.id, `agregó a ${k2.name} como ${roleName(req.role).toLowerCase()}`); p.requests = p.requests.filter((r) => r.user_id !== uid); p.members.push({ user_id: uid, role: req.role }); saveCache(); openSheet('miembros'); toast('Ahora es parte del proyecto'); }
        catch (e) { toast(M.errText(e)); b.disabled = false; }
      }));
      $$('[data-no]', root).forEach((b) => b.addEventListener('click', async () => { try { await api.dropRequest(p.id, b.dataset.no); p.requests = p.requests.filter((r) => r.user_id !== b.dataset.no); saveCache(); openSheet('miembros'); } catch (e) { toast(M.errText(e)); } }));
      $$('[data-role]', root).forEach((sel) => sel.addEventListener('change', async () => {
        const uid = sel.dataset.role;
        try { if (sel.value === 'x') { if (!confirm(`¿Quitar a ${nameOf(uid)}? Dejará de recibir cambios nuevos.`)) { openSheet('miembros'); return; } await api.removeMember(p.id, uid); p.members = p.members.filter((m) => m.user_id !== uid); logAct(p.id, `quitó a ${nameOf(uid)}`); } else { await api.setRole(p.id, uid, sel.value); p.members.find((m) => m.user_id === uid).role = sel.value; } saveCache(); openSheet('miembros'); } catch (e) { toast(M.errText(e)); }
      }));
      const lv = $('#leave', root); if (lv) lv.addEventListener('click', async () => { if (!confirm('¿Salir del proyecto? Dejarás de verlo.')) return; try { await api.removeMember(p.id, user.id); delete cache.projects[p.id]; saveCache(); closeSheet(); location.hash = '#/'; } catch (e) { toast(M.errText(e)); } });
    }
    if (k === 'exportar') $$('[data-exp]', root).forEach((b) => b.addEventListener('click', () => { (b.dataset.exp === 'csv' ? exportCSV : exportGeo)(p.id); closeSheet(); }));
    if (k === 'nuevo-analisis') $$('[data-na]', root).forEach((b) => b.addEventListener('click', () => { let t = b.dataset.na; if (t === '__otro') { t = (prompt('Nombre del análisis') || '').trim(); if (!t) return; } s.data.analyses = s.data.analyses || []; s.data.analyses.push({ id: M.uuid(), t, lab: '', st: 0, d: [s.data.date || today()] }); putItem(s.p, 'sample', s.data, s.id); logAct(s.p, `agregó ${t} a ${s.data.code}`, s.id); closeSheet(); sample(s.id); }));
    if (k === 'hija') $$('[data-kid]', root).forEach((b) => b.addEventListener('click', () => { let t = b.dataset.kid; if (t === '__otra') { t = (prompt('Tipo de submuestra') || '').trim(); if (!t) return; } closeSheet(); form(null, s.p, s.id, t); }));
    if (k === 'nuevo-proyecto') $('#np-go', root).addEventListener('click', async (e) => { const name = $('#np-name', root).value.trim(); if (!name) { toast('Ponle nombre'); return; } e.target.disabled = true; const area = $('#np-area', root).value, b = TEMPLATES[area]; try { const pid = await createProject({ name, sub: $('#np-sub', root).value.trim(), tpl: { area, unit: b.unit, fields: b.fields, analyses: b.analyses, kids: b.kids }, prefix: ini(me.name) }); closeSheet(); location.hash = `#/p/${pid}`; } catch (err) { toast(M.errText(err)); e.target.disabled = false; } });
    if (k === 'editar-proyecto') { $('#ep-go', root).addEventListener('click', () => { p.meta.name = $('#ep-name', root).value.trim() || p.meta.name; p.meta.sub = $('#ep-sub', root).value.trim(); p.meta.prefix = $('#ep-pre', root).value.trim().toUpperCase(); if (!cache.queue.some((x) => x.t === 'meta' && x.p === p.id)) cache.queue.push({ t: 'meta', p: p.id }); saveCache(); kick(); closeSheet(); project(p.id); });
      const dl = $('#ep-del', root); if (dl) dl.addEventListener('click', async () => { const w = prompt(`Para eliminar el proyecto y todos sus datos para todos los miembros, escribe su nombre: ${p.meta.name}`); if (w !== p.meta.name) return; try { await api.deleteProject(p.id); delete cache.projects[p.id]; Object.keys(cache.items).forEach((x) => { if (cache.items[x].p === p.id) delete cache.items[x]; }); saveCache(); closeSheet(); location.hash = '#/'; } catch (e) { toast(M.errText(e)); } }); }
    if (k === 'scan') $('#sc-q', root).addEventListener('input', (e) => { const t = squash(e.target.value); $('#sc-r', root).innerHTML = t ? `<div class="list">${samplesAll().filter((x) => squash(x.data.code).includes(t)).slice(0, 8).map(sampleRow).join('') || '<p class="empty">Sin coincidencias</p>'}</div>` : ''; });
    if (k === 'foto') { paintPhotos(root); const pd = $('#ph-del', root); if (pd) pd.addEventListener('click', () => { if (!confirm('¿Quitar esta foto?')) return; s.data.photos = s.data.photos.filter((x) => x.path !== arg.path); putItem(s.p, 'sample', s.data, s.id); closeSheet(); sample(s.id); }); }
  }
  const closeSheet = () => { $('#sheet').hidden = true; };
  document.addEventListener('click', (e) => {
    const sh = e.target.closest('[data-sheet]'); if (sh) { e.preventDefault(); openSheet(sh.dataset.sheet); return; }
    if (e.target.closest('[data-close]')) closeSheet();
    const g = e.target.closest('[data-go]'); if (g) location.hash = g.dataset.go;
  });

  // ---------- utilidades ----------
  let tt; function toast(m) { let t = $('#toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); } t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 3000); }

  // ---------- rutas ----------
  function parseHash() { const h = location.hash.replace(/^#\/?/, ''); const [path, qs] = h.split('?'); const parts = path.split('/'); return { a: parts[0], b: parts[1], q: Object.fromEntries(new URLSearchParams(qs || '')) }; }
  function rerender() { if (!user || !me || document.body.dataset.r === 'ob') return; if ($('#sheet').hidden && !document.activeElement.matches('input, textarea, select')) route(true); }
  function route(keepScroll) {
    if (!user) { const { a, b } = parseHash(); if (a === 'unirse' && b) try { sessionStorage.setItem('myc-join', b); } catch (e) {} return authScreen('in'); }
    if (!me) return unlockScreen();
    closeSheet();
    const { a, b, q } = parseHash();
    if (a === 'unirse' && b) { cache.pendingJoin = b; saveCache(); location.hash = '#/'; kick(); toast('Enviando solicitud…'); return; }
    if (!projects().length && !cache.onboarded && a !== 'perfil' && !cache.joinSent && !cache.pendingJoin) { ob.step = 1; return onboarding(); }
    document.body.dataset.r = a || 'inicio';
    const tab = { muestras: 'muestras', mapa: 'mapa', perfil: 'perfil' }[a] || (a ? '' : 'inicio');
    $$('.tabs [data-tab]').forEach((x) => x.classList.toggle('on', x.dataset.tab === tab));
    const y = window.scrollY;
    if (a === 'p') project(b); else if (a === 's') sample(b); else if (a === 'muestras') samplesView(q.f); else if (a === 'nueva') form(null, q.p); else if (a === 'editar') form(b);
    else if (a === 'mapa') mapView(q.p); else if (a === 'perfil') profileView(); else if (a === 'qr') qrView(b); else if (a === 'etiquetas') labelsView(b); else if (a === 'importar') importer(b, q.p);
    else if (a === 'bienvenida') { ob.step = 1; ob.pname = ''; onboarding(); } else home();
    if (keepScroll) window.scrollTo(0, y); else window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', () => route(false));
  $('.tab-add').addEventListener('click', (e) => { e.preventDefault(); location.hash = curP ? `#/nueva?p=${curP}` : '#/nueva'; });

  async function start() {
    try { const j = sessionStorage.getItem('myc-join'); if (j && cache) { cache.pendingJoin = j; sessionStorage.removeItem('myc-join'); saveCache(); } } catch (e) {}
    // equipo nuevo: primero traer los proyectos de la cuenta y recién ahí decidir si mostrar la bienvenida
    if (me && cache && !projects().length && !cache.onboarded && navigator.onLine) {
      document.body.dataset.r = 'ob';
      view.innerHTML = `<div class="ob"><div class="ob-hero dark">${hyphae(13, 360, 260, 6)}<img src="icons/logo.svg" alt="" class="ob-logo"><h1>Buscando tus proyectos…</h1><p>Descifrando lo que ya tienes en tu cuenta.</p></div></div>`;
      await sync();
      if (projects().length) { cache.onboarded = true; saveCache(); }
    }
    route(false); sync();
    if (window.showNews && me) window.showNews({ isNew: !cache.onboarded && !projects().length });
  }
  (async () => {
    if (!api) { view.innerHTML = '<p class="empty" style="padding-top:80px">No se pudo conectar con el servidor.</p>'; return; }
    user = await api.session().catch(() => null);
    if (user) { loadCache(); try { me = JSON.parse(localStorage.getItem(ik()) || 'null'); } catch (e) { me = null; } }
    start();
  })();
  if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
})();
