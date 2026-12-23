/* ThinMap · ubica la vista del ocular sobre el corte transparente escaneado */
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const OBJS = [4, 10, 20, 40];
const WORK = 3072, N = 256, ACCEPT = 0.62, ACCEPT_CAL = 0.65, TILE = 1024;
const MIN = { Cpx: '#2ee67f', Opx: '#d4f03c', Ol: '#ffd23c', Amp: '#ff8a2a', Pl: '#14c8ff', Bt: '#c47bff', Mag: '#ff4545', Ilm: '#8fa0ff', Otro: '#ffffff' };
const SITES = ['Núcleo', 'Intermedio', 'Borde', 'Inclusión', 'Matriz'];
const HERE = '#ff2d95', PT = '#14c8ff';
const ICON = `<svg viewBox="0 0 64 64"><defs><linearGradient id="mlg" x1="0" x2="1"><stop offset="0" stop-color="#e8e8e8"/><stop offset=".3" stop-color="#e9a24a"/><stop offset=".5" stop-color="#7d2a8c"/><stop offset=".7" stop-color="#3fa6d6"/><stop offset="1" stop-color="#62c26a"/></linearGradient></defs><circle cx="32" cy="32" r="29" fill="#0b0e13" stroke="url(#mlg)" stroke-width="4"/><circle cx="32" cy="32" r="12" fill="none" stroke="#f2b33d" stroke-width="3"/><path d="M32 6v14M32 44v14M6 32h14M44 32h14" stroke="#f2b33d" stroke-width="2.4" stroke-linecap="round"/></svg>`;
const I = {
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M15 5l-7 7 7 7"/></svg>',
  more: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  minus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 12h14"/></svg>',
  target: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="7"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/></svg>',
  ruler: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 17L17 3l4 4L7 21z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/></svg>',
};

/* ---------- almacenamiento ---------- */
let _db;
function db() {
  if (_db) return Promise.resolve(_db);
  return new Promise((res, rej) => {
    const r = indexedDB.open('ocular', 1);
    r.onupgradeneeded = () => {
      const d = r.result;
      d.createObjectStore('cortes', { keyPath: 'id' });
      d.createObjectStore('puntos', { keyPath: 'id' }).createIndex('corte', 'corte');
      d.createObjectStore('blobs');
    };
    r.onsuccess = () => { _db = r.result; res(_db); };
    r.onerror = () => rej(r.error);
  });
}
async function tx(store, mode, fn) {
  const d = await db();
  return new Promise((res, rej) => {
    const t = d.transaction(store, mode), s = t.objectStore(store); let out;
    const r = fn(s); if (r) r.onsuccess = () => { out = r.result; };
    t.oncomplete = () => res(out); t.onerror = () => rej(t.error);
  });
}
const put = (st, v, k) => tx(st, 'readwrite', s => s.put(v, k));
const get = (st, k) => tx(st, 'readonly', s => s.get(k));
const del = (st, k) => tx(st, 'readwrite', s => s.delete(k));
const all = st => tx(st, 'readonly', s => s.getAll());
const ptsOf = id => tx('puntos', 'readonly', s => s.index('corte').getAll(id));
const blobKeys = prefix => tx('blobs', 'readonly', s => s.getAllKeys(IDBKeyRange.bound(prefix, prefix + '\uffff')));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/* ---------- worker ---------- */
const worker = new Worker('match.js?v=2');
let wseq = 0; const wcb = {};
worker.onmessage = e => { const f = wcb[e.data.id]; delete wcb[e.data.id]; f && f(e.data.r); };
const W = (op, data, transfer) => new Promise(res => { const id = ++wseq; wcb[id] = res; worker.postMessage(Object.assign({ op, id }, data), transfer || []); });

/* ---------- utilidades ---------- */
function toast(msg, ms = 2600) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, ms); }
function sheet(html, onOpen) {
  $('#sheet').innerHTML = html; $('#sheet-wrap').hidden = false;
  $('#sheet-wrap').onclick = e => { if (e.target.id === 'sheet-wrap' && !sheet.lock) closeSheet(); };
  onOpen && onOpen($('#sheet'));
}
function closeSheet() { $('#sheet-wrap').hidden = true; $('#sheet').innerHTML = ''; sheet.lock = false; }
const num = v => { const x = parseFloat(String(v ?? '').trim().replace(',', '.')); return Number.isFinite(x) ? x : null; };
async function bitmapOf(blob) {
  try { return await createImageBitmap(blob); } catch (e) {
    return await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('formato no soportado')); im.src = URL.createObjectURL(blob); });
  }
}
async function decodeImage(blob, maxSide) {
  const bmp = await bitmapOf(blob);
  const ow = bmp.width, oh = bmp.height, k = Math.min(1, maxSide / Math.max(ow, oh));
  const c = document.createElement('canvas'); c.width = Math.round(ow * k); c.height = Math.round(oh * k);
  const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(bmp, 0, 0, c.width, c.height);
  return { canvas: c, ow, oh, bmp };
}
const toBlob = (c, q = 0.9) => new Promise(r => c.toBlob(r, 'image/jpeg', q));
function grayOf(c) {
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, g = new Uint8Array(c.width * c.height);
  for (let i = 0, j = 0; j < g.length; i += 4, j++) g[j] = (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8;
  return g;
}
function scaled(c, maxSide) {
  const k = Math.min(1, maxSide / Math.max(c.width, c.height)), o = document.createElement('canvas');
  o.width = Math.round(c.width * k); o.height = Math.round(c.height * k);
  const g = o.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, o.width, o.height); return o;
}
const minColor = p => (p && p.mineral && (MIN[p.mineral] || MIN.Otro)) || PT;
const safe = s => String(s).replace(/[^\w.-]+/g, '_');
function niceLen(v) { const e = Math.pow(10, Math.floor(Math.log10(v))); for (const m of [5, 2, 1]) if (m * e <= v) return m * e; return e; }
const fmtLen = um => um >= 1000 ? `${+(um / 1000).toFixed(um >= 10000 ? 0 : 2)} mm` : `${Math.round(um)} µm`;

/* círculos y etiquetas legibles sobre el escaneo */
function ring(g, x, y, r, col, w, dash) {
  g.setLineDash(dash || []); g.lineWidth = w + 3; g.strokeStyle = '#000000b0'; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke();
  g.lineWidth = w; g.strokeStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.setLineDash([]);
}
function labels(g, circs, fs, obst = []) {
  g.font = `700 ${fs}px system-ui`; g.textAlign = 'left'; g.textBaseline = 'middle';
  const placed = [], pad = fs * 0.35, h = fs + pad * 1.4;
  const hitC = (b, c) => { const nx = Math.max(b.x, Math.min(c.x, b.x + b.w)), ny = Math.max(b.y, Math.min(c.y, b.y + b.h)); return Math.hypot(nx - c.x, ny - c.y) < c.r + 2; };
  const hitB = (a, b) => a.x < b.x + b.w + 3 && b.x < a.x + a.w + 3 && a.y < b.y + b.h + 3 && b.y < a.y + a.h + 3;
  const obs = circs.concat(obst);
  for (const c of circs) {
    if (!c.label) continue;
    const w = g.measureText(c.label).width + pad * 2, d = c.r * 0.72 + 4, gap = 5;
    const cands = [
      { x: c.x + d, y: c.y - d - h }, { x: c.x - w / 2, y: c.y - c.r - gap - h }, { x: c.x + c.r + gap, y: c.y - h / 2 },
      { x: c.x - d - w, y: c.y - d - h }, { x: c.x + d, y: c.y + d }, { x: c.x - w / 2, y: c.y + c.r + gap },
      { x: c.x - c.r - gap - w, y: c.y - h / 2 }, { x: c.x - d - w, y: c.y + d },
      { x: c.x + c.r + gap, y: c.y - c.r - h * 1.6 }, { x: c.x + c.r + gap, y: c.y + c.r + h * 0.6 },
    ].map(b => ({ ...b, w, h }));
    const b = cands.find(b => !obs.some(o => hitC(b, o)) && !placed.some(q => hitB(b, q))) || cands.find(b => !placed.some(q => hitB(b, q))) || cands[0];
    placed.push(b);
    g.fillStyle = '#0b0e13e6'; g.fillRect(b.x, b.y, b.w, b.h);
    g.fillStyle = c.col || PT; g.fillRect(b.x, b.y, Math.max(2, fs * 0.18), b.h);
    g.fillStyle = '#fff'; g.fillText(c.label, b.x + pad + fs * 0.1, b.y + b.h / 2 + 0.5);
  }
  g.textBaseline = 'alphabetic';
}
// escala de colores para resultados (azul → amarillo)
function ramp(t) {
  const st = [[0, [44, 70, 255]], [0.25, [0, 190, 255]], [0.5, [40, 220, 110]], [0.75, [255, 200, 40]], [1, [255, 45, 45]]];
  t = Math.max(0, Math.min(1, t));
  for (let i = 1; i < st.length; i++) if (t <= st[i][0]) {
    const [t0, a] = st[i - 1], [t1, b] = st[i], f = (t - t0) / (t1 - t0);
    return `rgb(${a.map((v, j) => Math.round(v + (b[j] - v) * f)).join(',')})`;
  }
  return 'rgb(255,45,45)';
}

/* ---------- estado ---------- */
const LS = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
const S = { view: 'home', corte: null, pts: [], scans: {}, tab: 'scope', obj: 10, mode: 'lpp', auto: true, pos: null, status: 'idle', score: null, color: 'mineral', user: null, fmt: LS.get('tm-fmt', 'square'), sync: { st: 'idle', msg: '' } };
const NEW_URL = 'https://thinmap-app.github.io/';
const OLD = location.host === 'matinavea-lab.github.io';

/* ================= CUENTA Y SINCRONIZACIÓN ================= */
// Mismo servidor y cuenta que tus otras apps. La clave "publishable" es pública: la seguridad la dan las reglas (RLS).
const CFG = { url: 'https://vlkozhwajjfdrqrermzt.supabase.co', key: 'sb_publishable_GOLZZ8gigevPvxHzzG081g_oUQZpNnQ', bucket: 'thinmap' };
const Cloud = (() => {
  if (window.TM_MOCK) return window.TM_MOCK;
  if (!window.supabase) return null;
  const c = window.supabase.createClient(CFG.url, CFG.key, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'thinmap-auth' } });
  const chk = r => { if (r.error) throw r.error; return r.data; };
  const U = u => u ? { id: u.id, email: u.email } : null;
  return {
    async user() { const { data } = await c.auth.getSession(); return U(data.session && data.session.user); },
    async signIn(email, password) { return U(chk(await c.auth.signInWithPassword({ email, password })).user); },
    async signUp(email, password) { const d = chk(await c.auth.signUp({ email, password, options: { emailRedirectTo: 'https://matinavea-lab.github.io/confirmado/' } })); return { user: d.session ? U(d.user) : null, needsConfirm: !d.session }; },
    async signOut() { await c.auth.signOut(); },
    async upsert(t, rows) { if (rows.length) chk(await c.from(t).upsert(rows)); },
    async since(t, iso) { return chk(await c.from(t).select('*').gt('synced_at', iso).order('synced_at').limit(500)); },
    async upload(path, blob) { chk(await c.storage.from(CFG.bucket).upload(path, blob, { upsert: true, contentType: 'image/jpeg' })); },
    async download(path) { return chk(await c.storage.from(CFG.bucket).download(path)); },
    async remove(paths) { if (paths.length) chk(await c.storage.from(CFG.bucket).remove(paths)); },
  };
})();
const errText = e => {
  const m = String(e && (e.message || e.error_description || e) || '');
  if (/invalid login/i.test(m)) return 'Correo o contraseña incorrectos';
  if (/not confirmed/i.test(m)) return 'Primero confirma tu correo (revisa tu bandeja de entrada)';
  if (/already registered/i.test(m)) return 'Ese correo ya tiene cuenta: usa "Ingresar"';
  if (/password/i.test(m) && /6/.test(m)) return 'La contraseña debe tener al menos 6 caracteres';
  if (/fetch|network/i.test(m)) return 'Sin conexión con el servidor';
  return m || 'Algo falló';
};
// guardar = local primero, y se sube cuando haya cuenta y conexión
async function saveRec(st, rec) { rec.updated = Date.now(); rec.dirty = 1; await put(st, rec); scheduleSync(); }
async function delRec(st, id, keys, corte) {
  await del(st, id); for (const k of keys || []) await del('blobs', k);
  const t = LS.get('tm-tomb', []); t.push({ st, id, keys: keys || [], corte }); LS.set('tm-tomb', t); scheduleSync();
}
async function putBlob(key, blob) { await put('blobs', blob, key); if (S.user) { const k = 'tm-up-' + S.user.id, up = LS.get(k, []); LS.set(k, up.filter(x => x !== key)); } }
async function delBlob(key) { await del('blobs', key); const r = LS.get('tm-rm', []); r.push(key); LS.set('tm-rm', r); scheduleSync(); }
function scheduleSync(ms = 2500) { if (!S.user || !Cloud) return; clearTimeout(scheduleSync.t); scheduleSync.t = setTimeout(syncNow, ms); }
function syncState(st, msg = '') { S.sync = { st, msg }; const el = $('#syncpill'); if (el) el.outerHTML = syncPill(); const b = $('#syncpill'); if (b) b.onclick = settingsSheet; }
let syncing = false, syncAgain = false;
async function syncNow() {
  if (!Cloud || !S.user || !navigator.onLine) return;
  if (syncing) { syncAgain = true; return; }
  syncing = true; syncState('busy', 'Sincronizando…');
  const uid = S.user.id, upK = 'tm-up-' + uid, up = new Set(LS.get(upK, [])), saveUp = () => LS.set(upK, [...up]), pth = k => `${uid}/${k}.jpg`;
  const TB = { cortes: 'tm_cortes', puntos: 'tm_puntos' };
  const row = (st, r, extra) => Object.assign({ id: r.id, user_id: uid, updated: r.updated || Date.now() }, st === 'puntos' ? { corte: r.corte } : {}, extra);
  let changed = false;
  try {
    // 1. borrados
    const tomb = LS.get('tm-tomb', []);
    for (const t of tomb) {
      await Cloud.upsert(TB[t.st], [Object.assign({ id: t.id, user_id: uid, data: {}, updated: Date.now(), deleted: true }, t.st === 'puntos' ? { corte: t.corte || '' } : {})]);
      await Cloud.remove(t.keys.map(pth)); t.keys.forEach(k => up.delete(k));
    }
    LS.set('tm-tomb', LS.get('tm-tomb', []).slice(tomb.length));
    const rm = LS.get('tm-rm', []); if (rm.length) { await Cloud.remove(rm.map(pth)); rm.forEach(k => up.delete(k)); LS.set('tm-rm', LS.get('tm-rm', []).slice(rm.length)); }
    saveUp();
    // 2. subir lo nuevo o cambiado (la primera vez, todo)
    const first = !LS.get('tm-first-' + uid, false);
    for (const st of ['cortes', 'puntos']) {
      const recs = (await all(st)).filter(r => r.dirty || first);
      let i = 0;
      for (const r of recs) {
        i++; if (recs.length > 3) syncState('busy', `Subiendo ${st === 'cortes' ? 'cortes' : 'puntos'} ${i}/${recs.length}`);
        const keys = st === 'cortes' ? ['work-lpp-' + r.id, r.nc ? 'work-nc-' + r.id : null].filter(Boolean) : photosOf(r).map(f => f.key);
        for (const k of keys) if (!up.has(k)) { const b = await get('blobs', k); if (b) { await Cloud.upload(pth(k), b); up.add(k); saveUp(); } }
        const data = { ...r }; delete data.dirty; delete data.tiles;
        await Cloud.upsert(TB[st], [row(st, r, { data, deleted: false })]);
        const cur = await get(st, r.id); if (cur && cur.updated === r.updated) { delete cur.dirty; await put(st, cur); }
      }
    }
    LS.set('tm-first-' + uid, true);
    // 3. bajar lo que cambió en otros dispositivos
    const pk = 'tm-pull-' + uid, pl = LS.get(pk, { cortes: '1970-01-01T00:00:00Z', puntos: '1970-01-01T00:00:00Z' });
    for (const st of ['cortes', 'puntos']) {
      for (; ;) {
        const rows = await Cloud.since(TB[st], pl[st]); if (!rows.length) break;
        let i = 0;
        for (const rw of rows) {
          i++; pl[st] = rw.synced_at > pl[st] ? rw.synced_at : pl[st];
          const loc = await get(st, rw.id);
          if (rw.deleted) {
            if (loc) { await del(st, rw.id); const ks = st === 'cortes' ? ['work-lpp-' + rw.id, 'work-nc-' + rw.id] : photosOf(loc).map(f => f.key); for (const k of ks) await del('blobs', k); if (st === 'cortes') { await dropTiles('lpp', rw.id); await dropTiles('nc', rw.id); } changed = true; }
            continue;
          }
          if (loc && (loc.updated || 0) >= rw.updated) continue;
          syncState('busy', `Bajando ${st} ${i}/${rows.length}`);
          const rec = { ...rw.data }; if (st === 'cortes') rec.tiles = (loc && loc.tiles) || {};
          const keys = st === 'cortes' ? ['work-lpp-' + rec.id, rec.nc ? 'work-nc-' + rec.id : null].filter(Boolean) : photosOf(rec).map(f => f.key);
          for (const k of keys) if (!(await get('blobs', k))) { try { await put('blobs', await Cloud.download(pth(k)), k); up.add(k); } catch (e) { } }
          saveUp(); await put(st, rec); changed = true;
        }
        LS.set(pk, pl); if (rows.length < 500) break;
      }
    }
    syncState('ok', 'Sincronizado'); LS.set('tm-last-' + uid, Date.now());
  } catch (e) { console.warn(e); syncState('err', errText(e)); }
  syncing = false;
  if (changed) onRemoteChange();
  if (syncAgain) { syncAgain = false; scheduleSync(400); }
}
async function onRemoteChange() {
  if (S.view === 'home') return home();
  if (S.view === 'corte' && S.corte) {
    const c = await get('cortes', S.corte.id); if (!c) { toast('Este corte se eliminó en otro dispositivo'); return home(); }
    S.pts = (await ptsOf(c.id)).sort((a, b) => a.n - b.n || String(a.name).localeCompare(b.name));
    if (S.tab !== 'scope') setTab(S.tab);
  }
}
window.addEventListener('online', () => scheduleSync(500));
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') scheduleSync(800); });

const syncPill = () => {
  if (!S.user) return `<button class="pill" id="syncpill"><i class="sync-dot err"></i>Sin cuenta</button>`;
  const s = S.sync, cls = s.st === 'ok' ? 'ok' : s.st === 'busy' ? 'busy' : s.st === 'err' ? 'err' : '';
  return `<button class="pill" id="syncpill"><i class="sync-dot ${cls}"></i>${esc(s.st === 'idle' ? 'Cuenta' : s.msg)}</button>`;
};

/* ================= BIENVENIDA ================= */
function welcome() {
  S.view = 'welcome';
  $('#app').innerHTML = `<div class="welcome">
    <div class="hero"><h1 class="disp">ThinMap</h1><p>Recorre tu corte transparente en el microscopio y ubica cada punto sobre el escaneo completo.</p></div>
    <div class="card"><h2>Para empezar</h2>
      <p class="note" style="margin:0 0 14px">Con una cuenta, tus cortes, puntos y fotos quedan respaldados y los recuperas en cualquier dispositivo. Es la misma cuenta de Phinance, Deltask o Sigma Fit.</p>
      <div class="stack"><button class="btn pri wide" id="wi">Ingresar</button><button class="btn wide" id="wc">Crear cuenta</button><button class="btn ghost wide" id="wn">Continuar sin cuenta</button></div></div>
  </div>`;
  $('#wi').onclick = () => authSheet('in'); $('#wc').onclick = () => authSheet('up'); $('#wn').onclick = noAccountSheet;
}
function noAccountSheet() {
  sheet(`<h3>Sin cuenta</h3>
    <div class="warn"><p style="margin:0 0 8px">Tus cortes, puntos y fotos quedarán guardados <b>solo en este celular</b>.</p>
    <p class="note" style="margin:0">Si borras la app de la pantalla de inicio, limpias los datos del navegador, cambias o pierdes el celular, se pierden y no se pueden recuperar.</p></div>
    <p class="note">Puedes crear una cuenta cuando quieras desde "Sin cuenta", arriba en el inicio: todo lo que tengas se subirá en ese momento. Mientras tanto, guarda respaldos de tus cortes (menú ⋯ → Guardar respaldo).</p>
    <div class="sheet-acts"><button class="btn ghost" id="bk2">Volver</button><button class="btn pri" id="ok">Continuar sin cuenta</button></div>`, () => {
    $('#bk2').onclick = closeSheet;
    $('#ok').onclick = () => { LS.set('tm-mode', 'local'); try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) { } closeSheet(); home(); };
  });
}
function authSheet(mode) {
  if (!Cloud) return toast('Sin conexión con el servidor de cuentas');
  sheet(`<h3>${mode === 'in' ? 'Ingresar' : 'Crear cuenta'}</h3>
    <p class="note" style="margin:0">${mode === 'in' ? 'Usa tu cuenta de ThinMap o la de tus otras apps.' : 'Te enviaremos un correo para confirmar la cuenta.'}</p>
    <label class="f">Correo</label><input id="ae" type="email" autocomplete="email" inputmode="email" placeholder="tu@correo.cl">
    <label class="f">Contraseña</label><input id="ap" type="password" autocomplete="${mode === 'in' ? 'current-password' : 'new-password'}" placeholder="${mode === 'in' ? '' : 'Mínimo 6 caracteres'}">
    <div class="err" id="aerr"></div>
    <div class="sheet-acts"><button class="btn ghost" id="cx">Cancelar</button><button class="btn pri" id="ok">${mode === 'in' ? 'Ingresar' : 'Crear cuenta'}</button></div>
    <p class="note" style="text-align:center;margin-top:14px"><button id="sw" style="text-decoration:underline;color:var(--ink2)">${mode === 'in' ? '¿No tienes cuenta? Créala' : '¿Ya tienes cuenta? Ingresa'}</button></p>`, () => {
    $('#cx').onclick = closeSheet; $('#sw').onclick = () => authSheet(mode === 'in' ? 'up' : 'in');
    $('#ok').onclick = async () => {
      const em = $('#ae').value.trim(), pw = $('#ap').value; if (!em || !pw) return $('#aerr').textContent = 'Escribe tu correo y contraseña';
      const b = $('#ok'); b.disabled = true; b.innerHTML = '<span class="spin"></span>'; $('#aerr').textContent = '';
      try {
        if (mode === 'up') {
          const r = await Cloud.signUp(em, pw);
          if (r.needsConfirm) { sheet(`<h3>Revisa tu correo</h3><p>Te enviamos un enlace a <b>${esc(em)}</b> para confirmar la cuenta. Después vuelve aquí y toca "Ingresar".</p><div class="sheet-acts"><button class="btn pri" id="ok2">Ingresar</button></div>`, () => $('#ok2').onclick = () => authSheet('in')); return; }
          S.user = r.user;
        } else S.user = await Cloud.signIn(em, pw);
        LS.set('tm-mode', 'cloud'); closeSheet(); home(); toast('Sesión iniciada · sincronizando'); syncNow();
      } catch (e) { b.disabled = false; b.textContent = mode === 'in' ? 'Ingresar' : 'Crear cuenta'; $('#aerr').textContent = errText(e); }
    };
  });
}
function settingsSheet() {
  const u = S.user, last = u && LS.get('tm-last-' + u.id, 0);
  sheet(`<h3>Ajustes</h3>
    <div class="box2"><b>Cuenta</b>
      ${u ? `<p class="note" style="margin:4px 0 10px">${esc(u.email)}<br>${S.sync.st === 'err' ? `<span style="color:var(--red)">${esc(S.sync.msg)}</span>` : last ? 'Última sincronización: ' + new Date(last).toLocaleString('es-CL') : 'Aún no sincroniza'}</p>
        <div class="row"><button class="btn pri" id="sn" style="flex:1">Sincronizar ahora</button><button class="btn ghost" id="so">Cerrar sesión</button></div>`
      : `<p class="note" style="margin:4px 0 10px">Estás sin cuenta: tus datos están solo en este celular.</p><div class="row"><button class="btn pri" id="li" style="flex:1">Ingresar</button><button class="btn" id="lc" style="flex:1">Crear cuenta</button></div>`}</div>
    <div class="box2"><b>Formato de las fotos</b><p class="note" style="margin:4px 0 10px">Siempre se guarda el campo completo del ocular. Elige cómo se muestran y se exportan.</p>
      <div class="seg" id="fmt"><button data-f="square">Cuadrada</button><button data-f="circle">Circular</button></div></div>
    <p class="note" style="margin-top:14px">ThinMap · ${OLD ? 'dirección antigua' : esc(location.host)}</p>`, () => {
    const paint = () => $$('#fmt button').forEach(b => b.classList.toggle('on', b.dataset.f === S.fmt)); paint();
    $$('#fmt button').forEach(b => b.onclick = () => { S.fmt = b.dataset.f; LS.set('tm-fmt', S.fmt); paint(); toast(S.fmt === 'square' ? 'Fotos cuadradas' : 'Fotos circulares'); });
    if (u) {
      $('#sn').onclick = async () => { $('#sn').innerHTML = '<span class="spin"></span>'; await syncNow(); settingsSheet(); };
      $('#so').onclick = async () => { await Cloud.signOut(); S.user = null; LS.set('tm-mode', 'local'); closeSheet(); toast('Sesión cerrada · tus datos siguen en este celular'); home(); };
    } else { $('#li').onclick = () => authSheet('in'); $('#lc').onclick = () => authSheet('up'); }
  });
}

/* ================= INICIO ================= */
async function home() {
  stopScope(); S.view = 'home'; S.corte = null;
  const cs = (await all('cortes')).sort((a, b) => b.created - a.created);
  const counts = {}; for (const p of await all('puntos')) counts[p.corte] = (counts[p.corte] || 0) + 1;
  $('#app').innerHTML = `<div class="home">
    <div class="bar"><span class="logo">${ICON}ThinMap</span><span class="sp"></span>${syncPill()}<button class="ico" id="set" title="Ajustes">${I.gear}</button></div>
    ${OLD ? `<div class="banner"><b>ThinMap tiene nueva dirección:</b> <a href="${NEW_URL}">thinmap-app.github.io</a><br><span style="opacity:.8">Si usas cuenta, ingresa allá y tus datos aparecerán. Si no, guarda un respaldo de cada corte y ábrelo allá.</span></div>` : ''}
    <div class="titlecard"><h1 class="disp">Cortes</h1><p class="note" style="margin:0">Recorre el corte en el microscopio, mira en el mapa dónde estás y marca puntos con sus fotos.</p><div class="ml"></div></div>
    <div class="cards">${cs.length ? cs.map(c => `<button class="corte" data-id="${c.id}">
        <img src="${c.thumb}" alt=""><div><b>${esc(c.name)}</b><span>${counts[c.id] || 0} punto${(counts[c.id] || 0) === 1 ? '' : 's'} · ${c.nc ? 'LPP y NC' : 'solo LPP'}${c.mm ? ` · ${c.mm} mm` : ''}</span></div></button>`).join('')
      : `<div class="empty">Aún no tienes cortes.<br>Crea uno con el escaneo completo en luz plana (y si tienes, el de nícoles cruzados).</div>`}</div>
    <div class="btn wide file light" style="margin-top:10px">Abrir un respaldo (.thinmap.zip)<input type="file" accept=".zip,application/zip" id="imp"></div>
    <p class="note" style="margin:16px 6px 0">Necesitas el celular fijo al ocular con un adaptador. ${S.user ? 'Tus datos se respaldan en tu cuenta.' : 'Sin cuenta, tus datos están solo en este celular.'}</p>
  </div>
  <button class="btn pri fab" id="new">${I.plus} Nuevo corte</button>`;
  $('#new').onclick = newCorte; $('#set').onclick = settingsSheet; $('#syncpill').onclick = settingsSheet;
  $('#imp').onchange = e => e.target.files[0] && importBackup(e.target.files[0]);
  $$('.corte').forEach(b => b.onclick = () => openCorte(b.dataset.id));
}

// mosaico a resolución original para el zoom nítido
async function makeTiles(kind, id, dec) {
  const { bmp, ow, oh } = dec;
  if (Math.max(ow, oh) <= WORK * 1.15) return null;
  const nx = Math.ceil(ow / TILE), ny = Math.ceil(oh / TILE), c = document.createElement('canvas'), g = c.getContext('2d');
  for (let ty = 0; ty < ny; ty++) for (let tx_ = 0; tx_ < nx; tx_++) {
    const w = Math.min(TILE, ow - tx_ * TILE), h = Math.min(TILE, oh - ty * TILE);
    c.width = w; c.height = h; g.drawImage(bmp, tx_ * TILE, ty * TILE, w, h, 0, 0, w, h);
    await put('blobs', await toBlob(c, 0.88), `tile-${kind}-${id}-${tx_}-${ty}`);
  }
  return { nx, ny, w: ow, h: oh, T: TILE };
}
async function dropTiles(kind, id) { for (const k of await blobKeys(`tile-${kind}-${id}-`)) await del('blobs', k); }

function newCorte() {
  const f = {};
  sheet(`<h3>Nuevo corte</h3>
    <label class="f">Nombre</label><input id="nm" placeholder="Ej: TDMN-12A">
    <label class="f">Escaneo en luz plana (LPP) · obligatorio</label>
    <div class="btn wide file">Elegir imagen<input type="file" accept="image/*" id="flpp"></div><div class="fileok" id="olpp"></div>
    <label class="f">Escaneo en nícoles cruzados (NC) · opcional</label>
    <div class="btn wide file">Elegir imagen<input type="file" accept="image/*" id="fnc"></div><div class="fileok" id="onc"></div>
    <label class="f">Ancho real del corte en mm · opcional</label><input id="mm" inputmode="decimal" placeholder="Ej: 27">
    <p class="note">Con el ancho tendrás barra de escala, regla en µm y posiciones en milímetros.</p>
    <div class="sheet-acts"><button class="btn ghost" id="cx">Cancelar</button><button class="btn pri" id="ok" disabled>Crear</button></div>`, () => {
    const chk = () => $('#ok').disabled = !(f.lpp && $('#nm').value.trim());
    $('#flpp').onchange = e => { f.lpp = e.target.files[0]; $('#olpp').textContent = f.lpp ? '✓ ' + f.lpp.name : ''; if (!$('#nm').value && f.lpp) $('#nm').value = f.lpp.name.replace(/\.[^.]+$/, '').replace(/[_-](LPP|lpp|PPL|ppl).*$/, ''); chk(); };
    $('#fnc').onchange = e => { f.nc = e.target.files[0]; $('#onc').textContent = f.nc ? '✓ ' + f.nc.name : ''; };
    $('#nm').oninput = chk; $('#cx').onclick = closeSheet;
    $('#ok').onclick = async () => {
      sheet.lock = true; const ok = $('#ok'); ok.disabled = true; ok.innerHTML = '<span class="spin"></span> Procesando';
      try {
        const id = uid(), rec = { id, name: $('#nm').value.trim(), created: Date.now(), calib: {}, mm: num($('#mm').value), tiles: {} };
        const L = await decodeImage(f.lpp, WORK);
        rec.lppW = L.ow; rec.lppH = L.oh; rec.thumb = scaled(L.canvas, 160).toDataURL('image/jpeg', 0.7);
        await putBlob('work-lpp-' + id, await toBlob(L.canvas, 0.92));
        ok.innerHTML = '<span class="spin"></span> Preparando zoom';
        rec.tiles.lpp = await makeTiles('lpp', id, L);
        if (f.nc) {
          const C = await decodeImage(f.nc, WORK); rec.nc = true; await putBlob('work-nc-' + id, await toBlob(C.canvas, 0.92));
          rec.tiles.nc = await makeTiles('nc', id, C);
        }
        await saveRec('cortes', rec); closeSheet(); openCorte(id);
      } catch (e) { sheet.lock = false; ok.disabled = false; ok.textContent = 'Crear'; toast('No pude leer la imagen: ' + e.message, 5000); }
    };
  });
}

/* ================= CORTE ================= */
async function loadScan(kind, id) {
  const b = await get('blobs', `work-${kind}-${id}`); if (!b) return null;
  const { canvas } = await decodeImage(b, WORK);
  const g = grayOf(canvas);
  await W('loadScan', { kind, w: canvas.width, h: canvas.height, gray: g }, [g.buffer]);
  return { canvas, w: canvas.width, h: canvas.height, thumb: scaled(canvas, 700) };
}
async function openCorte(id) {
  const c = await get('cortes', id); if (!c) return home();
  c.calib = c.calib || {}; c.tiles = c.tiles || {};
  S.view = 'corte'; S.corte = c; S.tab = 'scope'; S.mode = 'lpp'; S.auto = true; S.pos = null; S.status = 'idle'; S.color = 'mineral';
  S.obj = c.lastObj || 10; T.ruler = []; T.lppRef = c.lppRef || null;
  $('#app').innerHTML = `<div class="scope" id="scope"><video id="vid" playsinline muted autoplay></video><canvas id="ov"></canvas>
      <div class="startcam" id="startcam"><div class="box"><span class="spin"></span><p class="note">Cargando el escaneo…</p></div></div>
      <div class="mini hide" id="mini"><canvas id="minic"></canvas></div>
      <button class="ico dark rulerb hide" id="rul" title="Regla">${I.ruler}</button>
      <div class="ctrl hide" id="ctrl">
        <div class="row" style="justify-content:space-between;margin-bottom:10px"><span class="status" id="st"><i class="dot"></i><span>—</span></span>
          <button class="chip" id="loc">Ubicar</button></div>
        <div class="row" style="justify-content:space-between">
          <div><div class="chips" id="objs">${OBJS.map(o => `<button class="chip" data-o="${o}">${o}x</button>`).join('')}</div>
               <div class="chips" style="margin-top:6px"><button class="chip" data-m="auto">Auto</button><button class="chip" data-m="lpp">Luz plana</button><button class="chip nc" data-m="nc">Nícoles ×</button></div></div>
          <button class="mark" id="mark">Marcar</button>
        </div></div></div>
    <div id="layer"></div>
    <div class="top"><div class="bar" style="padding:6px"><button class="ico" id="bk">${I.back}</button><h2>${esc(c.name)}</h2>
      <div class="tabs"><button class="tab" data-t="scope">Vista</button><button class="tab" data-t="map">Mapa</button><button class="tab" data-t="list">Puntos</button></div>
      <button class="ico" id="mo">${I.more}</button></div></div>`;
  $('#bk').onclick = home; $('#mo').onclick = corteMenu;
  $$('.tab').forEach(b => b.onclick = () => setTab(b.dataset.t));
  $$('[data-o]').forEach(b => b.onclick = () => setObj(+b.dataset.o));
  $$('[data-m]').forEach(b => b.onclick = () => setMode(b.dataset.m));
  $('#mark').onclick = markPoint; $('#loc').onclick = () => requestLocate(true);
  $('#mini').onclick = () => setTab('map');
  $('#rul').onclick = () => { T.rulerOn = !T.rulerOn; T.ruler = []; $('#rul').classList.toggle('on', T.rulerOn); if (T.rulerOn) toast(scaleOK() ? 'Toca dos puntos en la imagen para medir' : 'Para medir agrega el ancho del corte en ⋯'); };
  $('#ov').onclick = e => {
    if (!T.rulerOn) return;
    const r = $('#ov').getBoundingClientRect(); if (T.ruler.length >= 2) T.ruler = [];
    T.ruler.push(screenToVideo(e.clientX - r.left, e.clientY - r.top));
  };
  S.pts = (await ptsOf(id)).sort((a, b) => a.n - b.n || String(a.name).localeCompare(b.name));
  S.scans = {};
  S.scans.lpp = await loadScan('lpp', id);
  if (!S.scans.lpp) { toast('El escaneo de este corte aún no está en este dispositivo. Espera a que termine de sincronizar.', 5000); return home(); }
  if (c.nc) S.scans.nc = await loadScan('nc', id);
  if (S.corte !== c) return;
  setTab('scope'); paintChips();
  $('#startcam').innerHTML = `<div class="box">${ICON.replace('<svg', '<svg style="width:64px;height:64px"')}
    <p>Pon el celular en el adaptador del ocular y enfoca el corte.</p>
    <button class="btn pri wide" id="cam">Activar cámara</button>
    <div class="btn wide file" style="margin-top:10px">Usar un video grabado<input type="file" accept="video/*" id="vfile"></div>
    <p class="note" style="margin-top:14px">Consejo: deja el zoom de la cámara fijo y bloquea el enfoque y la exposición antes de empezar.</p></div>`;
  $('#cam').onclick = () => startScope({ camera: true });
  $('#vfile').onchange = e => e.target.files[0] && startScope({ file: e.target.files[0] });
}
function paintChips() {
  $$('[data-o]').forEach(b => b.classList.toggle('on', +b.dataset.o === S.obj));
  $$('[data-m]').forEach(b => b.classList.toggle('on', b.dataset.m === 'auto' ? S.auto : b.dataset.m === S.mode));
  $$('.tab').forEach(b => b.classList.toggle('on', b.dataset.t === S.tab));
}
function setTab(t) {
  S.tab = t; paintChips();
  const L = $('#layer'); L.innerHTML = '';
  $('#scope').style.visibility = t === 'scope' ? 'visible' : 'hidden';
  if (t === 'map') mapView(L, {});
  if (t === 'list') listView(L);
}
function corteMenu() {
  const c = S.corte, A = stageFit();
  sheet(`<h3>${esc(c.name)}</h3>
    <label class="f">Nombre</label><input id="nm" value="${esc(c.name)}">
    <label class="f">Ancho real del corte (mm)</label><input id="mm" inputmode="decimal" value="${c.mm || ''}" placeholder="Para escala y regla">
    <label class="f">Unidad de las coordenadas de la microsonda</label><input id="su" value="${esc(c.stageUnit || 'mm')}" placeholder="mm o µm">
    <div class="sheet-acts"><button class="btn pri" id="sv">Guardar</button></div>
    <div class="box2"><b>Coordenadas de la microsonda</b><p class="note" style="margin:4px 0 0">${A ? `Listas con ${A.n} referencias (error medio ${A.rms.toPrecision(2)} ${esc(c.stageUnit || 'mm')}). Se calculan para todos los puntos y van en la tabla exportada.` : refPts().length >= 3 ? 'Tus referencias están casi en línea recta: agrega una que forme un triángulo con las otras.' : `Elige ${refPts().length ? 3 - refPts().length + ' punto(s) más' : '3 puntos'} repartidos en el corte, búscalos en la microsonda y anota su X e Y en el detalle de cada punto ("Referencia microsonda").`}</p></div>
    <div style="margin-top:14px;display:grid;gap:8px">
      <button class="btn wide" id="cal">Calibrar de nuevo el objetivo ${S.obj}x</button>
      <button class="btn wide" id="exp">Exportar puntos (.zip)</button>
      <button class="btn wide" id="bak">Guardar respaldo del corte</button>
      <div class="btn wide file">${c.nc ? 'Reemplazar' : 'Agregar'} escaneo en nícoles cruzados<input type="file" accept="image/*" id="fnc"></div>
      ${!c.tiles?.lpp ? `<div class="btn wide file">Zoom nítido: subir el escaneo LPP original<input type="file" accept="image/*" id="forig"></div>` : ''}
      <button class="btn wide danger" id="dl">Eliminar corte</button></div>`, () => {
    $('#sv').onclick = async () => { c.name = $('#nm').value.trim() || c.name; c.mm = num($('#mm').value); c.stageUnit = $('#su').value.trim() || 'mm'; await saveRec('cortes', c); $('.top h2').textContent = c.name; closeSheet(); toast('Guardado'); };
    $('#cal').onclick = () => { closeSheet(); if (!S.running) return toast('Primero activa la cámara'); calibrate(); };
    $('#exp').onclick = () => { closeSheet(); exportZip(); };
    $('#bak').onclick = () => { closeSheet(); exportBackup(); };
    $('#fnc').onchange = async e => {
      const f = e.target.files[0]; if (!f) return; sheet.lock = true; toast('Procesando…', 20000);
      const C = await decodeImage(f, WORK); await putBlob('work-nc-' + c.id, await toBlob(C.canvas, 0.92));
      await dropTiles('nc', c.id); c.tiles.nc = await makeTiles('nc', c.id, C);
      c.nc = true; await saveRec('cortes', c); S.scans.nc = await loadScan('nc', c.id); closeSheet(); toast('Escaneo NC listo');
    };
    const fo = $('#forig'); if (fo) fo.onchange = async e => {
      const f = e.target.files[0]; if (!f) return; sheet.lock = true; toast('Preparando zoom nítido…', 30000);
      try {
        const L = await decodeImage(f, 400);
        if (Math.abs(L.ow / L.oh - c.lppW / c.lppH) > 0.01) { sheet.lock = false; return toast('Esa imagen no tiene la misma forma que el escaneo del corte', 4000); }
        c.tiles.lpp = await makeTiles('lpp', c.id, L); c.lppW = L.ow; c.lppH = L.oh; await saveRec('cortes', c); closeSheet();
        toast(c.tiles.lpp ? 'Zoom nítido listo' : 'La imagen ya estaba a resolución completa');
      } catch (er) { sheet.lock = false; toast('No pude leer la imagen'); }
    };
    $('#dl').onclick = () => sheet(`<h3>¿Eliminar "${esc(c.name)}"?</h3><p class="note">Se borran el escaneo, los ${S.pts.length} puntos y sus fotos de este dispositivo. No se puede deshacer.</p>
      <div class="sheet-acts"><button class="btn ghost" id="no">Cancelar</button><button class="btn danger" id="si">Eliminar</button></div>`, () => {
      $('#no').onclick = closeSheet;
      $('#si').onclick = async () => {
        for (const p of S.pts) await delRec('puntos', p.id, photosOf(p).map(f => f.key), c.id);
        await dropTiles('lpp', c.id); await dropTiles('nc', c.id);
        await delRec('cortes', c.id, ['work-lpp-' + c.id, 'work-nc-' + c.id]); closeSheet(); home();
      };
    });
  });
}

/* ================= CÁMARA Y SEGUIMIENTO ================= */
const T = { key: null, last: null, still: 0, travel: 0, lost: 0, needLocate: false, busy: false, circle: null, frameN: 0, lastT: 0, ruler: [], rulerOn: false, lumHist: [] };
let raf = 0, stream = null, wake = null;
const cc = document.createElement('canvas'); cc.width = cc.height = N; const ccg = cc.getContext('2d', { willReadFrequently: true });
const dc = document.createElement('canvas'); dc.width = 160; const dcg = dc.getContext('2d', { willReadFrequently: true });

async function startScope(src) {
  const v = $('#vid');
  try {
    if (src.camera) {
      stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 3840 }, height: { ideal: 2160 } } });
      v.srcObject = stream;
    } else { v.src = URL.createObjectURL(src.file); v.loop = true; }
    await v.play();
  } catch (e) { toast('No pude abrir la cámara: ' + e.message, 5000); return; }
  try { wake = await navigator.wakeLock?.request('screen'); } catch (e) { }
  $('#startcam').remove(); $('#ctrl').classList.remove('hide'); $('#mini').classList.remove('hide'); $('#rul').classList.remove('hide');
  S.running = true; Object.assign(T, { key: null, last: null, still: 0, travel: 0, lost: 0, busy: false, circle: null, frameN: 0 });
  if (!calibFor(S.obj)) setTimeout(calibrate, 400); else setStatus('mov', 'Toca el mapa donde estás');
  loop();
}
function stopScope() {
  cancelAnimationFrame(raf); S.running = false;
  if (stream) stream.getTracks().forEach(t => t.stop()); stream = null;
  try { wake && wake.release(); } catch (e) { } wake = null;
}
function detectCircle(v) {
  const vw = v.videoWidth, vh = v.videoHeight; if (!vw) return null;
  dc.height = Math.round(160 * vh / vw); dcg.drawImage(v, 0, 0, dc.width, dc.height);
  const d = dcg.getImageData(0, 0, dc.width, dc.height).data, n = dc.width * dc.height;
  const L = new Uint8Array(n); const hist = new Uint32Array(256);
  for (let i = 0, j = 0; j < n; i += 4, j++) { L[j] = (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8; hist[L[j]]++; }
  let acc = 0, p95 = 255; for (let b = 0; b < 256; b++) { acc += hist[b]; if (acc > n * 0.95) { p95 = b; break; } }
  const thr = Math.max(12, p95 * 0.22);
  let a = 0, sx = 0, sy = 0;
  for (let y = 0; y < dc.height; y++) for (let x = 0; x < dc.width; x++) if (L[y * dc.width + x] > thr) { a++; sx += x; sy += y; }
  if (a < n * 0.05) return null;
  const k = vw / dc.width;
  let cx = sx / a * k, cy = sy / a * k, r = Math.sqrt(a / Math.PI) * k;
  r = Math.min(r, cx, cy, vw - cx, vh - cy, Math.min(vw, vh) / 2);
  return { cx, cy, r };
}
function grabCrop(v, c) { const h = c.r * 0.9; ccg.drawImage(v, c.cx - h, c.cy - h, 2 * h, 2 * h, 0, 0, N, N); return grayOf(cc); }
const camToScan = (dx, dy, p) => {
  const mx = p.mir ? -dx : dx, ca = Math.cos(p.a * Math.PI / 180), sa = Math.sin(p.a * Math.PI / 180);
  return [p.s * (ca * mx - sa * dy), p.s * (sa * mx + ca * dy)];
};
function median(g) { const h = new Uint32Array(256); for (let i = 0; i < g.length; i += 7) h[g[i]]++; let a = 0, n = Math.ceil(g.length / 7) / 2; for (let b = 0; b < 256; b++) { a += h[b]; if (a >= n) return b; } return 255; }
// luz plana o nícoles cruzados según el brillo del campo
function autoMode(g) {
  const m = median(g); T.lumHist.push(m); if (T.lumHist.length > 6) T.lumHist.shift();
  const mm = T.lumHist.slice().sort((a, b) => a - b)[T.lumHist.length >> 1];
  const ref = T.lppRef || 150;
  let mode = S.mode;
  if (mm < ref * 0.5) mode = 'nc'; else if (mm > ref * 0.72) mode = 'lpp';
  if (mode !== S.mode) { S.mode = mode; paintChips(); if (mode === 'lpp' && S.pos) { T.needLocate = true; T.still = 9; } else if (mode === 'nc') setStatus('ok', 'Nícoles ×: solo seguimiento'); }
}
function loop() {
  raf = requestAnimationFrame(loop);
  const v = $('#vid'); if (!v || v.readyState < 2) return;
  const now = performance.now(); if (now - T.lastT < 55) return; T.lastT = now;
  if (!T.circle || T.frameN % 25 === 0) { const c = detectCircle(v); if (c) T.circle = T.circle ? { cx: T.circle.cx * .6 + c.cx * .4, cy: T.circle.cy * .6 + c.cy * .4, r: T.circle.r * .6 + c.r * .4 } : c; }
  T.frameN++;
  drawOverlay();
  if (!T.circle) return;
  const g = grabCrop(v, T.circle), spec = OcularPC.spectrum(g);
  T.gray = g; T.spec = spec;
  if (S.auto && T.frameN % 3 === 0) autoMode(g);
  if (!S.pos) { drawMini(); return; }
  if (!T.key) { T.key = { spec, x: S.pos.x, y: S.pos.y }; T.last = { dx: 0, dy: 0 }; }
  const r = OcularPC.shift(T.key.spec, spec);
  if (r.peak < 0.04) {
    T.lost++; if (T.lost > 4) { T.needLocate = true; T.travel += 200; setStatus('bad', 'Perdí la posición: quédate quieto'); }
  } else {
    T.lost = 0;
    const [ox, oy] = camToScan(-r.dx, -r.dy, S.pos);
    const nx = T.key.x + ox, ny = T.key.y + oy, step = Math.hypot(r.dx - T.last.dx, r.dy - T.last.dy);
    T.last = r; T.travel += Math.hypot(nx - S.pos.x, ny - S.pos.y);
    S.pos.x = nx; S.pos.y = ny;
    if (step < 0.35) T.still++; else { T.still = 0; if (step > 1) { T.needLocate = true; if (S.status !== 'mov') setStatus('mov', 'Siguiendo…'); } }
    if (Math.hypot(r.dx, r.dy) > 40) { T.key = { spec, x: S.pos.x, y: S.pos.y }; T.last = { dx: 0, dy: 0 }; }
  }
  if (T.still >= 9 && T.needLocate && !T.busy) {
    if (S.mode === 'lpp') requestLocate(false);
    else { T.needLocate = false; setStatus('ok', 'Nícoles ×: solo seguimiento'); }
  }
  drawMini();
}
function calibFor(o) {
  const c = S.corte.calib || {}, W0 = S.scans.lpp.w;
  if (c[o]) return { s: c[o].s * W0, a: c[o].a, mir: c[o].mir, exact: true };
  const k = Object.keys(c).map(Number); if (!k.length) return null;
  const b = k[0]; return { s: c[b].s * W0 * b / o, a: c[b].a, mir: c[b].mir, exact: false };
}
function saveCalib(r) {
  const W0 = S.scans.lpp.w; S.corte.calib[S.obj] = { s: r.s / W0, a: r.a, mir: r.mir }; S.corte.lastObj = S.obj;
  if (T.gray) { const m = median(T.gray); T.lppRef = T.lppRef ? T.lppRef * 0.8 + m * 0.2 : m; S.corte.lppRef = T.lppRef; }
  clearTimeout(saveCalib.t); saveCalib.t = setTimeout(() => saveRec('cortes', S.corte), 800);
}
const fieldD = p => p.s * N / 0.9;
async function requestLocate(manual, opts = {}) {
  if (T.busy || !T.gray) return null;
  if (S.mode !== 'lpp') { if (manual) toast('Para ubicarte vuelve a luz plana'); return null; }
  const k = calibFor(S.obj); if (!k) { calibrate(); return null; }
  if (!S.pos) { if (manual) { setTab('map'); toast('Toca en el mapa dónde estás aproximadamente'); } return null; }
  T.busy = true; T.needLocate = false; setStatus('busy', 'Ubicando…');
  const p = S.pos, fd = fieldD(p), wide = opts.wide || T.travel > fd * 3;
  const R = wide ? Math.max(fd * 1.5, Math.min(T.travel * 0.6, fd * 6)) : Math.max(fd * 0.5, Math.min(T.travel * 0.3 + fd * 0.3, fd * 3));
  const angs = []; for (let d = -10; d <= 10; d += wide ? 5 : 2.5) angs.push(p.a + d);
  const frame = T.gray.slice(), spec = T.spec;
  const r = await W('locate', { kind: 'lpp', frame, est: { x: p.x, y: p.y, a: p.a, s: p.s }, R, angs, scales: opts.scales || [1], mirs: [p.mir], coarseD: 24, keep: 3 }, [frame.buffer]);
  T.busy = false;
  if (r && !r.error && r.score >= ACCEPT) {
    S.pos = { x: r.x, y: r.y, a: r.a, s: r.s, mir: r.mir }; S.score = r.score; T.travel = 0;
    T.key = { spec, x: r.x, y: r.y }; T.last = { dx: 0, dy: 0 };
    saveCalib(r); setStatus('ok', 'Ubicado · ' + r.score.toFixed(2));
    return r;
  }
  setStatus('bad', `No pude confirmar (${r && r.score != null ? r.score.toFixed(2) : '—'})`);
  if (manual) toast('No coincide. Prueba enfocando mejor o recalibra desde el menú ⋯');
  return null;
}
function setStatus(kind, txt) {
  S.status = kind; const st = $('#st'); if (!st) return;
  st.querySelector('.dot').className = 'dot ' + kind; st.querySelector('span').textContent = txt;
}
function setObj(o) {
  if (o === S.obj) return;
  S.obj = o; paintChips(); S.corte.lastObj = o; saveRec('cortes', S.corte);
  const k = calibFor(o);
  if (!k) return S.running && calibrate();
  if (S.pos) { S.pos.s = k.s; S.pos.a = k.a; }
  T.key = null;
  if (S.running && S.pos) requestLocate(true, k.exact ? {} : { wide: true, scales: [0.85, 0.92, 1, 1.08, 1.17] });
}
function setMode(m) {
  if (m === 'auto') { S.auto = !S.auto; paintChips(); toast(S.auto ? 'Detecto solo si estás en luz plana o nícoles cruzados' : 'Modo manual: elige la luz tú'); return; }
  S.auto = false;
  if (m === 'nc' && !S.corte.nc) toast('Sin escaneo NC: seguiré tu posición igual');
  S.mode = m; paintChips();
  if (m === 'lpp' && S.pos) { T.needLocate = true; T.still = 9; }
  else if (m === 'nc') setStatus('ok', 'Nícoles ×: solo seguimiento');
}

/* ---------- escala, regla y minimapa ---------- */
const scaleOK = () => !!(S.corte && S.corte.mm && S.pos && T.circle);
const umPerVideoPx = () => fieldD(S.pos) * (S.corte.mm * 1000 / S.scans.lpp.w) / (2 * T.circle.r);
function videoBox() {
  const v = $('#vid'), cw = v.clientWidth, ch = v.clientHeight, k = Math.min(cw / v.videoWidth, ch / v.videoHeight);
  return { k, ox: (cw - v.videoWidth * k) / 2, oy: (ch - v.videoHeight * k) / 2, cw, ch };
}
const screenToVideo = (x, y) => { const b = videoBox(); return { x: (x - b.ox) / b.k, y: (y - b.oy) / b.k }; };
function drawOverlay() {
  const cv = $('#ov'), v = $('#vid'); if (!cv || !v.videoWidth) return;
  const b = videoBox(), d = devicePixelRatio || 1;
  if (cv.width !== Math.round(b.cw * d) || cv.height !== Math.round(b.ch * d)) { cv.width = Math.round(b.cw * d); cv.height = Math.round(b.ch * d); }
  const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, b.cw, b.ch);
  if (!scaleOK()) return;
  const um = umPerVideoPx(), umPerScreen = um / b.k, c = T.circle;
  // barra de escala bajo el círculo
  const L = niceLen(umPerScreen * c.r * b.k * 0.6), px = L / umPerScreen;
  const x0 = b.ox + c.cx * b.k + c.r * b.k * 0.15, y0 = b.oy + (c.cy + c.r) * b.k - c.r * b.k * 0.12;
  g.lineWidth = 6; g.strokeStyle = '#000b'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + px, y0); g.stroke();
  g.lineWidth = 3; g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + px, y0); g.stroke();
  g.font = '700 12px system-ui'; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = '#000b';
  g.strokeText(fmtLen(L), x0 + px / 2, y0 - 7); g.fillStyle = '#fff'; g.fillText(fmtLen(L), x0 + px / 2, y0 - 7);
  g.textAlign = 'left'; const fv = `Campo ${fmtLen(2 * c.r * um)}`;
  g.strokeText(fv, b.ox + (c.cx - c.r) * b.k, b.oy + (c.cy - c.r) * b.k - 8); g.fillText(fv, b.ox + (c.cx - c.r) * b.k, b.oy + (c.cy - c.r) * b.k - 8);
  // regla
  if (T.rulerOn && T.ruler.length) {
    const P = T.ruler.map(p => [b.ox + p.x * b.k, b.oy + p.y * b.k]);
    g.strokeStyle = HERE; g.fillStyle = HERE; g.lineWidth = 2.5;
    if (P.length === 2) { g.beginPath(); g.moveTo(...P[0]); g.lineTo(...P[1]); g.stroke(); }
    for (const p of P) { g.beginPath(); g.arc(p[0], p[1], 5, 0, 7); g.fill(); }
    if (P.length === 2) {
      const dd = Math.hypot(T.ruler[1].x - T.ruler[0].x, T.ruler[1].y - T.ruler[0].y) * um, t = fmtLen(dd);
      const mx = (P[0][0] + P[1][0]) / 2, my = (P[0][1] + P[1][1]) / 2 - 12;
      g.font = '800 15px system-ui'; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = '#000c'; g.strokeText(t, mx, my); g.fillStyle = '#fff'; g.fillText(t, mx, my);
    }
  }
}
function drawMini() {
  const cv = $('#minic'); if (!cv || !S.scans.lpp) return;
  const sc = S.scans.lpp, Wd = 104, Hd = Math.round(Wd * sc.h / sc.w), dpr = devicePixelRatio || 1;
  if (cv.width !== Wd * dpr) { cv.width = Wd * dpr; cv.height = Hd * dpr; cv.style.width = Wd + 'px'; cv.style.height = Hd + 'px'; }
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.drawImage(S.mode === 'nc' && S.scans.nc ? S.scans.nc.thumb : sc.thumb, 0, 0, Wd, Hd);
  for (const p of S.pts) { g.fillStyle = minColor(p); g.beginPath(); g.arc(p.xf * Wd, p.yf * Hd, 2.2, 0, 7); g.fill(); }
  if (S.pos) {
    const k = Wd / sc.w, r = Math.max(7, fieldD(S.pos) / 2 * k), x = S.pos.x * k, y = S.pos.y * k, col = S.status === 'ok' ? HERE : '#ffffff';
    ring(g, x, y, r, col, 2, S.status === 'ok' ? [] : [3, 3]);
    g.fillStyle = col; g.beginPath(); g.arc(x, y, 1.8, 0, 7); g.fill();
  }
}

/* ================= MAPA ================= */
const tileCache = new Map();
function tileGet(kind, x, y, redraw) {
  const k = `tile-${kind}-${S.corte.id}-${x}-${y}`, c = tileCache.get(k);
  if (c) { if (c !== 'loading') { tileCache.delete(k); tileCache.set(k, c); } return c === 'loading' ? null : c; }
  tileCache.set(k, 'loading');
  get('blobs', k).then(b => b ? bitmapOf(b) : null).then(bm => {
    if (!bm) { tileCache.delete(k); return; }
    tileCache.set(k, bm);
    while (tileCache.size > 36) { const [ok, ov] = tileCache.entries().next().value; if (ov !== 'loading') ov.close && ov.close(); tileCache.delete(ok); }
    redraw();
  }).catch(() => tileCache.delete(k));
  return null;
}
function pointColor(p) {
  if (S.color === 'mineral') return minColor(p);
  const v = p.res && num(p.res[S.color]); if (v == null) return '#9aa6b4';
  const r = colRange(S.color); return ramp(r.max > r.min ? (v - r.min) / (r.max - r.min) : 0.5);
}
function colRange(col) { const vs = S.pts.map(p => p.res && num(p.res[col])).filter(v => v != null); return { min: Math.min(...vs), max: Math.max(...vs) }; }
function mapView(L, opt) {
  const cols = S.corte.resCols || [];
  L.innerHTML = `<div class="mapview" id="mv"><canvas id="mc"></canvas>
    <div class="zoomb"><button class="ico" id="zi">${I.plus}</button><button class="ico" id="zo">${I.minus}</button><button class="ico" id="zc">${I.target}</button></div>
    <div class="legend" id="lg"></div>
    <div class="mapbar" id="mb"></div></div>`;
  const cv = $('#mc'), sc = S.scans.lpp, V = { k: 1, x: 0, y: 0, nc: false };
  const fit = () => { const w = cv.clientWidth, h = cv.clientHeight; V.k = Math.min(w / sc.w, (h - 150) / sc.h) * 0.96; V.x = (w - sc.w * V.k) / 2; V.y = 70 + (h - 150 - sc.h * V.k) / 2; };
  const d0 = devicePixelRatio || 1; cv.width = cv.clientWidth * d0; cv.height = cv.clientHeight * d0;
  fit();
  const calib = opt.calib, trav = { on: false, a: null, b: null };
  const draw = () => {
    const d = devicePixelRatio || 1, g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0);
    const cw = cv.clientWidth, ch = cv.clientHeight;
    g.fillStyle = '#e7e8ec'; g.fillRect(0, 0, cw, ch); g.imageSmoothingQuality = 'high';
    const kind = V.nc && S.scans.nc ? 'nc' : 'lpp', S0 = S.scans[kind];
    g.drawImage(V.k < 0.5 ? S0.thumb : S0.canvas, V.x, V.y, sc.w * V.k, sc.h * V.k);
    // mosaico nítido si estamos muy cerca
    const tm = S.corte.tiles && S.corte.tiles[kind];
    if (tm && V.k > 1.05) {
      const f = sc.w / tm.w, x0 = Math.max(0, Math.floor((-V.x / V.k / f) / tm.T)), x1 = Math.min(tm.nx - 1, Math.floor(((cw - V.x) / V.k / f) / tm.T));
      const y0 = Math.max(0, Math.floor((-V.y / V.k / f) / tm.T)), y1 = Math.min(tm.ny - 1, Math.floor(((ch - V.y) / V.k / f) / tm.T));
      for (let ty = y0; ty <= y1; ty++) for (let tx_ = x0; tx_ <= x1; tx_++) {
        const bm = tileGet(kind, tx_, ty, draw); if (!bm) continue;
        g.drawImage(bm, V.x + tx_ * tm.T * f * V.k, V.y + ty * tm.T * f * V.k, bm.width * f * V.k, bm.height * f * V.k);
      }
    }
    const P = (x, y) => [V.x + x * V.k, V.y + y * V.k];
    // perfiles: línea entre sus puntos
    const groups = {}; for (const p of S.pts) if (p.traverse) (groups[p.traverse] = groups[p.traverse] || []).push(p);
    for (const k in groups) {
      const gp = groups[k].sort((a, b) => a.name.localeCompare(b.name)); g.lineWidth = 2; g.strokeStyle = '#ffffffb0'; g.setLineDash([4, 4]);
      g.beginPath(); gp.forEach((p, i) => { const [x, y] = P(p.xf * sc.w, p.yf * sc.h); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); g.setLineDash([]);
    }
    const circs = S.pts.map(p => { const [x, y] = P(p.xf * sc.w, p.yf * sc.h); const col = pointColor(p); return { x, y, r: Math.max(p.traverse ? 4 : 6, p.df * sc.w / 2 * V.k), label: p.traverse && V.k < 1.2 ? '' : p.name + (p.mineral && S.color === 'mineral' ? ' ' + p.mineral : ''), col }; });
    for (const c of circs) { ring(g, c.x, c.y, c.r, c.col, 2.5); if (c.r < 7) { g.fillStyle = c.col; g.beginPath(); g.arc(c.x, c.y, 2.5, 0, 7); g.fill(); } }
    const c = calib ? calib.c : S.pos; let here = null;
    if (c) {
      const [x, y] = P(c.x, c.y), r = Math.max(7, (calib ? calib.d / 2 : fieldD(c) / 2) * V.k);
      if (calib) { g.fillStyle = '#ff2d9533'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
      ring(g, x, y, r, HERE, 3, calib || S.status === 'ok' ? [] : [7, 5]);
      g.fillStyle = HERE; g.beginPath(); g.arc(x, y, 2.5, 0, 7); g.fill();
      here = { x, y, r };
    }
    labels(g, circs, 13, here ? [here] : []);
    if (trav.on && trav.a) {
      const a = P(trav.a.x, trav.a.y); g.fillStyle = '#fff'; g.beginPath(); g.arc(a[0], a[1], 5, 0, 7); g.fill();
      if (trav.b) { const b = P(trav.b.x, trav.b.y); g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); g.beginPath(); g.arc(b[0], b[1], 5, 0, 7); g.fill(); }
    }
  };
  V.draw = draw; mapView.V = V;
  const paintLegend = () => {
    const lg = $('#lg'); if (!lg) return;
    if (S.color === 'mineral') {
      const used = [...new Set(S.pts.map(p => p.mineral).filter(Boolean))];
      lg.innerHTML = used.map(m => `<span><i style="background:${MIN[m] || MIN.Otro}"></i>${esc(m)}</span>`).join('');
    } else { const r = colRange(S.color); lg.innerHTML = `<span>${esc(S.color)}</span><span class="grad"></span><span>${r.min.toPrecision(3)} – ${r.max.toPrecision(3)}</span>`; }
    lg.classList.toggle('hide', !lg.innerHTML);
  };
  // gestos
  const ptrs = new Map(); let pinch = null, moved = 0;
  cv.onpointerdown = e => {
    cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.offsetX, y: e.offsetY }); moved = 0;
    if (calib) { const cx = V.x + calib.c.x * V.k, cy = V.y + calib.c.y * V.k; calib.drag = Math.hypot(e.offsetX - cx, e.offsetY - cy) < Math.max(40, calib.d / 2 * V.k + 10); }
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), k: V.k, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, vx: V.x, vy: V.y }; if (calib) calib.drag = false; }
  };
  cv.onpointermove = e => {
    const p = ptrs.get(e.pointerId); if (!p) return;
    const dx = e.offsetX - p.x, dy = e.offsetY - p.y; p.x = e.offsetX; p.y = e.offsetY; moved += Math.abs(dx) + Math.abs(dy);
    if (ptrs.size === 2 && pinch) {
      const [a, b] = [...ptrs.values()], nk = pinch.k * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d;
      V.x = pinch.mx - (pinch.mx - pinch.vx) * nk / pinch.k; V.y = pinch.my - (pinch.my - pinch.vy) * nk / pinch.k; V.k = nk;
    } else if (calib && calib.drag) { calib.c.x += dx / V.k; calib.c.y += dy / V.k; }
    else { V.x += dx; V.y += dy; }
    draw();
  };
  cv.onpointerup = cv.onpointercancel = e => {
    ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null;
    if (moved < 6 && ptrs.size === 0) tap(e.offsetX, e.offsetY);
    if (calib) calib.drag = false;
  };
  cv.onwheel = e => { e.preventDefault(); zoomAt(e.offsetX, e.offsetY, e.deltaY < 0 ? 1.2 : 1 / 1.2); };
  const zoomAt = (mx, my, f) => { V.x = mx - (mx - V.x) * f; V.y = my - (my - V.y) * f; V.k *= f; draw(); };
  $('#zi').onclick = () => zoomAt(cv.clientWidth / 2, cv.clientHeight / 2, 1.5);
  $('#zo').onclick = () => zoomAt(cv.clientWidth / 2, cv.clientHeight / 2, 1 / 1.5);
  $('#zc').onclick = () => {
    const c = calib ? calib.c : S.pos; if (!c) { fit(); return draw(); }
    const d = calib ? calib.d : fieldD(c); fit();
    V.k = Math.min(4, Math.max(V.k, cv.clientWidth / (d * 6)));
    V.x = cv.clientWidth / 2 - c.x * V.k; V.y = cv.clientHeight / 2 - c.y * V.k; draw();
  };
  const tap = (x, y) => {
    const sx = (x - V.x) / V.k, sy = (y - V.y) / V.k;
    if (calib) { calib.c.x = sx; calib.c.y = sy; draw(); return; }
    if (trav.on) {
      if (sx < 0 || sy < 0 || sx > sc.w || sy > sc.h) return;
      if (!trav.a || trav.b) { trav.a = { x: sx, y: sy }; trav.b = null; bar(); }
      else { trav.b = { x: sx, y: sy }; bar(); }
      return draw();
    }
    for (const p of S.pts) { const r = Math.max(14, p.df * sc.w / 2 * V.k); if (Math.hypot(V.x + p.xf * sc.w * V.k - x, V.y + p.yf * sc.h * V.k - y) < r) return pointDetail(p); }
    if (!S.running) return toast('Activa la cámara en "Vista" para ubicarte');
    const k = calibFor(S.obj); if (!k) return calibrate();
    S.pos = { x: sx, y: sy, a: (S.pos || k).a, s: (S.pos && S.pos.s) || k.s, mir: k.mir }; T.key = null; T.travel = fieldD(S.pos) * 2;
    draw(); toast('Buscando aquí…'); setTab('scope'); requestLocate(true, { wide: true });
  };
  // barra inferior
  const mb = $('#mb');
  const bar = () => {
    if (calib) {
      mb.innerHTML = `<b>Calibrar el objetivo ${S.obj}x</b><p class="note" style="margin:4px 0 0">Mueve el círculo hasta donde estás aproximadamente y ajusta su tamaño al campo del ocular. Si no sabes dónde estás, busca en todo el corte.</p>
        <div class="range"><span class="note">Tamaño</span><input type="range" id="rg" min="0" max="1000" value="500"></div>
        <div class="sheet-acts" style="margin-top:10px"><button class="btn ghost" id="cx">Cancelar</button><button class="btn" id="gall">Todo el corte</button><button class="btn pri" id="go">Buscar aquí</button></div>`;
      const dmin = sc.w * 0.004, dmax = sc.w * 0.25, rg = $('#rg');
      rg.value = Math.round(1000 * Math.log(calib.d / dmin) / Math.log(dmax / dmin));
      rg.oninput = () => { calib.d = dmin * Math.pow(dmax / dmin, rg.value / 1000); draw(); };
      $('#cx').onclick = () => setTab('scope');
      $('#go').onclick = () => runCalib(false);
      $('#gall').onclick = () => runCalib(true);
    } else if (trav.on) {
      mb.innerHTML = `<b>Nuevo perfil</b><p class="note" style="margin:4px 0 0">${!trav.a ? 'Toca el inicio del perfil (por ejemplo, el núcleo).' : !trav.b ? 'Ahora toca el final (por ejemplo, el borde).' : 'Ajusta los puntos tocando de nuevo, o créalo.'}</p>
        <div class="sheet-acts" style="margin-top:10px"><button class="btn ghost" id="tc">Cancelar</button><button class="btn pri" id="tok" ${trav.b ? '' : 'disabled'}>Crear perfil</button></div>`;
      $('#tc').onclick = () => { trav.on = false; trav.a = trav.b = null; bar(); draw(); };
      $('#tok').onclick = () => traverseSheet(trav.a, trav.b, () => { trav.on = false; trav.a = trav.b = null; bar(); paintLegend(); draw(); });
    } else {
      mb.innerHTML = `<div class="row" style="justify-content:space-between;gap:8px;flex-wrap:wrap">
        <select id="cby" class="sel"><option value="mineral">Color: mineral</option>${cols.map(c => `<option value="${esc(c)}" ${S.color === c ? 'selected' : ''}>Color: ${esc(c)}</option>`).join('')}</select>
        <div class="row" style="gap:6px"><button class="chip" id="tr">Perfil</button>${S.corte.nc ? `<button class="chip" id="swnc">Ver NC</button>` : ''}</div></div>
        <p class="note" style="margin:8px 0 0">${S.pts.length} punto${S.pts.length === 1 ? '' : 's'} · toca un punto para verlo, o el mapa para ubicarte ahí</p>`;
      $('#cby').onchange = e => { S.color = e.target.value; paintLegend(); draw(); };
      $('#tr').onclick = () => { trav.on = true; bar(); };
      const sw = $('#swnc'); if (sw) sw.onclick = () => { V.nc = !V.nc; sw.classList.toggle('on', V.nc); draw(); };
    }
  };
  const runCalib = async (global) => {
    if (!T.gray) return toast('No veo imagen de la cámara todavía');
    if (S.mode !== 'lpp') { S.mode = 'lpp'; paintChips(); }
    const b = $(global ? '#gall' : '#go'); $('#go').disabled = $('#gall').disabled = true; b.innerHTML = '<span class="spin"></span> Buscando';
    if (global) toast('Buscando en todo el corte, puede tardar unos segundos…', 15000);
    const known = Object.keys(S.corte.calib || {}).length ? calibFor(S.obj) : null;
    const angs = []; for (let a = -180; a < 180; a += global ? 12 : 10) angs.push(a);
    const scales = []; if (global) { for (const f of known ? [1] : [1 / 1.15, 1, 1.15]) scales.push(f); } else for (let i = -3; i <= 3; i++) scales.push(Math.pow(1.13, i));
    const s0 = known && global ? known.s : calib.d * 0.9 / N, frame = T.gray.slice(), spec = T.spec;
    const est = global ? { x: sc.w / 2, y: sc.h / 2, a: 0, s: s0 } : { x: calib.c.x, y: calib.c.y, a: 0, s: s0 };
    const R = global ? Math.max(sc.w, sc.h) : Math.max(calib.d * 1.6, sc.w * 0.03);
    const r = await W('locate', { kind: 'lpp', frame, est, R, angs, scales, mirs: known ? [known.mir] : [false, true], coarseD: global ? 11 : 16, keep: global ? 10 : 6 }, [frame.buffer]);
    $('#go').disabled = $('#gall').disabled = false; $('#go').textContent = 'Buscar aquí'; $('#gall').textContent = 'Todo el corte'; $('#toast').hidden = true;
    if (r && !r.error && r.score >= ACCEPT_CAL) {
      S.pos = { x: r.x, y: r.y, a: r.a, s: r.s, mir: r.mir }; S.score = r.score; saveCalib(r);
      T.key = { spec, x: r.x, y: r.y }; T.last = { dx: 0, dy: 0 }; T.travel = 0;
      setStatus('ok', 'Ubicado · ' + r.score.toFixed(2)); setTab('scope');
      toast(`Calibrado ${S.obj}x ✓ (coincidencia ${r.score.toFixed(2)})`);
    } else toast(global ? `No lo encontré en todo el corte (${r && r.score != null ? r.score.toFixed(2) : '—'}). Ajusta el tamaño del círculo y prueba de nuevo.` : `No lo encontré (${r && r.score != null ? r.score.toFixed(2) : '—'}). Acerca el círculo, ajusta el tamaño o busca en todo el corte.`, 4500);
  };
  bar(); paintLegend();
  if (calib || S.pos) $('#zc').click(); else draw();
  const live = () => { if (!document.body.contains(cv)) return; if (!calib && !trav.on) draw(); setTimeout(live, 300); }; live();
}
function calibrate() {
  if (!S.scans.lpp) return;
  const sc = S.scans.lpp, k = calibFor(S.obj);
  const c = S.pos ? { x: S.pos.x, y: S.pos.y } : { x: sc.w / 2, y: sc.h / 2 };
  const d = k ? k.s * N / 0.9 : sc.w * 0.06;
  S.tab = 'map'; paintChips(); $('#scope').style.visibility = 'hidden';
  mapView($('#layer'), { calib: { c, d } });
}

/* ================= PUNTOS: fotos, mineral, perfiles ================= */
function photosOf(p) {
  if (p.photos) return p.photos;
  const out = []; if (p.lpp !== false && (p.lpp || p.thumb)) out.push({ key: `p-${p.id}-lpp`, kind: 'lpp', obj: p.obj });
  if (p.nc) out.push({ key: `p-${p.id}-nc`, kind: 'nc', obj: p.obj }); return out;
}
const KIND = { lpp: 'Luz plana', nc: 'Nícoles cruzados', ext: 'Extinción', otra: 'Otra' };
async function capturePhoto() {
  const v = $('#vid'), c = T.circle, h = c ? c.r * 1.02 : Math.min(v.videoWidth, v.videoHeight) / 2;
  const cx = c ? c.cx : v.videoWidth / 2, cy = c ? c.cy : v.videoHeight / 2;
  const x0 = Math.max(0, cx - h), y0 = Math.max(0, cy - h), w = Math.min(v.videoWidth - x0, 2 * h), hh = Math.min(v.videoHeight - y0, 2 * h);
  const o = document.createElement('canvas'); o.width = Math.round(w); o.height = Math.round(hh);
  o.getContext('2d').drawImage(v, x0, y0, w, hh, 0, 0, o.width, o.height);
  const um = scaleOK() ? umPerVideoPx() : null, blob = await toBlob(o, 0.93);
  const sq = await renderPhoto(blob, { um }, 'square');
  return { blob, um, thumb: scaled(sq, 160).toDataURL('image/jpeg', 0.75) };
}
// la foto se guarda con el campo circular completo; se muestra y exporta cuadrada (el cuadrado inscrito) o circular
async function renderPhoto(blob, meta, fmt) {
  fmt = fmt || S.fmt;
  const bm = await bitmapOf(blob), W0 = bm.width, H0 = bm.height, o = document.createElement('canvas'), g = o.getContext('2d');
  if (fmt === 'square') {
    const r = Math.min(W0, H0) / 2 / 1.02, side = Math.floor(r * Math.SQRT2 * 0.985);
    o.width = o.height = side; g.drawImage(bm, (W0 - side) / 2, (H0 - side) / 2, side, side, 0, 0, side, side);
  } else { o.width = W0; o.height = H0; g.drawImage(bm, 0, 0); }
  if (meta && meta.um) {
    const um = meta.um, L = niceLen(um * o.width * 0.25), px = L / um, s = o.width / 600;
    const bx = fmt === 'square' ? o.width * 0.95 - px : o.width / 2 - px / 2, by = fmt === 'square' ? o.height * 0.94 : o.height * 0.88;
    g.lineCap = 'butt'; g.lineWidth = 9 * s; g.strokeStyle = '#000c'; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + px, by); g.stroke();
    g.lineWidth = 5 * s; g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + px, by); g.stroke();
    g.font = `800 ${Math.round(20 * s)}px system-ui`; g.textAlign = 'center'; g.lineWidth = 5 * s; g.strokeStyle = '#000c';
    g.strokeText(fmtLen(L), bx + px / 2, by - 12 * s); g.fillStyle = '#fff'; g.fillText(fmtLen(L), bx + px / 2, by - 12 * s);
  }
  bm.close && bm.close();
  return o;
}
const photoURL = async (blob, meta) => blob ? URL.createObjectURL(await toBlob(await renderPhoto(blob, meta), 0.9)) : '';
const chipRow = (name, opts, sel) => `<div class="chips wrap" data-g="${name}">${opts.map(o => `<button class="chip ${o === sel ? 'on' : ''}" data-v="${esc(o)}" ${name === 'mineral' ? `style="--mc:${MIN[o] || MIN.Otro}"` : ''}>${esc(o)}</button>`).join('')}</div>`;
function bindChips(root, rec) {
  $$('[data-g]', root).forEach(gr => gr.onclick = e => {
    const b = e.target.closest('[data-v]'); if (!b) return; const k = gr.dataset.g, v = b.dataset.v;
    rec[k] = rec[k] === v ? '' : v; $$('[data-v]', gr).forEach(x => x.classList.toggle('on', x.dataset.v === rec[k]));
  });
}
const nextN = () => S.pts.reduce((m, q) => Math.max(m, q.n || 0), 0) + 1;
async function markPoint() {
  if (!S.running) return toast('Primero activa la cámara');
  if (!S.pos) return toast('Primero ubícate: toca el mapa donde estás');
  const btn = $('#mark'); btn.disabled = true;
  if (S.mode === 'lpp' && (S.status !== 'ok' || T.needLocate)) await requestLocate(false);
  btn.disabled = false;
  const sc = S.scans.lpp, p = { ...S.pos }, ok = S.status === 'ok', firstNc = S.mode === 'nc';
  const first = await capturePhoto(); let second = null;
  const n = nextN(), last = S.pts[S.pts.length - 1];
  const rec = { id: uid(), corte: S.corte.id, n, name: 'P-' + String(n).padStart(2, '0'), note: '', obj: S.obj, mineral: last && last.mineral || '', site: '',
    xf: p.x / sc.w, yf: p.y / sc.h, df: fieldD(p) / sc.w, a: p.a, mir: p.mir, score: ok ? S.score : null, t: Date.now(), thumb: first.thumb, photos: [] };
  sheet.lock = true;
  const url1 = await photoURL(first.blob, first);
  const step2 = () => sheet(`<h3>${firstNc ? 'Foto en nícoles cruzados lista' : 'Foto en luz plana lista'}</h3>
      <img class="photo" src="${url1}" style="max-height:32vh;object-fit:contain">
      ${!ok ? '<p class="note" style="color:var(--amber)">Ojo: la ubicación no está confirmada. Revísala en el mapa.</p>' : ''}
      <p>Ahora ${firstNc ? 'saca el analizador (luz plana)' : 'pon el analizador (nícoles cruzados)'} sin mover la platina y toma la segunda foto.</p>
      <p class="note" id="det"></p>
      <div class="sheet-acts"><button class="btn ghost" id="skip">Omitir</button><button class="btn pri" id="c2">Tomar foto ${firstNc ? 'LPP' : 'NC'}</button></div>`, () => {
    $('#skip').onclick = step3;
    $('#c2').onclick = async () => { second = await capturePhoto(); step3(); };
    const want = firstNc ? 'lpp' : 'nc';
    const watch = () => { const d = $('#det'); if (!d) return; d.textContent = S.auto && S.mode === want ? '✓ Detecté ' + (want === 'nc' ? 'nícoles cruzados' : 'luz plana') : ''; setTimeout(watch, 300); }; watch();
  });
  const step3 = async () => {
    const lpp = firstNc ? second : first, nc = firstNc ? first : second;
    const uL = lpp ? await photoURL(lpp.blob, lpp) : '', uN = nc ? await photoURL(nc.blob, nc) : '';
    sheet(`<h3>Guardar punto</h3>
      <div class="pair"><div><img src="${uL}"><div class="cap">Luz plana</div></div><div><img src="${uN}"><div class="cap">Nícoles cruzados</div></div></div>
      <label class="f">Mineral</label>${chipRow('mineral', Object.keys(MIN), rec.mineral)}
      <label class="f">Posición en el grano</label>${chipRow('site', SITES, rec.site)}
      <label class="f">Nombre</label><input id="pn" value="${rec.name}">
      <label class="f">Nota</label><textarea id="pt" placeholder="Ej: borde con inclusión de Pl"></textarea>
      <div class="sheet-acts"><button class="btn ghost" id="cn">Descartar</button><button class="btn pri" id="sv">Guardar</button></div>`, s => {
      bindChips(s, rec);
      $('#cn').onclick = closeSheet;
      $('#sv').onclick = async () => {
        rec.name = $('#pn').value.trim() || rec.name; rec.note = $('#pt').value.trim();
        for (const [ph, kind] of [[lpp, 'lpp'], [nc, 'nc']]) if (ph) { const key = `p-${rec.id}-${kind}`; await putBlob(key, ph.blob); rec.photos.push({ key, kind, obj: rec.obj, t: Date.now(), um: ph.um }); }
        rec.thumb = (lpp || nc).thumb;
        await saveRec('puntos', rec); S.pts.push(rec); closeSheet();
        toast(S.mode === 'nc' && !S.auto ? `${rec.name} guardado · vuelve a luz plana para seguir ubicándote` : `${rec.name} guardado`, 3000);
      };
    });
  };
  step2();
}
function traverseSheet(a, b, done) {
  const n0 = nextN(), rec = { mineral: '', site: '' }, sc = S.scans.lpp;
  const lenTxt = S.corte.mm ? ` (${fmtLen(Math.hypot(b.x - a.x, b.y - a.y) * S.corte.mm * 1000 / sc.w)})` : '';
  sheet(`<h3>Perfil P-${String(n0).padStart(2, '0')}${lenTxt}</h3>
    <label class="f">Número de puntos</label><input id="np" type="number" min="2" max="60" value="6">
    <label class="f">Mineral</label>${chipRow('mineral', Object.keys(MIN), '')}
    <label class="f">Nota</label><input id="nt" placeholder="Ej: zonación de Cpx, núcleo → borde">
    <p class="note">Los puntos se llaman P-${String(n0).padStart(2, '0')}a, b, c… desde el inicio. El primero queda como "Núcleo" y el último como "Borde"; puedes cambiarlo en cada punto.</p>
    <div class="sheet-acts"><button class="btn ghost" id="cx">Cancelar</button><button class="btn pri" id="ok">Crear</button></div>`, s => {
    bindChips(s, rec);
    $('#cx').onclick = closeSheet;
    $('#ok').onclick = async () => {
      const k = Math.max(2, Math.min(60, parseInt($('#np').value) || 6)), tid = uid(), base = 'P-' + String(n0).padStart(2, '0');
      const abc = i => i < 26 ? String.fromCharCode(97 + i) : 'z' + (i - 25);
      for (let i = 0; i < k; i++) {
        const f = i / (k - 1), x = a.x + (b.x - a.x) * f, y = a.y + (b.y - a.y) * f;
        const p = { id: uid(), corte: S.corte.id, n: n0, name: base + abc(i), note: $('#nt').value.trim(), obj: S.obj, mineral: rec.mineral, site: i === 0 ? 'Núcleo' : i === k - 1 ? 'Borde' : 'Intermedio',
          xf: x / sc.w, yf: y / sc.h, df: Math.min(0.004, Math.hypot(b.x - a.x, b.y - a.y) / sc.w / k * 0.6), a: S.pos ? S.pos.a : 0, mir: false, score: null, t: Date.now(), traverse: tid, photos: [] };
        await saveRec('puntos', p); S.pts.push(p);
      }
      closeSheet(); toast(`Perfil ${base} creado con ${k} puntos`); done();
    };
  });
}

/* ---------- coordenadas de la microsonda ---------- */
const refPts = () => S.pts.filter(p => p.ref && p.ref.x != null && p.ref.y != null);
function solve3(M, v) {   // Gauss 3×3
  const a = M.map((r, i) => [...r, v[i]]);
  for (let i = 0; i < 3; i++) {
    let m = i; for (let j = i + 1; j < 3; j++) if (Math.abs(a[j][i]) > Math.abs(a[m][i])) m = j;
    [a[i], a[m]] = [a[m], a[i]]; if (Math.abs(a[i][i]) < 1e-12) return null;
    for (let j = 0; j < 3; j++) if (j !== i) { const f = a[j][i] / a[i][i]; for (let k = i; k < 4; k++) a[j][k] -= f * a[i][k]; }
  }
  return a.map((r, i) => r[3] / r[i]);
}
function stageFit() {
  const R = refPts(); if (R.length < 3) return R.length ? null : undefined;
  const c = S.corte, X = R.map(p => [p.xf * c.lppW, p.yf * c.lppH, 1]);
  const AtA = [0, 1, 2].map(i => [0, 1, 2].map(j => X.reduce((s, r) => s + r[i] * r[j], 0)));
  const fit = key => solve3(AtA, [0, 1, 2].map(i => X.reduce((s, r, k) => s + r[i] * R[k].ref[key], 0)));
  const ax = fit('x'), ay = fit('y'); if (!ax || !ay) return null;
  const f = (px, py) => [ax[0] * px + ax[1] * py + ax[2], ay[0] * px + ay[1] * py + ay[2]];
  const rms = Math.sqrt(R.reduce((s, p, k) => { const [u, v] = f(X[k][0], X[k][1]); return s + (u - p.ref.x) ** 2 + (v - p.ref.y) ** 2; }, 0) / R.length);
  return { f, n: R.length, rms };
}
const stageOf = (p, A) => A ? A.f(p.xf * S.corte.lppW, p.yf * S.corte.lppH) : null;

/* ================= LISTA Y DETALLE ================= */
function listView(L) {
  const A = stageFit();
  L.innerHTML = `<div class="list"><h1 class="disp">Puntos</h1>${S.pts.length ? S.pts.map(p => `<button class="pt" data-id="${p.id}">${p.thumb ? `<img src="${p.thumb}" alt="">` : `<span class="noimg" style="--mc:${minColor(p)}">${esc(p.mineral || '·')}</span>`}
      <div><b>${esc(p.name)}</b> <span class="note">${[p.mineral, p.site, p.obj + 'x', photosOf(p).length ? photosOf(p).length + ' foto' + (photosOf(p).length > 1 ? 's' : '') : '', p.res ? 'con análisis' : '', p.ref ? 'referencia' : ''].filter(Boolean).join(' · ')}</span><span class="note">${esc(p.note || '')}</span></div></button>`).join('')
    : '<div class="empty">Todavía no marcas puntos. En la vista del ocular toca "Marcar", o crea un perfil en el mapa.</div>'}
    <div style="display:grid;gap:8px;margin-top:8px">
    ${S.pts.length ? '<button class="btn pri wide" id="ex">Exportar puntos (.zip)</button>' : ''}
    <div class="btn wide file">Importar resultados de microsonda (.csv)<input type="file" accept=".csv,text/csv,text/plain" id="ires"></div></div>
    <p class="note" style="margin-top:10px">${A ? `Coordenadas de microsonda activas (${A.n} referencias).` : 'Para tener coordenadas de microsonda, marca 3 puntos como referencia en su detalle.'} Los resultados se unen por el nombre del punto (P-01, P-03a…).</p></div>`;
  $$('.pt', L).forEach(b => b.onclick = () => pointDetail(S.pts.find(p => p.id === b.dataset.id)));
  const ex = $('#ex'); if (ex) ex.onclick = exportZip;
  $('#ires').onchange = e => e.target.files[0] && importResults(e.target.files[0]);
}
async function pointDetail(p) {
  const ph = photosOf(p), urls = [];
  for (const f of ph) { const b = await get('blobs', f.key); urls.push(await photoURL(b, f)); }
  const sc = S.scans.lpp, d = p.df * sc.w, half = Math.max(d * 1.6, sc.w * 0.02);
  const cut = document.createElement('canvas'); cut.width = cut.height = 260;
  const g = cut.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 260, 260);
  g.drawImage(sc.canvas, p.xf * sc.w - half, p.yf * sc.h - half, 2 * half, 2 * half, 0, 0, 260, 260);
  ring(g, 130, 130, Math.max(6, 130 * d / 2 / half), minColor(p), 3);
  const c = S.corte, A = stageFit(), st = stageOf(p, A), rec = { mineral: p.mineral || '', site: p.site || '' }, u = esc(c.stageUnit || 'mm');
  const res = p.res ? Object.entries(p.res) : [];
  sheet(`<h3>${esc(p.name)}</h3><p class="note">Objetivo ${p.obj}x · ${new Date(p.t).toLocaleString('es-CL')}${p.score ? ` · coincidencia ${p.score.toFixed(2)}` : p.traverse ? ' · punto de perfil' : ' · ubicación sin confirmar'}</p>
    ${ph.length ? `<div class="gal">${ph.map((f, i) => `<div><img src="${urls[i]}" data-i="${i}"><div class="cap">${KIND[f.kind] || 'Foto'} · ${f.obj || p.obj}x <button class="xdel" data-del="${i}">quitar</button></div></div>`).join('')}</div>` : ''}
    ${S.running ? `<div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap"><span class="note">Agregar foto actual:</span>${Object.entries(KIND).map(([k, v]) => `<button class="chip" data-add="${k}">${v}</button>`).join('')}</div>` : '<p class="note">Para agregar más fotos activa la cámara en "Vista".</p>'}
    <div style="margin-top:10px;overflow:hidden"><img src="${cut.toDataURL('image/jpeg', .85)}" style="width:120px;border-radius:10px;float:left;margin-right:10px">
      <p class="note">Escaneo: x ${Math.round(p.xf * c.lppW)} px, y ${Math.round(p.yf * c.lppH)} px${c.mm ? `<br>${(p.xf * c.mm).toFixed(2)} × ${(p.yf * c.lppH / c.lppW * c.mm).toFixed(2)} mm` : ''}${st ? `<br><b style="color:var(--ink)">Microsonda: X ${st[0].toFixed(3)}, Y ${st[1].toFixed(3)} ${u}</b>` : ''}</p></div>
    <label class="f">Mineral</label>${chipRow('mineral', Object.keys(MIN), rec.mineral)}
    <label class="f">Posición en el grano</label>${chipRow('site', SITES, rec.site)}
    <label class="f">Nombre</label><input id="pn" value="${esc(p.name)}">
    <label class="f">Nota</label><textarea id="pt">${esc(p.note)}</textarea>
    <details class="box2" ${p.ref ? 'open' : ''}><summary><b>Referencia microsonda</b></summary>
      <p class="note">Si buscaste este punto en la microsonda, anota la posición de la platina. Con 3 referencias o más, la app calcula las coordenadas de todos los puntos.</p>
      <div class="pair"><input id="rx" inputmode="decimal" placeholder="X (${u})" value="${p.ref ? p.ref.x : ''}"><input id="ry" inputmode="decimal" placeholder="Y (${u})" value="${p.ref ? p.ref.y : ''}"></div></details>
    ${res.length ? `<details class="box2" open><summary><b>Análisis de microsonda</b></summary><table class="res">${res.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}</table></details>` : ''}
    <div class="sheet-acts"><button class="btn danger" id="dl">Eliminar</button><button class="btn pri" id="sv">Guardar</button></div>`, s => {
    bindChips(s, rec);
    $$('.gal img', s).forEach(im => im.onclick = () => { const w = window.open(); if (w) w.document.write(`<body style="margin:0;background:#000"><img src="${im.src}" style="width:100%">`); });
    $$('[data-del]', s).forEach(b => b.onclick = async () => {
      if (b.dataset.c !== '1') { b.dataset.c = '1'; b.textContent = '¿seguro?'; return; }
      const f = ph[+b.dataset.del]; p.photos = ph.filter(x => x !== f); await delBlob(f.key);
      if (!p.photos.length) p.thumb = ''; await saveRec('puntos', p); pointDetail(p);
    });
    $$('[data-add]', s).forEach(b => b.onclick = async () => {
      const shot = await capturePhoto(), kind = b.dataset.add, key = `p-${p.id}-${kind}-${uid()}`;
      await putBlob(key, shot.blob); p.photos = [...ph, { key, kind, obj: S.obj, t: Date.now(), um: shot.um }];
      if (!p.thumb) p.thumb = shot.thumb; await saveRec('puntos', p); toast('Foto agregada'); pointDetail(p);
    });
    $('#sv').onclick = async () => {
      p.name = $('#pn').value.trim() || p.name; p.note = $('#pt').value.trim(); p.mineral = rec.mineral; p.site = rec.site;
      const rx = num($('#rx').value), ry = num($('#ry').value); p.ref = rx != null && ry != null ? { x: rx, y: ry } : null;
      if (!p.photos) p.photos = ph;
      await saveRec('puntos', p); closeSheet(); if (S.tab === 'list') setTab('list');
      const A2 = stageFit(); if (p.ref) toast(A2 ? `Microsonda lista (${A2.n} referencias)` : refPts().length >= 3 ? 'Las referencias están casi en línea: agrega una fuera de esa línea' : `Referencia guardada · faltan ${3 - refPts().length}`, 3500);
    };
    $('#dl').onclick = async () => {
      if ($('#dl').dataset.c !== '1') { $('#dl').dataset.c = '1'; $('#dl').textContent = '¿Seguro? Toca otra vez'; return; }
      await delRec('puntos', p.id, ph.map(f => f.key), p.corte);
      S.pts = S.pts.filter(q => q.id !== p.id); closeSheet(); setTab(S.tab);
    };
  });
}

/* ---------- importar resultados de microsonda ---------- */
function parseCSV(text) {
  text = text.replace(/^\ufeff/, '');
  const first = text.split(/\r?\n/).slice(0, 5).join('\n');
  const delim = [['\t', (first.match(/\t/g) || []).length], [';', (first.match(/;/g) || []).length], [',', (first.match(/,/g) || []).length]].sort((a, b) => b[1] - a[1])[0][0];
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
    else if (ch === '"') q = true; else if (ch === delim) { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.map(r => r.map(c => c.trim())).filter(r => r.some(c => c));
}
async function importResults(file) {
  const rows = parseCSV(await file.text()); if (rows.length < 2) return toast('El archivo no tiene datos');
  const isNum = v => num(v) != null;
  let h = rows.findIndex(r => r.filter(c => c && !isNum(c)).length >= 2); if (h < 0) h = 0;
  const head = rows[h], body = rows.slice(h + 1);
  const names = new Map(S.pts.map(p => [p.name.toLowerCase().replace(/\s+/g, ''), p]));
  const norm = v => String(v).toLowerCase().replace(/\s+/g, '');
  const matchOf = v => { const s = norm(v); if (names.has(s)) return names.get(s); for (const [k, p] of names) if (s.includes(k) && /[^a-z0-9]|$/.test(s.slice(s.indexOf(k) + k.length, s.indexOf(k) + k.length + 1) || '')) return p; return null; };
  let best = -1, bestN = 0;
  head.forEach((_, j) => { const n = body.filter(r => r[j] && matchOf(r[j])).length; if (n > bestN) { bestN = n; best = j; } });
  if (best < 0) return toast('No encontré una columna con los nombres de tus puntos (P-01, P-02…)', 5000);
  const numCols = head.map((_, j) => j).filter(j => j !== best && body.filter(r => isNum(r[j])).length >= body.length * 0.6);
  let n = 0;
  for (const r of body) {
    const p = matchOf(r[best]); if (!p) continue;
    p.res = {}; for (const j of numCols) if (isNum(r[j])) p.res[head[j] || `col${j + 1}`] = num(r[j]);
    await saveRec('puntos', p); n++;
  }
  S.corte.resCols = numCols.map(j => head[j] || `col${j + 1}`); await saveRec('cortes', S.corte);
  toast(`${n} de ${body.length} análisis unidos a puntos · ${numCols.length} columnas`, 4500);
  setTab(S.tab);
}

/* ================= ZIP ================= */
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(b) { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function makeZip(files) {
  const enc = new TextEncoder(), parts = [], cen = []; let off = 0;
  for (const f of files) {
    const nm = enc.encode(f.name), crc = crc32(f.data), sz = f.data.length;
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true);
    h.setUint32(14, crc, true); h.setUint32(18, sz, true); h.setUint32(22, sz, true); h.setUint16(26, nm.length, true);
    parts.push(new Uint8Array(h.buffer), nm, f.data);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true);
    c.setUint32(16, crc, true); c.setUint32(20, sz, true); c.setUint32(24, sz, true); c.setUint16(28, nm.length, true); c.setUint32(42, off, true);
    cen.push(new Uint8Array(c.buffer), nm);
    off += 30 + nm.length + sz;
  }
  const cl = cen.reduce((s, x) => s + x.length, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cl, true); e.setUint32(16, off, true);
  return new Blob([...parts, ...cen, new Uint8Array(e.buffer)], { type: 'application/zip' });
}
async function readZip(blob) {
  const buf = new Uint8Array(await blob.arrayBuffer()), dv = new DataView(buf.buffer), dec = new TextDecoder();
  let e = buf.length - 22; while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('no es un zip');
  const n = dv.getUint16(e + 10, true); let p = dv.getUint32(e + 16, true); const out = {};
  for (let i = 0; i < n; i++) {
    const meth = dv.getUint16(p + 10, true), csz = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lo = dv.getUint32(p + 42, true);
    const name = dec.decode(buf.subarray(p + 46, p + 46 + nl)); p += 46 + nl + xl + cl;
    const ds = lo + 30 + dv.getUint16(lo + 26, true) + dv.getUint16(lo + 28, true); let data = buf.subarray(ds, ds + csz);
    if (meth === 8) data = new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
    out[name] = data;
  }
  return out;
}
async function shareOrDownload(blob, fname) {
  const file = new File([blob], fname, { type: 'application/zip' }); $('#toast').hidden = true;
  if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: fname }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = fname; document.body.appendChild(a); a.click(); a.remove();
}
const bytes = async b => new Uint8Array(await b.arrayBuffer());

/* ================= EXPORTAR ================= */
async function exportZip() {
  if (!S.pts.length) return toast('No hay puntos para exportar');
  toast('Preparando el archivo…', 10000);
  const c = S.corte, sc = S.scans.lpp, A = stageFit(), u = c.stageUnit || 'mm', cols = c.resCols || [];
  const files = [], rows = [['punto', 'mineral', 'posicion', 'nota', 'objetivo', 'x_px', 'y_px', 'diametro_campo_px', 'x_mm', 'y_mm', `microsonda_x_${u}`, `microsonda_y_${u}`, 'referencia', 'perfil', 'rotacion_grados', 'coincidencia', 'fecha', 'fotos', ...cols]];
  const tnames = {}; for (const p of S.pts) if (p.traverse) tnames[p.traverse] = tnames[p.traverse] || p.name.replace(/[a-z]+\d*$/, '');
  for (const p of S.pts) {
    const nm = safe(p.name), fl = [];
    for (const f of photosOf(p)) { const b = await get('blobs', f.key); if (!b) continue; let fn = `fotos/${nm}_${f.kind.toUpperCase()}.jpg`, i = 2; while (files.some(x => x.name === fn)) fn = `fotos/${nm}_${f.kind.toUpperCase()}_${i++}.jpg`; files.push({ name: fn, data: await bytes(await toBlob(await renderPhoto(b, f), 0.93)) }); fl.push(fn); }
    const st = stageOf(p, A);
    rows.push([p.name, p.mineral || '', p.site || '', p.note || '', p.obj + 'x', Math.round(p.xf * c.lppW), Math.round(p.yf * c.lppH), Math.round(p.df * c.lppW),
      c.mm ? (p.xf * c.mm).toFixed(3) : '', c.mm ? (p.yf * c.lppH / c.lppW * c.mm).toFixed(3) : '', st ? st[0].toFixed(4) : '', st ? st[1].toFixed(4) : '',
      p.ref ? `${p.ref.x} ; ${p.ref.y}` : '', p.traverse ? tnames[p.traverse] : '', (p.a || 0).toFixed(1), p.score ? p.score.toFixed(2) : '', new Date(p.t).toISOString(), fl.join(' | '),
      ...cols.map(k => p.res && p.res[k] != null ? p.res[k] : '')]);
  }
  const csv = '\ufeff' + rows.map(r => r.map(v => /[",;\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : v).join(',')).join('\n');
  files.unshift({ name: 'puntos.csv', data: new TextEncoder().encode(csv) });
  const leeme = [`ThinMap · ${c.name}`, `Exportado: ${new Date().toLocaleString('es-CL')}`, '',
    'puntos.csv          Tabla con un punto por fila (se abre en Excel o PyGeoChem).',
    'mapa_puntos.jpg     Escaneo del corte en luz plana con todos los puntos y sus nombres.',
    `fotos/              Fotos de cada punto (${S.fmt === 'square' ? 'cuadradas: el cuadrado inscrito en el campo del ocular' : 'circulares: el campo completo del ocular'}), con barra de escala si el corte tiene su ancho en mm.`,
    '                    Nombre: <punto>_LPP.jpg (luz plana), _NC.jpg (nícoles cruzados), _EXT.jpg (extinción), _OTRA.jpg.', '',
    'Columnas de puntos.csv',
    '  punto, mineral, posicion, nota, objetivo',
    `  x_px, y_px            Posición en el escaneo original (${c.lppW} × ${c.lppH} px), desde la esquina superior izquierda.`,
    '  diametro_campo_px     Diámetro del campo del ocular, en px del escaneo.',
    '  x_mm, y_mm            Lo mismo en milímetros (si el corte tiene su ancho en mm).',
    `  microsonda_x/y        Coordenadas en la platina de la microsonda (${u}), calculadas con las referencias.`,
    '  referencia            X ; Y que anotaste en los puntos usados como referencia.',
    '  perfil                Perfil al que pertenece el punto (P-02a, P-02b… forman el perfil P-02).',
    '  rotacion_grados       Giro entre la cámara y el escaneo.',
    '  coincidencia          Calidad de la ubicación (0 a 1; la app solo acepta desde 0,62; vacío = sin confirmar).',
    '  fecha, fotos          Cuándo se marcó y qué fotos tiene.',
    ...(cols.length ? [`  ${cols.join(', ')}    Resultados importados de la microsonda.`] : []), ''].join('\r\n');
  files.splice(1, 0, { name: 'LEEME.txt', data: new TextEncoder().encode(leeme) });
  const m = scaled(sc.canvas, 3072), g = m.getContext('2d');
  const ec = S.pts.map(p => ({ x: p.xf * m.width, y: p.yf * m.height, r: Math.max(m.width / (p.traverse ? 300 : 120), p.df * m.width / 2), label: p.name + (p.mineral ? ' ' + p.mineral : ''), col: minColor(p) }));
  for (const q of ec) ring(g, q.x, q.y, q.r, q.col, Math.max(3, m.width / 450));
  labels(g, ec, Math.round(m.width / 75));
  files.splice(1, 0, { name: 'mapa_puntos.jpg', data: await bytes(await toBlob(m, 0.9)) });
  await shareOrDownload(makeZip(files), `${safe(c.name)}_puntos.zip`);
}
async function exportBackup() {
  toast('Preparando el respaldo…', 20000);
  const c = S.corte, files = [{ name: 'thinmap.json', data: new TextEncoder().encode(JSON.stringify({ v: 1, corte: c, puntos: S.pts })) }];
  const keys = [`work-lpp-${c.id}`, `work-nc-${c.id}`, ...(await blobKeys(`tile-lpp-${c.id}-`)), ...(await blobKeys(`tile-nc-${c.id}-`)), ...S.pts.flatMap(p => photosOf(p).map(f => f.key))];
  for (const k of keys) { const b = await get('blobs', k); if (b) files.push({ name: 'blobs/' + k + '.jpg', data: await bytes(b) }); }
  await shareOrDownload(makeZip(files), `${safe(c.name)}.thinmap.zip`);
}
async function importBackup(file) {
  toast('Abriendo respaldo…', 20000);
  try {
    const z = await readZip(file), meta = JSON.parse(new TextDecoder().decode(z['thinmap.json']));
    const old = meta.corte.id, id = uid(), pmap = {};
    for (const p of meta.puntos) pmap[p.id] = uid();
    const rk = k => { let o = k.split(old).join(id); const m = o.match(/^p-([^-]+)-/); if (m && pmap[m[1]]) o = 'p-' + pmap[m[1]] + o.slice(m[0].length - 1); return o; };
    const c = { ...meta.corte, id, created: Date.now() };
    if ((await all('cortes')).some(x => x.name === c.name)) c.name += ' (copia)';
    for (const [name, data] of Object.entries(z)) if (name.startsWith('blobs/')) {
      const k = name.slice(6).replace(/\.jpg$/, ''); await putBlob(rk(k), new Blob([data], { type: 'image/jpeg' }));
    }
    for (const p of meta.puntos) { const np = { ...p, corte: id, id: pmap[p.id] }; np.photos = photosOf(p).map(f => ({ ...f, key: rk(f.key) })); await saveRec('puntos', np); }
    await saveRec('cortes', c); $('#toast').hidden = true; toast(`"${c.name}" importado con ${meta.puntos.length} puntos`); home();
  } catch (e) { toast('No pude abrir el respaldo: ' + e.message, 5000); }
}

/* ---------- inicio ---------- */
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
document.addEventListener('visibilitychange', async () => { if (document.visibilityState === 'visible' && S.running && !wake) { try { wake = await navigator.wakeLock?.request('screen'); } catch (e) { } } });
async function boot() {
  try { S.user = Cloud ? await Cloud.user() : null; } catch (e) { S.user = null; }
  const mode = LS.get('tm-mode', null);
  if (S.user) { home(); syncNow(); }
  else if (mode === 'local' || (await all('cortes')).length) home();
  else welcome();
}
boot();
