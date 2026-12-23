/* ThinMap · ubica la vista del ocular sobre el corte transparente escaneado */
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const OBJS = [4, 10, 20, 40];
const WORK = 3072, N = 256, ACCEPT = 0.5, ACCEPT_CAL = 0.6;
const ICON = `<svg viewBox="0 0 64 64"><defs><linearGradient id="mlg" x1="0" x2="1"><stop offset="0" stop-color="#e8e8e8"/><stop offset=".3" stop-color="#e9a24a"/><stop offset=".5" stop-color="#7d2a8c"/><stop offset=".7" stop-color="#3fa6d6"/><stop offset="1" stop-color="#62c26a"/></linearGradient></defs><circle cx="32" cy="32" r="29" fill="#0b0e13" stroke="url(#mlg)" stroke-width="4"/><circle cx="32" cy="32" r="12" fill="none" stroke="#f2b33d" stroke-width="3"/><path d="M32 6v14M32 44v14M6 32h14M44 32h14" stroke="#f2b33d" stroke-width="2.4" stroke-linecap="round"/></svg>`;
const I = {
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M15 5l-7 7 7 7"/></svg>',
  more: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  minus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 12h14"/></svg>',
  target: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="7"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg>',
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
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/* ---------- worker ---------- */
const worker = new Worker('match.js?v=1');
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
async function decodeImage(blob, maxSide) {
  let bmp;
  try { bmp = await createImageBitmap(blob); } catch (e) {
    bmp = await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = URL.createObjectURL(blob); });
  }
  const ow = bmp.width, oh = bmp.height, k = Math.min(1, maxSide / Math.max(ow, oh));
  const c = document.createElement('canvas'); c.width = Math.round(ow * k); c.height = Math.round(oh * k);
  const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close && bmp.close();
  return { canvas: c, ow, oh };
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

/* ---------- estado ---------- */
const S = {
  view: 'home', corte: null, pts: [], scans: {}, tab: 'scope', obj: 10, mode: 'lpp',
  pos: null,        // {x,y,a,s,mir} en px del escaneo de trabajo
  status: 'idle', score: null,
};

/* ================= INICIO ================= */
async function home() {
  stopScope(); S.view = 'home'; S.corte = null;
  const cs = (await all('cortes')).sort((a, b) => b.created - a.created);
  const counts = {}; for (const p of await all('puntos')) counts[p.corte] = (counts[p.corte] || 0) + 1;
  $('#app').innerHTML = `<div class="home">
    <div class="brand">${ICON}<h1>ThinMap</h1></div>
    <div class="ml"></div>
    <p class="lead">Mira el corte por el celular, sigue en el mapa dónde estás y marca puntos con su foto en luz plana y nícoles cruzados.</p>
    <div class="cards">${cs.length ? cs.map(c => `<button class="corte" data-id="${c.id}">
        <img src="${c.thumb}" alt=""><div><b>${esc(c.name)}</b><span>${counts[c.id] || 0} punto${(counts[c.id] || 0) === 1 ? '' : 's'} · ${c.nc ? 'LPP y NC' : 'solo LPP'}</span></div></button>`).join('')
      : `<div class="empty">Aún no tienes cortes.<br>Crea uno con el escaneo completo en luz plana (y si tienes, el de nícoles cruzados).</div>`}</div>
    <p class="note" style="margin-top:22px">Necesitas el celular fijo al ocular con un adaptador. Todo queda guardado solo en este dispositivo.</p>
  </div>
  <button class="btn pri fab" id="new">${I.plus} Nuevo corte</button>`;
  $('#new').onclick = newCorte;
  document.querySelectorAll('.corte').forEach(b => b.onclick = () => openCorte(b.dataset.id));
}

function newCorte() {
  const f = {};
  sheet(`<h3>Nuevo corte</h3>
    <label class="f">Nombre</label><input id="nm" placeholder="Ej: TDMN-12A">
    <label class="f">Escaneo en luz plana (LPP) · obligatorio</label>
    <div class="btn wide file">Elegir imagen<input type="file" accept="image/*" id="flpp"></div><div class="fileok" id="olpp"></div>
    <label class="f">Escaneo en nícoles cruzados (NC) · opcional</label>
    <div class="btn wide file">Elegir imagen<input type="file" accept="image/*" id="fnc"></div><div class="fileok" id="onc"></div>
    <label class="f">Ancho real del corte en mm · opcional</label><input id="mm" inputmode="decimal" placeholder="Ej: 27">
    <p class="note">Con el ancho, la tabla exportada también da la posición de cada punto en milímetros.</p>
    <div class="sheet-acts"><button class="btn ghost" id="cx">Cancelar</button><button class="btn pri" id="ok" disabled>Crear</button></div>`, s => {
    const chk = () => $('#ok').disabled = !(f.lpp && $('#nm').value.trim());
    $('#flpp').onchange = e => { f.lpp = e.target.files[0]; $('#olpp').textContent = f.lpp ? '✓ ' + f.lpp.name : ''; if (!$('#nm').value && f.lpp) $('#nm').value = f.lpp.name.replace(/\.[^.]+$/, '').replace(/[_-](LPP|lpp|PPL|ppl).*$/, ''); chk(); };
    $('#fnc').onchange = e => { f.nc = e.target.files[0]; $('#onc').textContent = f.nc ? '✓ ' + f.nc.name : ''; };
    $('#nm').oninput = chk; $('#cx').onclick = closeSheet;
    $('#ok').onclick = async () => {
      sheet.lock = true; $('#ok').innerHTML = '<span class="spin"></span> Procesando';
      try {
        const id = uid(), rec = { id, name: $('#nm').value.trim(), created: Date.now(), calib: {}, mm: parseFloat(($('#mm').value || '').replace(',', '.')) || null };
        const L = await decodeImage(f.lpp, WORK);
        rec.lppW = L.ow; rec.lppH = L.oh; rec.thumb = scaled(L.canvas, 160).toDataURL('image/jpeg', 0.7);
        await put('blobs', await toBlob(L.canvas, 0.92), 'work-lpp-' + id);
        if (f.nc) { const C = await decodeImage(f.nc, WORK); rec.nc = true; await put('blobs', await toBlob(C.canvas, 0.92), 'work-nc-' + id); }
        await put('cortes', rec); closeSheet(); openCorte(id);
      } catch (e) { sheet.lock = false; $('#ok').textContent = 'Crear'; toast('No pude leer la imagen: ' + e.message); }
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
  S.view = 'corte'; S.corte = c; S.tab = 'scope'; S.mode = 'lpp'; S.pos = null; S.status = 'idle';
  S.obj = c.lastObj || 10;
  $('#app').innerHTML = `<div class="scope" id="scope"><video id="vid" playsinline muted autoplay></video>
      <div class="startcam" id="startcam"><div class="box"><span class="spin"></span><p class="note">Cargando el escaneo…</p></div></div>
      <div class="mini hide" id="mini"><canvas id="minic"></canvas></div>
      <div class="ctrl hide" id="ctrl">
        <div class="row" style="justify-content:space-between;margin-bottom:10px"><span class="status" id="st"><i class="dot"></i><span>—</span></span>
          <button class="chip" id="loc">${'Ubicar'}</button></div>
        <div class="row" style="justify-content:space-between">
          <div><div class="chips" id="objs">${OBJS.map(o => `<button class="chip" data-o="${o}">${o}x</button>`).join('')}</div>
               <div class="chips" style="margin-top:6px"><button class="chip" data-m="lpp">Luz plana</button><button class="chip nc" data-m="nc">Nícoles ×</button></div></div>
          <button class="mark" id="mark">Marcar</button>
        </div></div></div>
    <div id="layer"></div>
    <div class="top"><button class="ico" id="bk">${I.back}</button><h2>${esc(c.name)}</h2>
      <div class="tabs"><button class="tab" data-t="scope">Vista</button><button class="tab" data-t="map">Mapa</button><button class="tab" data-t="list">Puntos</button></div>
      <button class="ico" id="mo">${I.more}</button></div>`;
  $('#bk').onclick = home; $('#mo').onclick = corteMenu;
  document.querySelectorAll('.tab').forEach(b => b.onclick = () => setTab(b.dataset.t));
  document.querySelectorAll('[data-o]').forEach(b => b.onclick = () => setObj(+b.dataset.o));
  document.querySelectorAll('[data-m]').forEach(b => b.onclick = () => setMode(b.dataset.m));
  $('#mark').onclick = markPoint; $('#loc').onclick = () => requestLocate(true);
  $('#mini').onclick = () => setTab('map');
  S.pts = (await ptsOf(id)).sort((a, b) => a.n - b.n);
  S.scans = {};
  S.scans.lpp = await loadScan('lpp', id);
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
  document.querySelectorAll('[data-o]').forEach(b => b.classList.toggle('on', +b.dataset.o === S.obj));
  document.querySelectorAll('[data-m]').forEach(b => b.classList.toggle('on', b.dataset.m === S.mode));
  document.querySelectorAll('.tab').forEach(b => b.classList.toggle('on', b.dataset.t === S.tab));
}
function setTab(t) {
  S.tab = t; paintChips();
  const L = $('#layer'); L.innerHTML = '';
  $('#scope').style.visibility = t === 'scope' ? 'visible' : 'hidden';
  if (t === 'map') mapView(L, {});
  if (t === 'list') listView(L);
}
function corteMenu() {
  const c = S.corte;
  sheet(`<h3>${esc(c.name)}</h3>
    <label class="f">Nombre</label><input id="nm" value="${esc(c.name)}">
    <label class="f">Ancho real del corte (mm)</label><input id="mm" inputmode="decimal" value="${c.mm || ''}" placeholder="Opcional">
    <div class="sheet-acts"><button class="btn pri" id="sv">Guardar</button></div>
    <div style="margin-top:14px;display:grid;gap:8px">
      <button class="btn wide" id="cal">Calibrar de nuevo el objetivo ${S.obj}x</button>
      <button class="btn wide" id="exp">Exportar puntos (.zip)</button>
      <div class="btn wide file">${c.nc ? 'Reemplazar' : 'Agregar'} escaneo en nícoles cruzados<input type="file" accept="image/*" id="fnc"></div>
      <button class="btn wide danger" id="dl">Eliminar corte</button></div>`, () => {
    $('#sv').onclick = async () => { c.name = $('#nm').value.trim() || c.name; c.mm = parseFloat(($('#mm').value || '').replace(',', '.')) || null; await put('cortes', c); $('.top h2').textContent = c.name; closeSheet(); toast('Guardado'); };
    $('#cal').onclick = () => { closeSheet(); if (!S.running) return toast('Primero activa la cámara'); calibrate(); };
    $('#exp').onclick = () => { closeSheet(); exportZip(); };
    $('#fnc').onchange = async e => {
      const f = e.target.files[0]; if (!f) return; sheet.lock = true;
      const C = await decodeImage(f, WORK); await put('blobs', await toBlob(C.canvas, 0.92), 'work-nc-' + c.id);
      c.nc = true; await put('cortes', c); S.scans.nc = await loadScan('nc', c.id); closeSheet(); toast('Escaneo NC listo');
    };
    $('#dl').onclick = () => sheet(`<h3>¿Eliminar "${esc(c.name)}"?</h3><p class="note">Se borran el escaneo, los ${S.pts.length} puntos y sus fotos de este dispositivo. No se puede deshacer.</p>
      <div class="sheet-acts"><button class="btn ghost" id="no">Cancelar</button><button class="btn danger" id="si">Eliminar</button></div>`, () => {
      $('#no').onclick = closeSheet;
      $('#si').onclick = async () => {
        for (const p of S.pts) { await del('puntos', p.id); await del('blobs', `p-${p.id}-lpp`); await del('blobs', `p-${p.id}-nc`); }
        await del('blobs', 'work-lpp-' + c.id); await del('blobs', 'work-nc-' + c.id); await del('cortes', c.id); closeSheet(); home();
      };
    });
  });
}

/* ================= CÁMARA Y SEGUIMIENTO ================= */
const T = { key: null, last: null, still: 0, travel: 0, lost: 0, needLocate: false, busy: false, circle: null, frameN: 0, lastT: 0, lastLocate: 0, wide: null };
let raf = 0, stream = null, wake = null;
const cc = document.createElement('canvas'); cc.width = cc.height = N; const ccg = cc.getContext('2d', { willReadFrequently: true });
const dc = document.createElement('canvas'); dc.width = 160; const dcg = dc.getContext('2d', { willReadFrequently: true });

async function startScope(src) {
  const v = $('#vid');
  try {
    if (src.camera) {
      stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } });
      v.srcObject = stream;
    } else { v.src = URL.createObjectURL(src.file); v.loop = true; }
    await v.play();
  } catch (e) { toast('No pude abrir la cámara: ' + e.message, 5000); return; }
  try { wake = await navigator.wakeLock?.request('screen'); } catch (e) { }
  $('#startcam').remove(); $('#ctrl').classList.remove('hide'); $('#mini').classList.remove('hide');
  S.running = true; Object.assign(T, { key: null, last: null, still: 0, travel: 0, lost: 0, busy: false, circle: null, frameN: 0 });
  const k = calibFor(S.obj);
  if (!k) setTimeout(calibrate, 400); else { setStatus('mov', 'Toca "Ubicar" o el mapa'); }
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
function grabCrop(v, c) {
  const h = c.r * 0.9;
  ccg.drawImage(v, c.cx - h, c.cy - h, 2 * h, 2 * h, 0, 0, N, N);
  return grayOf(cc);
}
const camToScan = (dx, dy, p) => {     // desplazamiento en cámara -> en escaneo
  const mx = p.mir ? -dx : dx, ca = Math.cos(p.a * Math.PI / 180), sa = Math.sin(p.a * Math.PI / 180);
  return [p.s * (ca * mx - sa * dy), p.s * (sa * mx + ca * dy)];
};
function loop() {
  raf = requestAnimationFrame(loop);
  const v = $('#vid'); if (!v || v.readyState < 2) return;
  const now = performance.now(); if (now - T.lastT < 55) return; T.lastT = now;
  if (!T.circle || T.frameN % 25 === 0) { const c = detectCircle(v); if (c) T.circle = T.circle ? { cx: T.circle.cx * .6 + c.cx * .4, cy: T.circle.cy * .6 + c.cy * .4, r: T.circle.r * .6 + c.r * .4 } : c; }
  T.frameN++;
  if (!T.circle) return;
  const g = grabCrop(v, T.circle), spec = OcularPC.spectrum(g);
  T.gray = g; T.spec = spec;
  if (!S.pos) { drawMini(); return; }
  if (!T.key) { T.key = { spec, x: S.pos.x, y: S.pos.y }; T.last = { dx: 0, dy: 0 }; }
  const r = OcularPC.shift(T.key.spec, spec);
  if (r.peak < 0.04) {                       // sin correlación: fuera de foco o movimiento brusco
    T.lost++; if (T.lost > 4) { T.needLocate = true; T.travel += 200; setStatus('bad', 'Perdí la posición: quédate quieto'); }
  } else {
    T.lost = 0;
    const [ox, oy] = camToScan(-r.dx, -r.dy, S.pos);
    const nx = T.key.x + ox, ny = T.key.y + oy;
    const step = Math.hypot(r.dx - T.last.dx, r.dy - T.last.dy);
    T.last = r;
    T.travel += Math.hypot(nx - S.pos.x, ny - S.pos.y);
    S.pos.x = nx; S.pos.y = ny;
    if (step < 0.35) T.still++; else { T.still = 0; if (step > 1) { T.needLocate = true; if (S.status !== 'mov') setStatus('mov', 'Siguiendo…'); } }
    if (Math.hypot(r.dx, r.dy) > 40) T.key = { spec, x: S.pos.x, y: S.pos.y }, T.last = { dx: 0, dy: 0 };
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
  const W0 = S.scans.lpp.w; S.corte.calib = S.corte.calib || {};
  S.corte.calib[S.obj] = { s: r.s / W0, a: r.a, mir: r.mir }; S.corte.lastObj = S.obj;
  clearTimeout(saveCalib.t); saveCalib.t = setTimeout(() => put('cortes', S.corte), 800);
}
const fieldD = p => p.s * N / 0.9;     // diámetro del campo del ocular en px del escaneo
async function requestLocate(manual, opts = {}) {
  if (T.busy || !T.gray) return null;
  if (S.mode !== 'lpp') { if (manual) toast('Para ubicarte vuelve a luz plana'); return null; }
  const k = calibFor(S.obj); if (!k) { calibrate(); return null; }
  if (!S.pos) { if (manual) setTab('map'), toast('Toca en el mapa dónde estás aproximadamente'); return null; }
  T.busy = true; T.needLocate = false; setStatus('busy', 'Ubicando…');
  const p = S.pos, fd = fieldD(p), wide = opts.wide || T.travel > fd * 3;
  const R = wide ? Math.max(fd * 1.5, Math.min(T.travel * 0.6, fd * 6)) : Math.max(fd * 0.5, Math.min(T.travel * 0.3 + fd * 0.3, fd * 3));
  const a0 = p.a, angs = []; for (let d = -10; d <= 10; d += wide ? 5 : 2.5) angs.push(a0 + d);
  const scales = opts.scales || [1];
  const frame = T.gray.slice(), spec = T.spec;
  const r = await W('locate', { kind: 'lpp', frame, est: { x: p.x, y: p.y, a: a0, s: p.s }, R, angs, scales, mirs: [p.mir], coarseD: 24, keep: 3 }, [frame.buffer]);
  T.busy = false;
  if (r && !r.error && r.score >= ACCEPT) {
    S.pos = { x: r.x, y: r.y, a: r.a, s: r.s, mir: r.mir }; S.score = r.score; T.travel = 0; T.lastLocate = Date.now();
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
  S.obj = o; paintChips(); S.corte.lastObj = o; put('cortes', S.corte);
  const k = calibFor(o);
  if (!k) return S.running && calibrate();
  if (S.pos) { S.pos.s = k.s; S.pos.a = k.a; }
  T.key = null;
  if (S.running && S.pos) requestLocate(true, k.exact ? {} : { wide: true, scales: [0.85, 0.92, 1, 1.08, 1.17] });
}
function setMode(m) {
  if (m === 'nc' && !S.corte.nc) toast('Sin escaneo NC: seguiré tu posición igual');
  S.mode = m; paintChips();
  if (m === 'lpp' && S.pos) { T.needLocate = true; T.still = 9; }
  else if (m === 'nc') setStatus('ok', 'Nícoles ×: solo seguimiento');
}

/* ---------- minimapa ---------- */
function drawMini() {
  const cv = $('#minic'); if (!cv || !S.scans.lpp) return;
  const sc = S.scans.lpp, th = sc.thumb, Wd = 104, Hd = Math.round(Wd * sc.h / sc.w);
  const dpr = devicePixelRatio || 1;
  if (cv.width !== Wd * dpr) { cv.width = Wd * dpr; cv.height = Hd * dpr; cv.style.width = Wd + 'px'; cv.style.height = Hd + 'px'; }
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.drawImage(S.mode === 'nc' && S.scans.nc ? S.scans.nc.thumb : th, 0, 0, Wd, Hd);
  const k = Wd / sc.w;
  g.fillStyle = PT;
  for (const p of S.pts) { g.beginPath(); g.arc(p.xf * Wd, p.yf * Hd, 2.2, 0, 7); g.fill(); }
  if (S.pos) {
    const r = Math.max(7, fieldD(S.pos) / 2 * k), x = S.pos.x * k, y = S.pos.y * k, col = S.status === 'ok' ? HERE : '#ffffff';
    ring(g, x, y, r, col, 2, S.status === 'ok' ? [] : [3, 3]);
    g.fillStyle = col; g.beginPath(); g.arc(x, y, 1.8, 0, 7); g.fill();
  }
}


/* ---------- círculos y etiquetas legibles sobre el escaneo ---------- */
const HERE = '#ff2d95', PT = '#14c8ff';
function ring(g, x, y, r, col, w, dash) {
  g.setLineDash(dash || []); g.lineWidth = w + 3; g.strokeStyle = '#000000b0'; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke();
  g.lineWidth = w; g.strokeStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.setLineDash([]);
}
// circs: [{x,y,r,label}] -> dibuja etiquetas fuera de los círculos y sin chocar entre ellas
function labels(g, circs, fs, col, obst = []) {
  g.font = `700 ${fs}px system-ui`; g.textAlign = 'left'; g.textBaseline = 'middle';
  const placed = [], pad = fs * 0.35, h = fs + pad * 1.4;
  const hitC = (b, c) => { const nx = Math.max(b.x, Math.min(c.x, b.x + b.w)), ny = Math.max(b.y, Math.min(c.y, b.y + b.h)); return Math.hypot(nx - c.x, ny - c.y) < c.r + 2; };
  const hitB = (a, b) => a.x < b.x + b.w + 3 && b.x < a.x + a.w + 3 && a.y < b.y + b.h + 3 && b.y < a.y + a.h + 3;
  for (const c of circs) {
    const w = g.measureText(c.label).width + pad * 2, d = c.r * 0.72 + 4, gap = 5;
    const cands = [
      { x: c.x + d, y: c.y - d - h }, { x: c.x - w / 2, y: c.y - c.r - gap - h }, { x: c.x + c.r + gap, y: c.y - h / 2 },
      { x: c.x - d - w, y: c.y - d - h }, { x: c.x + d, y: c.y + d }, { x: c.x - w / 2, y: c.y + c.r + gap },
      { x: c.x - c.r - gap - w, y: c.y - h / 2 }, { x: c.x - d - w, y: c.y + d },
      { x: c.x + c.r + gap, y: c.y - c.r - h * 1.6 }, { x: c.x + c.r + gap, y: c.y + c.r + h * 0.6 },
    ].map(b => ({ ...b, w, h }));
    let b = cands.find(b => !circs.concat(obst).some(o => hitC(b, o)) && !placed.some(q => hitB(b, q))) || cands.find(b => !placed.some(q => hitB(b, q))) || cands[0];
    placed.push(b);
    g.fillStyle = '#0b0e13e6'; g.fillRect(b.x, b.y, b.w, b.h);
    g.fillStyle = col; g.fillRect(b.x, b.y, Math.max(2, fs * 0.18), b.h);
    g.fillStyle = '#fff'; g.fillText(c.label, b.x + pad + fs * 0.1, b.y + b.h / 2 + 0.5);
  }
  g.textBaseline = 'alphabetic';
}

/* ================= MAPA ================= */
function mapView(L, opt) {
  L.innerHTML = `<div class="mapview" id="mv"><canvas id="mc"></canvas>
    <div class="zoomb"><button class="ico" id="zi">${I.plus}</button><button class="ico" id="zo">${I.minus}</button><button class="ico" id="zc">${I.target}</button></div>
    <div class="mapbar" id="mb"></div></div>`;
  const cv = $('#mc'), sc = S.scans.lpp, V = { k: 1, x: 0, y: 0, nc: false };
  const fit = () => { const w = cv.clientWidth, h = cv.clientHeight; V.k = Math.min(w / sc.w, (h - 60) / sc.h) * 0.94; V.x = (w - sc.w * V.k) / 2; V.y = (h - sc.h * V.k) / 2 - 10; };
  const sizeIt = () => { const d = devicePixelRatio || 1; cv.width = cv.clientWidth * d; cv.height = cv.clientHeight * d; };
  sizeIt(); fit();
  const calib = opt.calib;
  const draw = () => {
    const d = devicePixelRatio || 1, g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0);
    g.fillStyle = '#0b0e13'; g.fillRect(0, 0, cv.clientWidth, cv.clientHeight);
    g.imageSmoothingQuality = 'high';
    const img = V.nc && S.scans.nc ? S.scans.nc.canvas : sc.canvas;
    g.drawImage(V.k < 0.5 ? (V.nc && S.scans.nc ? S.scans.nc.thumb : sc.thumb) : img, V.x, V.y, sc.w * V.k, sc.h * V.k);
    const P = (x, y) => [V.x + x * V.k, V.y + y * V.k];
    const circs = S.pts.map(p => { const [x, y] = P(p.xf * sc.w, p.yf * sc.h); return { x, y, r: Math.max(6, p.df * sc.w / 2 * V.k), label: p.name }; });
    for (const c of circs) ring(g, c.x, c.y, c.r, PT, 2.5);
    const c = calib ? calib.c : S.pos;
    let here = null;
    if (c) {
      const [x, y] = P(c.x, c.y), r = Math.max(7, (calib ? calib.d / 2 : fieldD(c) / 2) * V.k);
      if (calib) { g.fillStyle = '#ff2d9533'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
      ring(g, x, y, r, HERE, 3, calib || S.status === 'ok' ? [] : [7, 5]);
      g.fillStyle = HERE; g.beginPath(); g.arc(x, y, 2.5, 0, 7); g.fill();
      here = { x, y, r, label: '' };
    }
    labels(g, circs, 13, PT, here ? [here] : []);
  };
  V.draw = draw; mapView.V = V;
  // gestos
  const ptrs = new Map(); let pinch = null, moved = 0;
  cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.offsetX, y: e.offsetY }); moved = 0; if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), k: V.k, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, vx: V.x, vy: V.y }; } };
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
  cv.addEventListener('pointerdown', e => { if (calib) { const cx = V.x + calib.c.x * V.k, cy = V.y + calib.c.y * V.k; calib.drag = Math.hypot(e.offsetX - cx, e.offsetY - cy) < Math.max(40, calib.d / 2 * V.k + 10); } });
  cv.onwheel = e => { e.preventDefault(); zoomAt(e.offsetX, e.offsetY, e.deltaY < 0 ? 1.2 : 1 / 1.2); };
  const zoomAt = (mx, my, f) => { V.x = mx - (mx - V.x) * f; V.y = my - (my - V.y) * f; V.k *= f; draw(); };
  $('#zi').onclick = () => zoomAt(cv.clientWidth / 2, cv.clientHeight / 2, 1.5);
  $('#zo').onclick = () => zoomAt(cv.clientWidth / 2, cv.clientHeight / 2, 1 / 1.5);
  $('#zc').onclick = () => {
    const c = calib ? calib.c : S.pos; if (!c) return fit(), draw();
    const d = calib ? calib.d : fieldD(c); fit(); const kf = V.k;
    V.k = Math.min(4, Math.max(kf, cv.clientWidth / (d * 6)));
    V.x = cv.clientWidth / 2 - c.x * V.k; V.y = cv.clientHeight / 2 - c.y * V.k; draw();
  };
  const tap = (x, y) => {
    const sx = (x - V.x) / V.k, sy = (y - V.y) / V.k;
    if (calib) { calib.c.x = sx; calib.c.y = sy; draw(); return; }
    for (const p of S.pts) { const r = Math.max(14, p.df * sc.w / 2 * V.k); if (Math.hypot(V.x + p.xf * sc.w * V.k - x, V.y + p.yf * sc.h * V.k - y) < r) return pointDetail(p); }
    if (!S.running) return;
    const k = calibFor(S.obj); if (!k) return calibrate();
    S.pos = { x: sx, y: sy, a: (S.pos || k).a, s: (S.pos && S.pos.s) || k.s, mir: k.mir }; T.key = null; T.travel = fieldD(S.pos) * 2;
    draw(); toast('Buscando aquí…'); setTab('scope'); requestLocate(true, { wide: true });
  };
  // barra inferior
  const mb = $('#mb');
  if (calib) {
    mb.innerHTML = `<b>Calibrar el objetivo ${S.obj}x</b><p class="note" style="margin:4px 0 0">Mueve el círculo hasta donde estás aproximadamente y ajusta su tamaño al campo que ves en el ocular.</p>
      <div class="range"><span class="note">Tamaño</span><input type="range" id="rg" min="0" max="1000" value="500"></div>
      <div class="sheet-acts" style="margin-top:10px"><button class="btn ghost" id="cx">Cancelar</button><button class="btn pri" id="go">Buscar aquí</button></div>`;
    const dmin = sc.w * 0.004, dmax = sc.w * 0.25;
    const rg = $('#rg'); rg.value = Math.round(1000 * Math.log(calib.d / dmin) / Math.log(dmax / dmin));
    rg.oninput = () => { calib.d = dmin * Math.pow(dmax / dmin, rg.value / 1000); draw(); };
    $('#cx').onclick = () => setTab('scope');
    $('#go').onclick = async () => {
      if (!T.gray) return toast('No veo imagen de la cámara todavía');
      if (S.mode !== 'lpp') setMode('lpp');
      const b = $('#go'); b.disabled = true; b.innerHTML = '<span class="spin"></span> Buscando';
      const angs = []; for (let a = -180; a < 180; a += 10) angs.push(a);
      const scales = []; for (let i = -3; i <= 3; i++) scales.push(Math.pow(1.13, i));
      const s0 = calib.d * 0.9 / N, frame = T.gray.slice(), spec = T.spec;
      const r = await W('locate', { kind: 'lpp', frame, est: { x: calib.c.x, y: calib.c.y, a: 0, s: s0 }, R: Math.max(calib.d * 1.6, sc.w * 0.03), angs, scales, mirs: S.corte.calib && Object.keys(S.corte.calib).length ? [calibFor(S.obj).mir] : [false, true], coarseD: 16, keep: 6 }, [frame.buffer]);
      b.disabled = false; b.textContent = 'Buscar aquí';
      if (r && !r.error && r.score >= ACCEPT_CAL) {
        S.pos = { x: r.x, y: r.y, a: r.a, s: r.s, mir: r.mir }; S.score = r.score; saveCalib(r);
        T.key = { spec, x: r.x, y: r.y }; T.last = { dx: 0, dy: 0 }; T.travel = 0;
        setStatus('ok', 'Ubicado · ' + r.score.toFixed(2)); setTab('scope');
        toast(`Calibrado ${S.obj}x ✓ (coincidencia ${r.score.toFixed(2)})`);
      } else toast(`No lo encontré (${r && r.score != null ? r.score.toFixed(2) : '—'}). Acerca el círculo o ajusta el tamaño.`, 4000);
    };
  } else {
    mb.innerHTML = `<div class="row" style="justify-content:space-between"><span class="note">${S.pts.length} punto${S.pts.length === 1 ? '' : 's'} · toca el mapa para ubicarte ahí</span>
      ${S.corte.nc ? `<button class="chip" id="swnc">Ver NC</button>` : ''}</div>`;
    const sw = $('#swnc'); if (sw) sw.onclick = () => { V.nc = !V.nc; sw.classList.toggle('on', V.nc); draw(); };
  }
  if (calib) { $('#zc').click(); } else if (S.pos) $('#zc').click(); else draw();
  const live = () => { if (!document.body.contains(cv)) return; if (!calib) draw(); setTimeout(live, 250); }; live();
}
function calibrate() {
  if (!S.scans.lpp) return;
  const sc = S.scans.lpp, k = calibFor(S.obj);
  const c = S.pos ? { x: S.pos.x, y: S.pos.y } : { x: sc.w / 2, y: sc.h / 2 };
  const d = k ? k.s * N / 0.9 : sc.w * 0.06;
  S.tab = 'map'; paintChips(); $('#scope').style.visibility = 'hidden';
  mapView($('#layer'), { calib: { c, d } });
}

/* ================= MARCAR PUNTO ================= */
async function capturePhoto() {
  const v = $('#vid'), c = T.circle, h = c ? c.r * 1.02 : Math.min(v.videoWidth, v.videoHeight) / 2;
  const cx = c ? c.cx : v.videoWidth / 2, cy = c ? c.cy : v.videoHeight / 2;
  const x0 = Math.max(0, cx - h), y0 = Math.max(0, cy - h), w = Math.min(v.videoWidth - x0, 2 * h), hh = Math.min(v.videoHeight - y0, 2 * h);
  const o = document.createElement('canvas'); o.width = Math.round(w); o.height = Math.round(hh);
  o.getContext('2d').drawImage(v, x0, y0, w, hh, 0, 0, o.width, o.height);
  return { blob: await toBlob(o, 0.93), thumb: scaled(o, 120).toDataURL('image/jpeg', 0.7) };
}
async function markPoint() {
  if (!S.running) return toast('Primero activa la cámara');
  if (!S.pos) return toast('Primero ubícate: toca el mapa donde estás');
  const btn = $('#mark'); btn.disabled = true;
  if (S.mode === 'lpp' && (S.status !== 'ok' || T.needLocate)) await requestLocate(false);
  btn.disabled = false;
  const sc = S.scans.lpp, p = { ...S.pos }, ok = S.status === 'ok';
  const lpp = await capturePhoto();
  const n = (S.pts.reduce((m, q) => Math.max(m, q.n), 0)) + 1;
  const rec = { id: uid(), corte: S.corte.id, n, name: 'P-' + String(n).padStart(2, '0'), note: '', obj: S.obj,
    xf: p.x / sc.w, yf: p.y / sc.h, df: fieldD(p) / sc.w, a: p.a, mir: p.mir, score: ok ? S.score : null, t: Date.now(), thumb: lpp.thumb, nc: false, firstMode: S.mode };
  let nc = null; const firstNc = S.mode === 'nc';
  const lppURL = URL.createObjectURL(lpp.blob);
  sheet.lock = true;
  const step2 = () => sheet(`<h3>${firstNc ? 'Foto en nícoles cruzados lista' : 'Foto en luz plana lista'}</h3>
      <img class="photo" src="${lppURL}" style="max-height:34vh;object-fit:contain">
      ${!ok ? '<p class="note" style="color:var(--amber)">Ojo: la ubicación no está confirmada. Revísala en el mapa.</p>' : ''}
      <p>Ahora ${firstNc ? 'saca el analizador (luz plana)' : 'pon el analizador (nícoles cruzados)'} sin mover la platina y toma la segunda foto.</p>
      <div class="sheet-acts"><button class="btn ghost" id="skip">Omitir</button><button class="btn pri" id="c2">Tomar foto ${firstNc ? 'LPP' : 'NC'}</button></div>`, () => {
    $('#skip').onclick = step3;
    $('#c2').onclick = async () => { nc = await capturePhoto(); step3(); };
  });
  const step3 = () => {
    const [A, B] = firstNc ? [nc, lpp] : [lpp, nc];
    sheet(`<h3>Guardar punto</h3>
      <div class="pair"><div><img src="${A ? URL.createObjectURL(A.blob) : ''}"><div class="cap">Luz plana</div></div><div><img src="${B ? URL.createObjectURL(B.blob) : ''}"><div class="cap">Nícoles cruzados</div></div></div>
      <label class="f">Nombre</label><input id="pn" value="${rec.name}">
      <label class="f">Nota</label><textarea id="pt" placeholder="Ej: Cpx, borde con inclusión de Pl"></textarea>
      <div class="sheet-acts"><button class="btn ghost" id="cn">Descartar</button><button class="btn pri" id="sv">Guardar</button></div>`, () => {
      $('#cn').onclick = closeSheet;
      $('#sv').onclick = async () => {
        rec.name = $('#pn').value.trim() || rec.name; rec.note = $('#pt').value.trim();
        if (A) { await put('blobs', A.blob, `p-${rec.id}-lpp`); rec.thumb = A.thumb; rec.lpp = true; }
        if (B) { await put('blobs', B.blob, `p-${rec.id}-nc`); rec.nc = true; if (!A) rec.thumb = B.thumb; }
        await put('puntos', rec); S.pts.push(rec); closeSheet();
        toast(`${rec.name} guardado`);
        if (S.mode === 'nc') { toast(`${rec.name} guardado · vuelve a luz plana para seguir ubicándote`, 3500); }
      };
    });
  };
  step2();
}

/* ================= PUNTOS ================= */
function listView(L) {
  L.innerHTML = `<div class="list">${S.pts.length ? S.pts.map(p => `<button class="pt" data-id="${p.id}"><img src="${p.thumb}" alt="">
      <div><b>${esc(p.name)}</b> <span class="note">${p.obj}x${p.nc ? ' · LPP y NC' : ''}</span><span class="note">${esc(p.note || 'Sin nota')}</span></div></button>`).join('')
    : '<div class="empty">Todavía no marcas puntos. En la vista del ocular toca "Marcar".</div>'}
    ${S.pts.length ? '<button class="btn pri wide" id="ex" style="margin-top:8px">Exportar puntos (.zip)</button>' : ''}</div>`;
  L.querySelectorAll('.pt').forEach(b => b.onclick = () => pointDetail(S.pts.find(p => p.id === b.dataset.id)));
  const ex = $('#ex'); if (ex) ex.onclick = exportZip;
}
async function pointDetail(p) {
  const A = await get('blobs', `p-${p.id}-lpp`), B = await get('blobs', `p-${p.id}-nc`);
  const sc = S.scans.lpp, d = p.df * sc.w, half = d * 1.6;
  const cut = document.createElement('canvas'); cut.width = cut.height = 260;
  const g = cut.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 260, 260);
  g.drawImage(sc.canvas, p.xf * sc.w - half, p.yf * sc.h - half, 2 * half, 2 * half, 0, 0, 260, 260);
  ring(g, 130, 130, 130 * d / 2 / half, HERE, 3);
  sheet(`<h3>${esc(p.name)}</h3><p class="note">Objetivo ${p.obj}x · ${new Date(p.t).toLocaleString('es-CL')}${p.score ? ` · coincidencia ${p.score.toFixed(2)}` : ' · ubicación sin confirmar'}</p>
    <div class="pair"><div><img src="${A ? URL.createObjectURL(A) : ''}"><div class="cap">Luz plana</div></div><div><img src="${B ? URL.createObjectURL(B) : ''}"><div class="cap">Nícoles cruzados</div></div></div>
    <div style="margin-top:8px"><img src="${cut.toDataURL('image/jpeg', .85)}" style="width:130px;border-radius:10px;float:left;margin-right:10px"><p class="note">Ubicación en el escaneo: x ${Math.round(p.xf * S.corte.lppW)} px, y ${Math.round(p.yf * S.corte.lppH)} px${S.corte.mm ? ` (${(p.xf * S.corte.mm).toFixed(2)} × ${(p.yf * S.corte.lppH / S.corte.lppW * S.corte.mm).toFixed(2)} mm)` : ''}.</p></div>
    <div style="clear:both"></div>
    <label class="f">Nombre</label><input id="pn" value="${esc(p.name)}">
    <label class="f">Nota</label><textarea id="pt">${esc(p.note)}</textarea>
    <div class="sheet-acts"><button class="btn danger" id="dl">Eliminar</button><button class="btn pri" id="sv">Guardar</button></div>`, () => {
    $('#sv').onclick = async () => { p.name = $('#pn').value.trim() || p.name; p.note = $('#pt').value.trim(); await put('puntos', p); closeSheet(); if (S.tab === 'list') setTab('list'); };
    $('#dl').onclick = async () => {
      if ($('#dl').dataset.c !== '1') { $('#dl').dataset.c = '1'; $('#dl').textContent = '¿Seguro? Toca otra vez'; return; }
      await del('puntos', p.id); await del('blobs', `p-${p.id}-lpp`); await del('blobs', `p-${p.id}-nc`);
      S.pts = S.pts.filter(q => q.id !== p.id); closeSheet(); setTab(S.tab);
    };
  });
}

/* ================= EXPORTAR ================= */
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(b) { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
async function makeZip(files) {   // [{name, data:Uint8Array}] sin compresión
  const enc = new TextEncoder(), parts = [], cen = []; let off = 0;
  for (const f of files) {
    const nm = enc.encode(f.name), crc = crc32(f.data), sz = f.data.length;
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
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
async function exportZip() {
  if (!S.pts.length) return toast('No hay puntos para exportar');
  toast('Preparando el archivo…', 8000);
  const c = S.corte, sc = S.scans.lpp, safe = s => s.replace(/[^\w.-]+/g, '_');
  const files = [], enc = new TextEncoder(), rows = [['punto', 'nota', 'objetivo', 'x_px', 'y_px', 'diametro_campo_px', 'x_mm', 'y_mm', 'rotacion_grados', 'coincidencia', 'fecha', 'foto_lpp', 'foto_nc']];
  for (const p of S.pts) {
    const nm = safe(p.name), A = await get('blobs', `p-${p.id}-lpp`), B = await get('blobs', `p-${p.id}-nc`);
    if (A) files.push({ name: `fotos/${nm}_LPP.jpg`, data: new Uint8Array(await A.arrayBuffer()) });
    if (B) files.push({ name: `fotos/${nm}_NC.jpg`, data: new Uint8Array(await B.arrayBuffer()) });
    rows.push([p.name, p.note, p.obj + 'x', Math.round(p.xf * c.lppW), Math.round(p.yf * c.lppH), Math.round(p.df * c.lppW),
      c.mm ? (p.xf * c.mm).toFixed(3) : '', c.mm ? (p.yf * c.lppH / c.lppW * c.mm).toFixed(3) : '', p.a.toFixed(1), p.score ? p.score.toFixed(2) : '',
      new Date(p.t).toISOString(), A ? `fotos/${nm}_LPP.jpg` : '', B ? `fotos/${nm}_NC.jpg` : '']);
  }
  const csv = '\ufeff' + rows.map(r => r.map(v => /[",;\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : v).join(',')).join('\n');
  files.unshift({ name: 'puntos.csv', data: enc.encode(csv) });
  // mapa con los puntos
  const m = scaled(sc.canvas, 3072), k = m.width / sc.w, g = m.getContext('2d');
  const ec = S.pts.map(p => ({ x: p.xf * m.width, y: p.yf * m.height, r: Math.max(m.width / 120, p.df * m.width / 2), label: p.name }));
  for (const q of ec) ring(g, q.x, q.y, q.r, HERE, Math.max(3, m.width / 450));
  labels(g, ec, Math.round(m.width / 75), HERE);
  files.splice(1, 0, { name: 'mapa_puntos.jpg', data: new Uint8Array(await (await toBlob(m, 0.9)).arrayBuffer()) });
  const zip = await makeZip(files), fname = `${safe(c.name)}_puntos.zip`;
  const file = new File([zip], fname, { type: 'application/zip' });
  $('#toast').hidden = true;
  if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: c.name }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(zip); a.download = fname; document.body.appendChild(a); a.click(); a.remove();
}

/* ---------- inicio ---------- */
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
document.addEventListener('visibilitychange', async () => { if (document.visibilityState === 'visible' && S.running && !wake) { try { wake = await navigator.wakeLock?.request('screen'); } catch (e) { } } });
home();
