// Mapa del campus Isla Teja y rutas a pie entre edificios.
// Datos: © colaboradores de OpenStreetMap (ODbL). Coordenadas en metros desde un punto del campus (x al este, y al sur).
(() => {
  'use strict';
  const M = window.CGMAP;
  const [LAT0, LON0] = M.o, KY = 111320, KX = 111320 * Math.cos(LAT0 * Math.PI / 180);
  const toXY = (lat, lon) => [(lon - LON0) * KX, (LAT0 - lat) * KY];
  const pairs = (f) => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i], f[i + 1]]); return o; };
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const EN = (() => { try { return localStorage.getItem('conf-lang') === 'en'; } catch (e) { return false; } })();
  const L = (es, en) => (EN ? en : es);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------- red de caminos ----------
  const key = (p) => p[0] + ',' + p[1];
  const nodes = new Map(); // key -> {p, e:[[key, w]]}
  const node = (p) => { const k = key(p); if (!nodes.has(k)) nodes.set(k, { p, e: [] }); return k; };
  const segs = [];
  for (const [, f] of M.P) {
    const ps = pairs(f);
    for (let i = 1; i < ps.length; i++) { const a = node(ps[i - 1]), b = node(ps[i]), w = dist(ps[i - 1], ps[i]); nodes.get(a).e.push([b, w]); nodes.get(b).e.push([a, w]); segs.push([ps[i - 1], ps[i]]); }
  }
  // punto de la red más cercano (proyección sobre el tramo)
  function snap(pt) {
    let best = null;
    for (const [a, b] of segs) {
      const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1;
      const t = Math.max(0, Math.min(1, ((pt[0] - a[0]) * dx + (pt[1] - a[1]) * dy) / L));
      const q = [a[0] + t * dx, a[1] + t * dy], d = dist(pt, q);
      if (!best || d < best.d) best = { d, q, a, b };
    }
    return best;
  }
  function route(from, to) {
    const s = snap(from), t = snap(to);
    const S = '_s', T = '_t', extra = new Map();
    const link = (k, list) => { extra.set(k, list); };
    link(S, [[key(s.a), dist(s.q, s.a)], [key(s.b), dist(s.q, s.b)]]);
    const tEdges = [[key(t.a), dist(t.q, t.a)], [key(t.b), dist(t.q, t.b)]];
    const pos = (k) => (k === S ? s.q : k === T ? t.q : nodes.get(k).p);
    const edges = (k) => { const base = k === S ? extra.get(S) : nodes.get(k).e.slice(); if (k === key(t.a)) base.push([T, dist(t.q, t.a)]); if (k === key(t.b)) base.push([T, dist(t.q, t.b)]); return base; };
    // mismo tramo: directo
    if ((s.a === t.a && s.b === t.b) || (s.a === t.b && s.b === t.a)) return finish([s.q, t.q]);
    const D = new Map([[S, 0]]), prev = new Map(), done = new Set(), pq = [[0, S]];
    while (pq.length) {
      let bi = 0; for (let i = 1; i < pq.length; i++) if (pq[i][0] < pq[bi][0]) bi = i;
      const [du, u] = pq.splice(bi, 1)[0];
      if (done.has(u)) continue; done.add(u);
      if (u === T) break;
      for (const [v, w] of edges(u)) { const nd = du + w; if (nd < (D.get(v) ?? Infinity)) { D.set(v, nd); prev.set(v, u); pq.push([nd, v]); } }
    }
    if (!D.has(T)) return null;
    const ks = [T]; while (ks[0] !== S) ks.unshift(prev.get(ks[0]));
    return finish(ks.map(pos));
    function finish(line) { return { line: [from, ...line, to], m: line.reduce((a, p, i) => a + (i ? dist(line[i - 1], p) : 0), 0) + s.d + t.d }; }
  }

  // ---------- dibujo ----------
  const PL = M.PL;
  const buildingsSvg = M.B.map(([n, f]) => `<polygon class="${n ? 'bn' : 'b'}" points="${pairs(f).join(' ')}"/>`).join('');
  const RW = [80, 140, 160];
  const waterSvg = M.W.map((f, i) => `<polyline class="w" stroke-width="${RW[i] || 120}" points="${pairs(f).join(' ')}"/>`).join('');
  const pathsSvg = M.P.map(([t, f]) => `<polyline class="p ${t}" points="${pairs(f).join(' ')}"/>`).join('');
  // nombre corto junto a cada número del mapa
  const SHORT = { 1: 'Pugín', 2: 'DAE', 3: 'Aula Magna', 4: 'Medicina', 5: L('Pab. Docente', 'Teaching Bldg.'), 6: L('Pab. GG', 'GG Bldg.'), 7: 'Nahmias', 8: 'Cine Club', 9: L('J. Botánico', 'Botanic Garden'), 10: L('Canchas', 'Fields'), 11: 'Parque Saval' };
  const LEFT = new Set([3, 9]); // nombres a la izquierda para que no se tapen
  const pin = (k, cls) => { const p = PL[k]; return `<g class="pl ${cls || ''}" data-pl="${k}" transform="translate(${p.c[0]} ${p.c[1]})"><circle r="11"/><text dy="4">${p.t || k}</text><text class="pl-n${LEFT.has(+k) ? ' left' : ''}" x="${LEFT.has(+k) ? -15 : 15}" dy="4">${esc(SHORT[k] || p.n)}</text></g>`; };

  // ---------- imagen satelital (Esri World Imagery) ----------
  const TILE = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/';
  const toLL = (x, y) => [LAT0 - y / KY, LON0 + x / KX];
  const lon2t = (lon, z) => (lon + 180) / 360 * 2 ** z;
  const lat2t = (lat, z) => { const r = lat * Math.PI / 180; return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * 2 ** z; };
  const t2lon = (x, z) => x / 2 ** z * 360 - 180;
  const t2lat = (y, z) => { const n = Math.PI - 2 * Math.PI * y / 2 ** z; return 180 / Math.PI * Math.atan(Math.sinh(n)); };
  let sat = (() => { try { return localStorage.getItem('cgch-map') !== 'plano'; } catch (e) { return true; } })();
  function loadTiles(svg, mpp) {
    if (!sat) return;
    const g = svg.querySelector('#r-sat'); if (!g) return;
    const zs = [17]; if (mpp < 0.8) zs.push(18); if (mpp < 0.4) zs.push(19);
    const [la0, lo0] = toLL(vb[0], vb[1]), [la1, lo1] = toLL(vb[0] + vb[2], vb[1] + vb[3]);
    for (const z of zs) {
      const gz = g.querySelector(`[data-z="${z}"]`);
      const x0 = Math.floor(lon2t(lo0, z)), x1 = Math.floor(lon2t(lo1, z)), y0 = Math.floor(lat2t(la0, z)), y1 = Math.floor(lat2t(la1, z));
      if ((x1 - x0 + 1) * (y1 - y0 + 1) > 80) continue;
      for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) {
        const id = `${z}/${y}/${x}`; if (gz.querySelector(`[data-t="${id}"]`)) continue;
        const a = toXY(t2lat(y, z), t2lon(x, z)), b = toXY(t2lat(y + 1, z), t2lon(x + 1, z));
        const im = document.createElementNS('http://www.w3.org/2000/svg', 'image');
        im.setAttribute('data-t', id); im.setAttribute('href', TILE + id);
        im.setAttribute('x', a[0].toFixed(2)); im.setAttribute('y', a[1].toFixed(2));
        im.setAttribute('width', (b[0] - a[0] + 0.3).toFixed(2)); im.setAttribute('height', (b[1] - a[1] + 0.3).toFixed(2));
        im.setAttribute('preserveAspectRatio', 'none');
        gz.appendChild(im);
      }
    }
  }

  let el, state = {}, watch = null, raf = 0;
  const minutes = (m) => Math.max(1, Math.round(m / 75)); // ~4,5 km/h

  function open(opt) {
    state = Object.assign({ to: null, from: null, fromLabel: '', title: '', prev: null }, opt);
    if (state.from == null && state.prev) state.from = state.prev.b;
    el = document.getElementById('route');
    if (!el) { el = document.createElement('div'); el.id = 'route'; document.body.appendChild(el); }
    el.hidden = false; document.body.style.overflow = 'hidden';
    draw();
    history.pushState({ route: 1 }, '');
  }
  function close() { if (!el || el.hidden) return; el.hidden = true; document.body.style.overflow = ''; stopGps(); cancelAnimationFrame(raf); }
  addEventListener('popstate', () => close());

  function originPoint() {
    if (state.from === 'gps') return state.gps ? state.gps : null;
    if (state.from != null && PL[state.from]) return PL[state.from].c;
    return null;
  }
  function draw() {
    const to = state.to != null ? PL[state.to] : null;
    const o = originPoint();
    const r = to && o ? route(o, to.c) : null;
    const chips = [];
    if (state.prev) chips.push(`<button data-from="${state.prev.b}" class="${state.from === state.prev.b ? 'on' : ''}">${L('Mi charla anterior', 'My previous talk')} · ${esc(state.prev.short)}</button>`);
    chips.push(`<button data-from="gps" class="${state.from === 'gps' ? 'on' : ''}">${L('Mi ubicación', 'My location')}</button>`);
    const sel = `<select id="r-from" aria-label="${L('Elegir edificio de origen', 'Choose starting building')}"><option value="">${L('Elegir edificio…', 'Choose building…')}</option>${Object.entries(PL).map(([k, p]) => `<option value="${k}" ${String(state.from) === k ? 'selected' : ''}>${p.t || k} · ${esc(p.n)}</option>`).join('')}</select>`;
    let info = '';
    if (!to) info = `<p class="r-info">${L('Toca un edificio numerado para ver cómo llegar.', 'Tap a numbered building to get directions.')}</p>`;
    else if (state.from === 'gps' && !state.gps) info = `<p class="r-info">${state.gpsMsg || L('Buscando tu ubicación…', 'Finding your location…')}</p>`;
    else if (!o) info = `<p class="r-info">${L('Elige desde dónde partes.', 'Choose where you start from.')}</p>`;
    else if (r) info = `<p class="r-info"><b>${minutes(r.m)} ${L('min a pie', 'min walk')}</b> · ${Math.round(r.m / 10) * 10} m${state.from === 'gps' && state.gpsFar ? L(' · estás lejos del campus; ruta desde el punto más cercano', ' · you are far from campus; route from the nearest point') : ''}</p>`;
    el.innerHTML = `<div class="r-head">
        <button class="r-back" aria-label="${L('Cerrar', 'Close')}">×</button>
        <div><p class="r-kicker">${to ? L('Ir a', 'Go to') : L('Mapa del campus', 'Campus map')}</p><h2>${to ? esc(state.title || to.n) : 'Campus Isla Teja'}</h2>${to ? `<p class="r-sub">${to.t ? '' : `${L('Edificio', 'Building')} ${state.to} · `}${esc(to.n)}${/aproximada/.test(to.d) ? L(' · ubicación aproximada', ' · approximate location') : ''}</p>` : ''}</div>
      </div>
      ${to ? `<div class="r-from"><span>${L('Desde', 'From')}</span>${chips.join('')}${sel}</div>` : ''}
      <div class="r-map${sat ? ' sat' : ''}"><svg id="r-svg" xmlns="http://www.w3.org/2000/svg">
        <g id="r-g"><g id="r-sat"><g data-z="17"/><g data-z="18"/><g data-z="19"/></g>${waterSvg}${buildingsSvg}${pathsSvg}
        ${r ? `<polyline id="r-line-bg" class="rl-bg" points="${r.line.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ')}"/><polyline id="r-line" class="rl" points="${r.line.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ')}"/><circle id="r-walker" class="walker" r="5"/>` : ''}
        ${Object.keys(PL).map((k) => pin(k, String(k) === String(state.to) ? 'to' : String(k) === String(state.from) ? 'from' : '')).join('')}
        ${state.gps ? `<circle class="me-acc" cx="${state.gps[0]}" cy="${state.gps[1]}" r="${Math.min(60, state.acc || 10)}"/><circle class="me" cx="${state.gps[0]}" cy="${state.gps[1]}" r="6"/>` : ''}
        </g></svg>
        <button class="r-layer" aria-pressed="${sat}">${sat ? L('Ver plano', 'Show plan') : L('Ver satélite', 'Show satellite')}</button>
        <p class="r-osm">${sat ? L('Imágenes', 'Imagery') + ' © Esri, Maxar, Earthstar Geographics · ' : ''}© OpenStreetMap</p>
      </div>
      ${info}`;
    el.querySelector('.r-back').onclick = () => history.back();
    el.querySelector('.r-layer').onclick = () => { sat = !sat; try { localStorage.setItem('cgch-map', sat ? 'sat' : 'plano'); } catch (e) {} const keep = vb && vb.slice(); draw(); if (keep) { vb = keep; view.apply(); } };
    el.querySelectorAll('[data-from]').forEach((b) => (b.onclick = () => setFrom(b.dataset.from === 'gps' ? 'gps' : +b.dataset.from)));
    const s = el.querySelector('#r-from'); if (s) s.onchange = () => s.value && setFrom(+s.value);
    el.querySelectorAll('[data-pl]').forEach((g) => (g.onclick = (e) => { e.stopPropagation(); const k = +g.dataset.pl; if (state.to == null || state.picking) { state.to = k; state.title = ''; state.picking = false; } else if (k !== state.to) setFrom(k); draw(); }));
    setupView(r, o, to);
    if (r) animate(r);
  }
  function setFrom(f) {
    state.from = f;
    try { localStorage.setItem('cgch-from', String(f)); } catch (e) {}
    if (f === 'gps') startGps(); else stopGps();
    draw();
  }

  // ---------- vista: encuadre, arrastre y pellizco ----------
  let vb, view = {};
  function setupView(r, o, to) {
    const svg = el.querySelector('#r-svg');
    let pts = r ? r.line : Object.entries(PL).filter(([k]) => k < 10 || String(k) === String(state.to)).map(([, p]) => p.c);
    if (!r && o) pts = pts.concat([o]);
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const p of pts) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
    const box = svg.getBoundingClientRect(), ar = (box.width || 360) / (box.height || 480);
    let w = Math.max(x1 - x0 + 120, 220), h = Math.max(y1 - y0 + 120, 220);
    if (w / h > ar) h = w / ar; else w = h * ar;
    vb = [(x0 + x1) / 2 - w / 2, (y0 + y1) / 2 - h / 2, w, h];
    const pins = [...svg.querySelectorAll('.pl, .walker, .me')];
    const apply = () => {
      svg.setAttribute('viewBox', vb.map((v) => v.toFixed(1)).join(' '));
      const k = (vb[2] / (svg.getBoundingClientRect().width || 360)).toFixed(3);
      loadTiles(svg, +k);
      for (const g of pins) { if (g.classList.contains('pl')) { const c = PL[g.dataset.pl].c; g.setAttribute('transform', `translate(${c[0]} ${c[1]}) scale(${k})`); } else g.style.transform = `scale(${k})`; }
    };
    view.apply = apply;
    apply();
    const ptrs = new Map(); let last = null;
    svg.onpointerdown = (e) => { ptrs.set(e.pointerId, [e.clientX, e.clientY]); last = null; };
    svg.onpointerup = svg.onpointercancel = svg.onpointerleave = (e) => { ptrs.delete(e.pointerId); last = null; };
    svg.onpointermove = (e) => {
      if (!ptrs.has(e.pointerId)) return;
      ptrs.set(e.pointerId, [e.clientX, e.clientY]);
      const b = svg.getBoundingClientRect(), k = vb[2] / b.width;
      const ps = [...ptrs.values()];
      const c = ps.reduce((a, p) => [a[0] + p[0] / ps.length, a[1] + p[1] / ps.length], [0, 0]);
      const d = ps.length > 1 ? dist(ps[0], ps[1]) : 0;
      if (last && last.n === ps.length) {
        vb[0] -= (c[0] - last.c[0]) * k; vb[1] -= (c[1] - last.c[1]) * k;
        if (ps.length > 1 && last.d) zoomAt(last.d / d, c, b);
        apply();
      }
      last = { c, d, n: ps.length };
    };
    svg.onwheel = (e) => { e.preventDefault(); zoomAt(e.deltaY > 0 ? 1.15 : 0.87, [e.clientX, e.clientY], svg.getBoundingClientRect()); apply(); };
    function zoomAt(f, c, b) {
      const nw = Math.min(1400, Math.max(120, vb[2] * f)), ff = nw / vb[2];
      const px = vb[0] + (c[0] - b.left) / b.width * vb[2], py = vb[1] + (c[1] - b.top) / b.height * vb[3];
      vb = [px - (px - vb[0]) * ff, py - (py - vb[1]) * ff, vb[2] * ff, vb[3] * ff];
    }
  }

  // ---------- animación de la ruta ----------
  function animate(r) {
    cancelAnimationFrame(raf);
    const line = el.querySelector('#r-line'), walker = el.querySelector('#r-walker');
    if (!line) return;
    const L = line.getTotalLength();
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    line.style.strokeDasharray = L; line.style.strokeDashoffset = reduce ? 0 : L;
    const t0 = performance.now(), draw = reduce ? 0 : Math.min(1600, 500 + L * 2);
    const tick = (t) => {
      if (!line.isConnected) return;
      const e = t - t0;
      if (e < draw) { const k = 1 - Math.pow(1 - e / draw, 3); line.style.strokeDashoffset = L * (1 - k); const p = line.getPointAtLength(L * k); walker.setAttribute('cx', p.x); walker.setAttribute('cy', p.y); }
      else {
        line.style.strokeDashoffset = 0;
        const loop = Math.max(2500, L * 12), k = ((e - draw) % loop) / loop, p = line.getPointAtLength(L * k);
        walker.setAttribute('cx', p.x); walker.setAttribute('cy', p.y);
      }
      if (!el.hidden && line.isConnected) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }

  // ---------- GPS ----------
  function startGps() {
    if (watch != null) return;
    if (!('geolocation' in navigator)) { state.gpsMsg = L('Este teléfono no entrega ubicación. Elige un edificio.', 'This phone does not share location. Pick a building.'); return; }
    state.gpsMsg = L('Buscando tu ubicación…', 'Finding your location…');
    watch = navigator.geolocation.watchPosition((pos) => {
      let p = toXY(pos.coords.latitude, pos.coords.longitude);
      const far = Math.hypot(p[0], p[1]) > 900;
      const moved = !state.gps || dist(p, state.gps) > 12;
      state.gpsFar = far; state.acc = pos.coords.accuracy;
      if (far) { const s = snap(p); p = s.q; }
      if (moved) { state.gps = p; if (!el.hidden && state.from === 'gps') draw(); }
    }, (err) => { state.gpsMsg = err.code === 1 ? L('No diste permiso de ubicación. Actívalo en el navegador o elige un edificio.', 'Location permission denied. Enable it in the browser or pick a building.') : L('No se pudo obtener tu ubicación. Elige un edificio.', 'Could not get your location. Pick a building.'); stopGps(); if (!el.hidden) draw(); }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 });
  }
  function stopGps() { if (watch != null) navigator.geolocation.clearWatch(watch); watch = null; }

  window.CGRoute = { open, close, places: PL, route };
})();
