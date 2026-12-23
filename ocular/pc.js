/* Ocular · correlación de fase para seguir el movimiento en vivo (128×128) */
(function (G) {
'use strict';
const S = 128, LOG = 7;
const rev = new Uint16Array(S); for (let i = 0; i < S; i++) { let r = 0; for (let b = 0; b < LOG; b++) r |= ((i >> b) & 1) << (LOG - 1 - b); rev[i] = r; }
const cosT = new Float64Array(S / 2), sinT = new Float64Array(S / 2);
for (let i = 0; i < S / 2; i++) { cosT[i] = Math.cos(2 * Math.PI * i / S); sinT[i] = Math.sin(2 * Math.PI * i / S); }
const hann = new Float64Array(S); for (let i = 0; i < S; i++) hann[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (S - 1));
const bre = new Float64Array(S), bim = new Float64Array(S);
function fft1(re, im, off, stride, inv) {
  for (let i = 0; i < S; i++) { bre[rev[i]] = re[off + i * stride]; bim[rev[i]] = im[off + i * stride]; }
  for (let size = 2; size <= S; size <<= 1) {
    const half = size >> 1, step = S / size;
    for (let i = 0; i < S; i += size) for (let j = 0; j < half; j++) {
      const k = j * step, wr = cosT[k], wi = inv ? sinT[k] : -sinT[k];
      const a = i + j, b = a + half;
      const tr = bre[b] * wr - bim[b] * wi, ti = bre[b] * wi + bim[b] * wr;
      bre[b] = bre[a] - tr; bim[b] = bim[a] - ti; bre[a] += tr; bim[a] += ti;
    }
  }
  for (let i = 0; i < S; i++) { re[off + i * stride] = bre[i]; im[off + i * stride] = bim[i]; }
}
function fft2(re, im, inv) {
  for (let y = 0; y < S; y++) fft1(re, im, y * S, 1, inv);
  for (let x = 0; x < S; x++) fft1(re, im, x, S, inv);
}
// gray: Uint8Array 256×256 (recorte del ocular). Toma el cuadrado central inscrito al círculo.
function spectrum(gray, N) {
  N = N || 256;
  const side = N * 0.70, o = (N - side) / 2, sc = side / S;
  const re = new Float64Array(S * S), im = new Float64Array(S * S);
  let m = 0;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const px = o + (x + 0.5) * sc - 0.5, py = o + (y + 0.5) * sc - 0.5, x0 = px | 0, y0 = py | 0, tx = px - x0, ty = py - y0, i = y0 * N + x0;
    const v = (gray[i] * (1 - tx) + gray[i + 1] * tx) * (1 - ty) + (gray[i + N] * (1 - tx) + gray[i + N + 1] * tx) * ty;
    re[y * S + x] = v; m += v;
  }
  m /= S * S;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) re[y * S + x] = (re[y * S + x] - m) * hann[x] * hann[y];
  fft2(re, im, false);
  return { re, im, unit: sc };   // unit: px de cámara (N) por px de esta grilla
}
// desplazamiento del contenido de B respecto de A (en px de cámara N): B(x) ≈ A(x - d)
function shift(A, B) {
  const re = new Float64Array(S * S), im = new Float64Array(S * S);
  for (let i = 0; i < S * S; i++) {
    const r = B.re[i] * A.re[i] + B.im[i] * A.im[i], q = B.im[i] * A.re[i] - B.re[i] * A.im[i];
    const mg = Math.hypot(r, q) + 1e-9; re[i] = r / mg; im[i] = q / mg;
  }
  fft2(re, im, true);
  let bi = 0, bv = -1e9; for (let i = 0; i < S * S; i++) if (re[i] > bv) { bv = re[i]; bi = i; }
  const px = bi % S, py = (bi / S) | 0;
  const at = (x, y) => re[((y + S) % S) * S + ((x + S) % S)];
  const sub = (l, c, r) => { const d = l - 2 * c + r; return d < 0 ? 0.5 * (l - r) / d : 0; };
  let dx = px + sub(at(px - 1, py), bv, at(px + 1, py)), dy = py + sub(at(px, py - 1), bv, at(px, py + 1));
  if (dx > S / 2) dx -= S; if (dy > S / 2) dy -= S;
  return { dx: dx * A.unit, dy: dy * A.unit, peak: bv / (S * S) };
}
const API = { spectrum, shift };
if (typeof module !== 'undefined') module.exports = API; else G.OcularPC = API;
})(this);
