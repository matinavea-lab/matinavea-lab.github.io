/* Ocular · motor de ubicación (funciona en Web Worker y en Node para pruebas).
   Convención: offsetEscaneo = s · Rot(a) · Esp(offsetCámara)
   Cámara = recorte normalizado del campo del ocular, N×N (N=256), centro (N/2,N/2). */
(function (G) {
'use strict';
const N = 256;
const scans = {};               // kind -> {w,h,lev:[{w,h,d:Float32Array}]}

function buildPyr(w, h, gray) {
  const lev = [{ w, h, d: Float32Array.from(gray) }];
  while (Math.max(lev[lev.length - 1].w, lev[lev.length - 1].h) > 160) {
    const p = lev[lev.length - 1], W = p.w >> 1, H = p.h >> 1, d = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = 2 * y * p.w + 2 * x;
      d[y * W + x] = (p.d[i] + p.d[i + 1] + p.d[i + p.w] + p.d[i + p.w + 1]) * 0.25;
    }
    lev.push({ w: W, h: H, d });
  }
  return lev;
}
function framePyr(gray) { return buildPyr(N, N, gray); }

// plantilla: muestras de la cámara llevadas a la grilla del escaneo en nivel k
function template(fp, k, a, s, mir) {
  const f = 1 << k, D = N * s / f, rad = D / 2 * 0.97, R = Math.ceil(rad);
  // nivel de la imagen de cámara acorde al submuestreo (evita aliasing)
  const camPerScan = f / s; let fl = 0;
  while (fl < fp.length - 1 && camPerScan >= (2 << fl) * 0.99) fl++;
  const F = fp[fl], fs = 1 << fl, ca = Math.cos(a * Math.PI / 180), sa = Math.sin(a * Math.PI / 180);
  const ox = [], oy = [], v = [];
  for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
    if (x * x + y * y > rad * rad) continue;
    // cam = Esp(Rot(-a)·scan/s)
    let cx = (ca * x + sa * y) * camPerScan, cy = (-sa * x + ca * y) * camPerScan;
    if (mir) cx = -cx;
    const px = (cx + N / 2) / fs - 0.5, py = (cy + N / 2) / fs - 0.5;
    const x0 = Math.floor(px), y0 = Math.floor(py);
    if (x0 < 0 || y0 < 0 || x0 >= F.w - 1 || y0 >= F.h - 1) continue;
    const tx = px - x0, ty = py - y0, i = y0 * F.w + x0;
    const val = (F.d[i] * (1 - tx) + F.d[i + 1] * tx) * (1 - ty) + (F.d[i + F.w] * (1 - tx) + F.d[i + F.w + 1] * tx) * ty;
    ox.push(x); oy.push(y); v.push(val);
  }
  const n = v.length; let m = 0; for (const q of v) m += q; m /= n;
  let ss = 0; const t = new Float32Array(n); for (let i = 0; i < n; i++) { t[i] = v[i] - m; ss += t[i] * t[i]; }
  return { ox: Int32Array.from(ox), oy: Int32Array.from(oy), t, n, norm: Math.sqrt(ss), R };
}

// NCC en una ventana alrededor de (cx,cy) (coords del nivel), paso 1
function search(L, T, cx, cy, rw, best) {
  const W = L.w, H = L.h, d = L.d, off = new Int32Array(T.n);
  for (let i = 0; i < T.n; i++) off[i] = T.oy[i] * W + T.ox[i];
  const x0 = Math.max(T.R, Math.round(cx - rw)), x1 = Math.min(W - 1 - T.R, Math.round(cx + rw));
  const y0 = Math.max(T.R, Math.round(cy - rw)), y1 = Math.min(H - 1 - T.R, Math.round(cy + rw));
  const t = T.t, n = T.n;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const b = y * W + x; let si = 0, si2 = 0, sti = 0;
    for (let i = 0; i < n; i++) { const q = d[b + off[i]]; si += q; si2 += q * q; sti += t[i] * q; }
    const vi = si2 - si * si / n; if (vi <= 1e-6) continue;
    const sc = sti / (T.norm * Math.sqrt(vi));
    if (sc > best.score) { best.score = sc; best.x = x; best.y = y; }
  }
  return best;
}

/* locate({kind, frame:Uint8Array(N*N), est:{x,y,a,s,mir}, R, angs:[..], scales:[..], mirs:[..], coarseD})
   x,y,R en px del nivel 0 del escaneo; s = px escaneo nivel0 por px de cámara */
function locate(o) {
  const sc = scans[o.kind]; if (!sc) return { error: 'sin escaneo' };
  const fp = framePyr(o.frame), lev = sc.lev, e = o.est;
  const D0 = N * e.s;
  let kc = Math.max(0, Math.round(Math.log2(D0 / (o.coarseD || 24))));
  kc = Math.min(kc, lev.length - 1);
  let cands = [];
  for (const mir of o.mirs) for (const a of o.angs) for (const sf of o.scales) {
    const s = e.s * sf, T = template(fp, kc, a, s, mir);
    if (T.n < 30) continue;
    const f = 1 << kc;
    const b = search(lev[kc], T, e.x / f, e.y / f, Math.max(2, o.R / f), { score: -2 });
    cands.push({ score: b.score, x: b.x * f, y: b.y * f, a, s, mir });
  }
  cands.sort((p, q) => q.score - p.score);
  cands = cands.slice(0, o.keep || 4);
  let aStep = o.angs.length > 1 ? Math.abs(o.angs[1] - o.angs[0]) : 2;
  let sStep = o.scales.length > 1 ? o.scales[1] / o.scales[0] : 1.04;
  for (let k = kc - 1; k >= 0; k--) {
    aStep = Math.max(0.5, aStep / 2); sStep = Math.max(1.01, Math.sqrt(sStep));
    const f = 1 << k, out = [];
    for (const c of cands) {
      let best = { score: -2 };
      for (const da of [-aStep, 0, aStep]) for (const ds of [1 / sStep, 1, sStep]) {
        const T = template(fp, k, c.a + da, c.s * ds, c.mir);
        const b = search(lev[k], T, c.x / f, c.y / f, 3, { score: -2 });
        if (b.score > best.score) best = { score: b.score, x: b.x * f, y: b.y * f, a: c.a + da, s: c.s * ds, mir: c.mir };
      }
      out.push(best);
    }
    out.sort((p, q) => q.score - p.score);
    cands = out.slice(0, Math.max(1, cands.length >> 1));
  }
  const r = cands[0];
  r.a = ((r.a % 360) + 540) % 360 - 180;
  return r;
}

const API = {
  loadScan(m) { scans[m.kind] = { w: m.w, h: m.h, lev: buildPyr(m.w, m.h, m.gray) }; return { ok: true, kind: m.kind }; },
  dropScan(m) { delete scans[m.kind]; return { ok: true }; },
  locate,
};
if (typeof module !== 'undefined') module.exports = API;
if (typeof self !== 'undefined' && typeof window === 'undefined' && typeof importScripts === 'function') {
  self.onmessage = (ev) => {
    const m = ev.data; let r;
    try { r = API[m.op](m); } catch (err) { r = { error: String(err && err.message || err) }; }
    self.postMessage({ id: m.id, r });
  };
}
})(this);
