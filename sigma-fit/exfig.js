// Sigma Fit · monitos de ejercicios en un solo estilo.
// Cada ejercicio se describe con ángulos (torso, muslo, pierna, brazo, antebrazo) en dos posturas,
// y el motor calcula las articulaciones y anima el recorrido en arco entre ambas.
(function () {
  const LT = 30, LTH = 22, LSH = 22, LUA = 16, LFA = 15, R = Math.PI / 180;
  const v = (a, l, up) => [Math.sin(a * R) * l, (up ? -1 : 1) * Math.cos(a * R) * l];
  const add = (p, q) => [p[0] + q[0], p[1] + q[1]];
  const r1 = (n) => Math.round(n * 10) / 10;
  // --- vista lateral (mirando a la derecha) ---
  function side(p) {
    let H = [p.x ?? 50, p.y ?? 50];
    const N = add(H, v(p.t || 0, LT, true));
    const K = add(H, v(p.th || 0, LTH)), F = add(K, v(p.sh || 0, LSH));
    const K2 = add(H, v(p.th2 ?? p.th ?? 0, LTH)), F2 = add(K2, v(p.sh2 ?? p.sh ?? 0, LSH));
    const E = add(N, v(p.ua || 0, LUA)), W = add(E, v(p.fa || 0, LFA));
    const E2 = add(N, v(p.ua2 ?? p.ua ?? 0, LUA)), W2 = add(E2, v(p.fa2 ?? p.fa ?? 0, LFA));
    let dy = 0, dx = 0;
    if (p.g) dy = 92 - Math.max(F[1], F2[1]);
    if (p.gx != null) dx = p.gx - F[0];
    const S = (q) => [r1(q[0] + dx), r1(q[1] + dy)];
    const P = { H: S(H), N: S(N), K: S(K), F: S(F), K2: S(K2), F2: S(F2), E: S(E), W: S(W), E2: S(E2), W2: S(W2) };
    const d = Math.hypot(N[0] - H[0], N[1] - H[1]) || 1;
    P.h = [r1(P.N[0] + (N[0] - H[0]) / d * 10), r1(P.N[1] + (N[1] - H[1]) / d * 10)];
    P.L = { arm2: [P.N, P.E2, P.W2], leg2: [P.H, P.K2, P.F2], leg: [P.H, P.K, P.F], torso: [P.H, P.N], arm: [P.N, P.E, P.W] };
    return P;
  }
  // --- vista de frente ---
  function front(p) {
    const hy = p.y ?? 52, N = [50, hy - 28], H = [50, hy];
    const shL = [42, N[1] + 2], shR = [58, N[1] + 2];
    const aL = p.arm || 0, eL = aL + (p.el || 0);
    const EL = add(shL, [-Math.sin(aL * R) * LUA, Math.cos(aL * R) * LUA]), WL = add(EL, [-Math.sin(eL * R) * LFA, Math.cos(eL * R) * LFA]);
    const ER = add(shR, [Math.sin(aL * R) * LUA, Math.cos(aL * R) * LUA]), WR = add(ER, [Math.sin(eL * R) * LFA, Math.cos(eL * R) * LFA]);
    const lg = p.leg || 0, kn = p.kn || 0;
    const hL = [46, hy], hR = [54, hy];
    const KL = add(hL, [-Math.sin(lg * R) * LTH, Math.cos(lg * R) * LTH * (1 - kn)]), FL = add(KL, [-Math.sin(lg * R) * LSH, Math.cos(lg * R) * LSH]);
    const KR = add(hR, [Math.sin(lg * R) * LTH, Math.cos(lg * R) * LTH * (1 - kn)]), FR = add(KR, [Math.sin(lg * R) * LSH, Math.cos(lg * R) * LSH]);
    const dy = 92 - Math.max(FL[1], FR[1]);
    const S = (q) => [r1(q[0]), r1(q[1] + dy)];
    const P = { W: S(WL), W2: S(WR), h: [50, r1(N[1] - 10 + dy)] };
    P.L = { torso: [S(H), S(N), S(shL), S(shR)], arm: [S(shL), S(EL), S(WL)], arm2: [S(shR), S(ER), S(WR)], leg: [S(hL), S(KL), S(FL)], leg2: [S(hR), S(KR), S(FR)], hips: [S(hL), S(hR)] };
    return P;
  }
  const norm = (p, front) => { const o = { ...p }; if (front) { ['arm', 'el', 'leg', 'kn'].forEach((k) => { o[k] = o[k] ?? 0; }); o.y = o.y ?? 52; return o; }
    ['t', 'th', 'sh', 'ua', 'fa'].forEach((k) => { o[k] = o[k] ?? 0; }); o.th2 = o.th2 ?? o.th; o.sh2 = o.sh2 ?? o.sh; o.ua2 = o.ua2 ?? o.ua; o.fa2 = o.fa2 ?? o.fa; o.x = o.x ?? 50; o.y = o.y ?? 50; return o; };
  const lerp = (a, b, k) => { const o = {}; for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) { const x = a[key], y = b[key]; o[key] = typeof x === 'number' && typeof y === 'number' ? x + (y - x) * k : (k < .5 ? x : y) ?? x ?? y; } return o; };
  const D = (pts) => pts.map((q, i) => (i ? 'L' : 'M') + q[0] + ' ' + q[1]).join(' ');
  const KT = '0;.13;.27;.4;.5;.63;.77;.9;1';
  const an = (attr, vals) => vals.every((x) => x === vals[0]) ? '' : `<animate attributeName="${attr}" values="${[vals[0], vals[1], vals[2], vals[3], vals[3], vals[2], vals[1], vals[0], vals[0]].join(';')}" keyTimes="${KT}" dur="2.8s" repeatCount="indefinite"/>`;
  const TOOL = { bar: 8.5, db: 4.6, kb: 5.6, hnd: 3, pl: 0 };

  // --- piezas fijas (banca, máquinas) ---
  const bench = (x1, x2, y) => `M${x1} ${y} H${x2} M${x1 + 6} ${y} V92 M${x2 - 6} ${y} V92`;
  const seat = (x, y, back) => `M${x - 12} ${y} H${x + 14} M${x} ${y} V92 M${x - 8} 92 H${x + 8}` + (back ? ` M${x - 12} ${y} L${x - 15 + back} ${y - 34}` : '');

  // --- catálogo: bases ---
  const ST = { x: 50, g: 1 };                                   // de pie
  const LY = { x: 40, y: 58, t: 90, th: -35, sh: -5 };           // acostado en banca
  const SE = { x: 46, y: 66, t: -4, th: 90, sh: 0 };             // sentado
  const BO = (t) => ({ x: 50, g: 1, t, th: 16, sh: -10 });       // inclinado hacia adelante
  const PL = { x: 46, y: 75, t: 76, th: -76, sh: -76 };          // plancha / flexión
  const X = {};
  const def = (ids, o) => ids.split(' ').forEach((id) => { X[id] = o; });
  // pecho
  def('press-banca press-cerrado', { eq: [bench(22, 82, 62)], tool: 'bar', hi: ['arm'], a: { ...LY, ua: 180, fa: 180 }, b: { ...LY, ua: -25, fa: 165 } });
  def('press-mancuernas', { eq: [bench(22, 82, 62)], tool: 'db', hi: ['arm'], a: { ...LY, ua: 180, fa: 180 }, b: { ...LY, ua: -25, fa: 165 } });
  def('press-inclinado-mancuernas', { eq: ['M18 66 H44 L72 40 M24 66 V92 M38 66 V92'], tool: 'db', hi: ['arm'], a: { ...LY, x: 40, y: 62, t: 48, ua: 165, fa: 165 }, b: { ...LY, x: 40, y: 62, t: 48, ua: -15, fa: 150 } });
  def('press-inclinado-barra', { ...X['press-inclinado-mancuernas'], tool: 'bar' });
  def('press-declinado', { eq: ['M20 54 L80 66 M28 56 V92 M72 64 V92'], tool: 'bar', hi: ['arm'], a: { x: 40, y: 56, t: 105, th: 40, sh: -20, ua: 190, fa: 190 }, b: { x: 40, y: 56, t: 105, th: 40, sh: -20, ua: -10, fa: 175 } });
  def('press-maquina-pecho press-inclinado-maquina', { eq: [seat(44, 68, 6), 'M84 10 V60'], tool: 'hnd', hi: ['arm'], a: { ...SE, x: 44, y: 66, ua: 40, fa: 120 }, b: { ...SE, x: 44, y: 66, ua: 88, fa: 92 } });
  def('aperturas', { eq: [bench(22, 82, 62)], tool: 'db', hi: ['arm'], a: { ...LY, ua: 180, fa: 175 }, b: { ...LY, ua: 265, fa: 240 } });
  def('pec-deck cruce-poleas cruce-poleas-bajo', { front: 1, tool: 'hnd', hi: ['arm', 'arm2'], a: { arm: 80, el: 20 }, b: { arm: 70, el: 100 } });
  def('pullover-mancuerna', { eq: [bench(22, 82, 62)], tool: 'db', hi: ['arm', 'torso'], a: { ...LY, ua: 180, fa: 180 }, b: { ...LY, ua: 290, fa: 290 } });
  def('flexiones flexiones-inclinadas', { hi: ['arm', 'torso'], a: { ...PL, ua: 6, fa: -2 }, b: { ...PL, y: 83, t: 80, th: -80, sh: -80, ua: -55, fa: 15 } });
  def('flexiones-diamante', { ...X.flexiones, hi: ['arm'] });
  def('fondos', { eq: ['M60 46 H80 M70 46 V92'], hi: ['arm'], a: { x: 52, y: 52, t: 6, th: 20, sh: -30, ua: -8, fa: 0 }, b: { x: 52, y: 66, t: 18, th: 30, sh: -30, ua: -60, fa: 10 } });
  def('fondos-banco', { eq: ['M14 62 H36 M20 62 V92 M30 62 V92'], hi: ['arm'], a: { x: 40, y: 58, t: -4, th: 85, sh: 10, ua: -25, fa: -5 }, b: { x: 40, y: 70, t: 4, th: 80, sh: 15, ua: -75, fa: 5 } });
  // espalda
  def('dominadas dominadas-supinas dominadas-asistidas', { eq: ['M30 -6 H72'], hi: ['arm', 'torso'], a: { x: 50, y: 56, t: 0, th: 8, sh: -20, ua: 180, fa: 180 }, b: { x: 50, y: 40, t: -6, th: 10, sh: -25, ua: 160, fa: 205 } });
  def('jalon-pecho jalon-cerrado jalon-supino', { eq: [seat(46, 70), 'M58 56 H68 M48 -10 V-6'], cab: [48, -6], tool: 'hnd', hi: ['arm', 'torso'], a: { ...SE, x: 46, y: 66, ua: 170, fa: 180 }, b: { ...SE, x: 46, y: 66, t: -10, ua: 40, fa: 190 } });
  def('remo-barra remo-t', { tool: 'bar', hi: ['arm', 'torso'], a: { ...BO(62), ua: 62, fa: 62 }, b: { ...BO(62), ua: -10, fa: 60 } });
  def('remo-mancuerna remo-pie-mancuernas', { ...X['remo-barra'], tool: 'db' });
  def('remo-banco-inclinado', { eq: ['M30 80 L70 48 M36 80 V92 M62 56 V92'], tool: 'db', hi: ['arm', 'torso'], a: { x: 42, y: 70, t: 52, th: 10, sh: -10, ua: 52, fa: 52 }, b: { x: 42, y: 70, t: 52, th: 10, sh: -10, ua: -30, fa: 55 } });
  def('remo-sentado remo-maquina', { eq: ['M20 76 H56 M28 76 V92 M80 60 V84'], cab: [80, 62], tool: 'hnd', hi: ['arm', 'torso'], a: { x: 32, y: 74, t: 18, th: 92, sh: 70, ua: 92, fa: 92 }, b: { x: 32, y: 74, t: -6, th: 92, sh: 70, ua: 10, fa: 92 } });
  def('peso-muerto', { tool: 'bar', hi: ['torso', 'leg'], a: { x: 50, g: 1, t: 58, th: 60, sh: -20, ua: 0, fa: 0 }, b: { ...ST, ua: 0, fa: 0 } });
  def('peso-muerto-sumo', { ...X['peso-muerto'], a: { x: 50, g: 1, t: 40, th: 70, sh: -10, ua: 0, fa: 0 } });
  def('peso-muerto-rumano', { tool: 'bar', hi: ['leg', 'torso'], a: { ...ST, ua: 0, fa: 0 }, b: { x: 50, g: 1, t: 72, th: 12, sh: -6, ua: 0, fa: 0 } });
  def('peso-muerto-rumano-mancuernas', { ...X['peso-muerto-rumano'], tool: 'db' });
  def('buenos-dias', { tool: 'bar', hi: ['leg', 'torso'], a: { ...ST, ua: -150, fa: 30 }, b: { x: 50, g: 1, t: 72, th: 10, sh: -6, ua: -80, fa: 100 } });
  def('pullover-polea', { cab: [92, -8], tool: 'hnd', hi: ['arm', 'torso'], a: { ...BO(20), ua: 160, fa: 160 }, b: { ...BO(20), ua: 10, fa: 10 } });
  def('remo-invertido', { eq: ['M60 21 H92 M86 21 V92'], hi: ['arm', 'torso'], a: { x: 44, y: 70, t: 60, th: -59, sh: -59, ua: 180, fa: 180 }, b: { x: 50, y: 62, t: 56, th: -56, sh: -56, ua: -140, fa: 150 } });
  def('hiperextensiones', { eq: ['M32 68 L48 54 M14 82 L24 90 M40 62 V92'], hi: ['torso'], a: { x: 40, y: 62, t: 168, th: -43, sh: -43, ua: 0, fa: 0 }, b: { x: 40, y: 62, t: 47, th: -43, sh: -43, ua: 70, fa: 150 } });
  def('encogimientos', { tool: 'db', hi: ['torso'], a: { ...ST, ua: 0, fa: 0 }, b: { ...ST, y: 46, ua: 0, fa: 0 } });
  // piernas
  def('sentadilla sentadilla-smith', { tool: 'bar', hi: ['leg'], a: { ...ST, ua: -150, fa: 30 }, b: { x: 50, g: 1, t: 38, th: 84, sh: -22, ua: -110, fa: 70 } });
  def('sentadilla-frontal', { tool: 'bar', hi: ['leg'], a: { ...ST, ua: 70, fa: 160 }, b: { x: 50, g: 1, t: 22, th: 86, sh: -24, ua: 70, fa: 160 } });
  def('sentadilla-goblet sentadilla-sumo', { tool: 'kb', hi: ['leg'], a: { ...ST, ua: 20, fa: 160 }, b: { x: 50, g: 1, t: 26, th: 86, sh: -24, ua: 40, fa: 175 } });
  def('sentadilla-mancuernas', { tool: 'db', hi: ['leg'], a: { ...ST, ua: 0, fa: 0 }, b: { x: 50, g: 1, t: 30, th: 84, sh: -22, ua: 6, fa: 6 } });
  def('sentadilla-libre', { hi: ['leg'], a: { ...ST, ua: 0, fa: 0 }, b: { x: 50, g: 1, t: 30, th: 86, sh: -22, ua: 90, fa: 90 } });
  def('sentadilla-hack', { eq: ['M14 92 L46 18'], tool: 'pl', hi: ['leg'], a: { ...ST, x: 44, t: -18, ua: -20, fa: 150 }, b: { x: 44, g: 1, t: -8, th: 80, sh: -28, ua: -20, fa: 150 } });
  def('sentadilla-pared', { still: 1, eq: ['M30 0 V92'], hi: ['leg'], a: { x: 38, y: 62, t: 0, th: 90, sh: 0, ua: 0, fa: 10, gx: 60 }, b: { x: 38, y: 62, t: 0, th: 90, sh: 0, ua: 0, fa: 10, gx: 60 } });
  def('zancadas zancadas-caminando zancadas-atras', { tool: 'db', hi: ['leg', 'leg2'], a: { ...ST, th: 8, th2: -8, sh2: -8, ua: 0, fa: 0 }, b: { x: 50, g: 1, t: 2, th: 72, sh: -4, th2: -30, sh2: -90, ua: 2, fa: 2 } });
  def('bulgara', { eq: ['M6 62 H26 M10 62 V92 M22 62 V92'], tool: 'db', hi: ['leg'], a: { x: 46, y: 46, t: 4, th: 4, sh: 0, th2: -40, sh2: -100, ua: 0, fa: 0 }, b: { x: 46, y: 62, t: 14, th: 70, sh: -6, th2: -10, sh2: -90, ua: 4, fa: 4 } });
  def('step-up', { eq: ['M52 70 H86 V92'], tool: 'db', hi: ['leg'], a: { x: 40, g: 1, t: 10, th: 70, sh: -6, ua: 0, fa: 0 }, b: { x: 62, y: 26, t: 0, th: 0, sh: 0, th2: -20, sh2: 30, ua: 0, fa: 0 } });
  def('prensa', { eq: ['M10 50 L36 78 M36 78 H50 M30 82 L96 16 M36 78 V92'], hi: ['leg'], a: { x: 36, y: 72, t: -45, th: 160, sh: 75, ua: 150, fa: 220 }, b: { x: 36, y: 72, t: -45, th: 135, sh: 135, ua: 150, fa: 220 } });
  def('extension-cuadriceps', { eq: [seat(46, 68, 4)], tool: 'pad', hi: ['leg'], a: { x: 44, y: 64, t: -6, th: 90, sh: 8, ua: 15, fa: 40 }, b: { x: 44, y: 64, t: -6, th: 90, sh: 88, ua: 15, fa: 40 } });
  def('curl-femoral', { eq: ['M14 70 H76 M20 70 V92 M70 70 V92'], hi: ['leg'], a: { x: 46, y: 64, t: 90, th: -90, sh: -90, ua: 150, fa: 150 }, b: { x: 46, y: 64, t: 90, th: -90, sh: 10, ua: 150, fa: 150 } });
  def('curl-femoral-sentado', { eq: [seat(46, 68, 4)], hi: ['leg'], a: { x: 44, y: 64, t: -6, th: 90, sh: 90, ua: 15, fa: 40 }, b: { x: 44, y: 64, t: -6, th: 90, sh: -10, ua: 15, fa: 40 } });
  def('pantorrillas', { eq: ['M44 92 H70 V88 H44'], hi: ['leg'], a: { ...ST, ua: 0, fa: 0 }, b: { ...ST, y: 44, g: 0, ua: 0, fa: 0, x: 50 } });
  def('pantorrillas-sentado', { eq: [seat(44, 68)], hi: ['leg'], a: { x: 44, y: 64, t: 0, th: 90, sh: 0, ua: 60, fa: 120 }, b: { x: 44, y: 60, t: 0, th: 86, sh: 0, ua: 60, fa: 120 } });
  def('salto-cajon', { eq: ['M60 68 H92 V92'], hi: ['leg'], a: { x: 36, g: 1, t: 30, th: 80, sh: -20, ua: -40, fa: -40 }, b: { x: 72, y: 30, t: 0, th: 0, sh: 0, ua: 100, fa: 100 } });
  def('aduccion abduccion', { front: 1, eq: [], hi: ['leg', 'leg2'], a: { leg: 22, arm: 10 }, b: { leg: 4, arm: 10 } });
  def('abduccion', { ...X.aduccion, a: { leg: 4, arm: 10 }, b: { leg: 24, arm: 10 } });
  def('caminata-banda', { front: 1, hi: ['leg', 'leg2'], a: { leg: 6, kn: .08, arm: 20, el: 60 }, b: { leg: 18, kn: .08, arm: 20, el: 60 } });
  // glúteos
  def('hip-thrust hip-thrust-maquina', { eq: ['M6 61 H32 M12 61 V92 M28 61 V92'], tool: 'bar', hi: ['leg', 'torso'], a: { x: 48, y: 78, t: -62, th: 60, sh: -10, ua: 50, fa: 120 }, b: { x: 52, y: 56, t: -92, th: 90, sh: -2, ua: 100, fa: 100 } });
  def('puente-gluteo puente-una-pierna', { hi: ['leg', 'torso'], a: { x: 44, y: 86, t: -86, th: 50, sh: -14, ua: -100, fa: -100 }, b: { x: 44, y: 70, t: -114, th: 74, sh: -10, ua: -78, fa: -78 } });
  def('patada-gluteo patada-gluteo-maquina', { cab: [10, 90], hi: ['leg2'], tool: 'none', a: { x: 54, g: 1, t: 30, th: 0, sh: 0, th2: 10, sh2: -10, ua: 40, fa: 60 }, b: { x: 54, g: 1, t: 34, th: 0, sh: 0, th2: -50, sh2: -60, ua: 40, fa: 60 } });
  def('swing-kettlebell', { tool: 'kb', hi: ['leg', 'torso'], a: { x: 50, g: 1, t: 55, th: 40, sh: -16, ua: -20, fa: -30 }, b: { ...ST, ua: 90, fa: 90 } });
  // hombros
  def('press-militar press-militar-pie-mancuernas press-hombro-mancuernas press-arnold', { tool: 'bar', hi: ['arm'], a: { ...ST, ua: 60, fa: 170 }, b: { ...ST, ua: 175, fa: 180 } });
  ['press-militar-pie-mancuernas', 'press-hombro-mancuernas', 'press-arnold'].forEach((k) => { X[k] = { ...X['press-militar'], tool: 'db' }; });
  def('press-hombro-maquina', { eq: [seat(46, 68, 4)], tool: 'hnd', hi: ['arm'], a: { ...SE, ua: 50, fa: 170 }, b: { ...SE, ua: 172, fa: 180 } });
  def('press-landmine', { cab: [8, 92], tool: 'pl', hi: ['arm'], a: { ...ST, ua: 40, fa: 160 }, b: { ...ST, ua: 130, fa: 130 } });
  def('elevaciones-laterales laterales-polea', { front: 1, tool: 'db', hi: ['arm', 'arm2'], a: { arm: 12, el: 6 }, b: { arm: 86, el: 4 } });
  def('frontales', { tool: 'db', hi: ['arm'], a: { ...ST, ua: 5, fa: 5 }, b: { ...ST, ua: 92, fa: 92 } });
  def('pajaros posterior-maquina', { front: 1, tool: 'db', hi: ['arm', 'arm2'], a: { arm: 8, el: 10 }, b: { arm: 80, el: 0 } });
  def('face-pull', { cab: [96, 22], tool: 'hnd', hi: ['arm'], a: { ...ST, ua: 105, fa: 100 }, b: { ...ST, ua: 100, fa: 215 } });
  def('remo-menton', { tool: 'bar', hi: ['arm'], a: { ...ST, ua: 0, fa: 0 }, b: { ...ST, ua: -110, fa: 130 } });
  def('pike-pushup', { hi: ['arm'], a: { x: 50, y: 52, t: 140, th: -40, sh: -40, ua: 140, fa: 140 }, b: { x: 50, y: 52, t: 140, th: -40, sh: -40, ua: 80, fa: 160 } });
  // bíceps
  def('curl-barra curl-barra-z', { tool: 'bar', hi: ['arm'], a: { ...ST, ua: 4, fa: 6 }, b: { ...ST, ua: 12, fa: 160 } });
  def('curl-mancuernas curl-alterno curl-martillo', { tool: 'db', hi: ['arm'], a: { ...ST, ua: 4, fa: 6 }, b: { ...ST, ua: 12, fa: 160 } });
  def('curl-polea curl-cuerda', { cab: [72, 92], tool: 'hnd', hi: ['arm'], a: { ...ST, ua: 4, fa: 10 }, b: { ...ST, ua: 12, fa: 160 } });
  def('curl-predicador', { eq: ['M52 50 L66 66 M60 66 V92', seat(42, 70)], tool: 'bar', hi: ['arm'], a: { x: 42, y: 66, t: 10, th: 90, sh: 0, ua: 40, fa: 60 }, b: { x: 42, y: 66, t: 10, th: 90, sh: 0, ua: 40, fa: 175 } });
  def('curl-concentrado', { eq: [seat(42, 70)], tool: 'db', hi: ['arm'], a: { x: 42, y: 66, t: 40, th: 86, sh: 0, ua: 12, fa: 12 }, b: { x: 42, y: 66, t: 40, th: 86, sh: 0, ua: 12, fa: 150 } });
  def('curl-inclinado', { eq: ['M18 66 H44 L60 24 M24 66 V92 M38 66 V92'], tool: 'db', hi: ['arm'], a: { x: 42, y: 62, t: 20, th: 80, sh: 0, ua: -15, fa: -15 }, b: { x: 42, y: 62, t: 20, th: 80, sh: 0, ua: -15, fa: 140 } });
  // tríceps
  def('extension-triceps-polea extension-cuerda extension-una-mano', { cab: [64, -10], tool: 'hnd', hi: ['arm'], a: { ...ST, t: 8, ua: 6, fa: 150 }, b: { ...ST, t: 8, ua: 6, fa: 8 } });
  def('press-frances frances-mancuernas', { eq: [bench(22, 82, 62)], tool: 'bar', hi: ['arm'], a: { ...LY, ua: 170, fa: 170 }, b: { ...LY, ua: 170, fa: 300 } });
  X['frances-mancuernas'] = { ...X['press-frances'], tool: 'db' };
  def('extension-sobre-cabeza', { tool: 'db', hi: ['arm'], a: { ...ST, ua: 175, fa: 175 }, b: { ...ST, ua: 170, fa: 330 } });
  def('patada-triceps', { tool: 'db', hi: ['arm'], a: { ...BO(64), ua: -30, fa: 50 }, b: { ...BO(64), ua: -30, fa: -60 } });
  // core
  def('plancha', { still: 1, hi: ['torso'], a: { ...PL, y: 80, t: 78, th: -78, sh: -78, ua: 0, fa: 90 }, b: { ...PL, y: 80, t: 78, th: -78, sh: -78, ua: 0, fa: 90 } });
  def('plancha-lateral', { still: 1, front: 0, hi: ['torso'], a: { ...PL, y: 80, t: 76, th: -78, sh: -78, ua: 0, fa: 90, ua2: 170, fa2: 170 }, b: { ...PL, y: 80, t: 76, th: -78, sh: -78, ua: 0, fa: 90, ua2: 170, fa2: 170 } });
  def('hollow', { still: 1, hi: ['torso'], a: { x: 50, y: 86, t: 74, th: -76, sh: -82, ua: 200, fa: 200 }, b: { x: 50, y: 86, t: 74, th: -76, sh: -82, ua: 200, fa: 200 } });
  def('crunch abdominales-bicicleta', { hi: ['torso'], a: { x: 44, y: 88, t: 86, th: -40, sh: -150, ua: 210, fa: 330 }, b: { x: 44, y: 88, t: 50, th: -40, sh: -150, ua: 170, fa: 300 } });
  def('crunch-polea', { cab: [66, -10], tool: 'hnd', hi: ['torso'], a: { x: 44, y: 70, t: 8, th: 0, sh: -90, ua: 150, fa: 205 }, b: { x: 44, y: 70, t: 62, th: 0, sh: -90, ua: 110, fa: 200 } });
  def('elevacion-piernas', { eq: ['M30 -6 H72'], hi: ['leg', 'torso'], a: { x: 50, y: 56, t: 0, th: 2, sh: 0, ua: 180, fa: 180 }, b: { x: 50, y: 56, t: -6, th: 90, sh: 90, ua: 176, fa: 180 } });
  def('elevacion-piernas-suelo dead-bug', { hi: ['leg', 'torso'], a: { x: 50, y: 88, t: 90, th: -88, sh: -88, ua: 190, fa: 190 }, b: { x: 50, y: 88, t: 90, th: -180, sh: -180, ua: 190, fa: 190 } });
  def('rueda-abdominal', { tool: 'kb', hi: ['torso'], a: { x: 40, y: 72, t: 40, th: -60, sh: 0, ua: 20, fa: 20 }, b: { x: 44, y: 80, t: 76, th: -70, sh: 0, ua: 120, fa: 120 } });
  def('pallof', { cab: [-4, 40], tool: 'hnd', hi: ['torso'], a: { ...ST, ua: 60, fa: 170 }, b: { ...ST, ua: 92, fa: 92 } });
  def('lenador', { cab: [94, -8], tool: 'hnd', hi: ['torso'], a: { ...ST, t: -10, ua: 160, fa: 160 }, b: { x: 50, g: 1, t: 34, th: 30, sh: -10, ua: 40, fa: 40 } });
  def('giros-rusos', { tool: 'kb', hi: ['torso'], a: { x: 44, y: 86, t: -40, th: 60, sh: 140, ua: 60, fa: 110 }, b: { x: 44, y: 86, t: -40, th: 60, sh: 140, ua: 20, fa: 60 } });
  def('escaladores', { hi: ['leg', 'leg2'], a: { ...PL, y: 72, t: 66, ua: 0, fa: 0, th: -10, sh: -80, th2: -76, sh2: -76 }, b: { ...PL, y: 72, t: 66, ua: 0, fa: 0, th: -76, sh: -76, th2: -10, sh2: -80 } });
  // cardio
  def('caminadora trote caminata-inclinada', { eq: ['M10 92 H86 M80 92 L86 40'], hi: ['leg', 'leg2'], a: { ...ST, x: 46, t: 6, th: 26, sh: 0, th2: -22, sh2: -40, ua: -30, fa: 30, ua2: 30, fa2: 90 }, b: { ...ST, x: 46, t: 6, th: -22, sh: -40, th2: 26, sh2: 0, ua: 30, fa: 90, ua2: -30, fa2: 30 } });
  def('bicicleta bici-aire', { eq: [seat(42, 58), 'M70 30 V62'], hi: ['leg', 'leg2'], a: { x: 42, y: 54, t: 26, th: 70, sh: -14, th2: 120, sh2: 20, ua: 70, fa: 70 }, b: { x: 42, y: 54, t: 26, th: 120, sh: 20, th2: 70, sh2: -14, ua: 70, fa: 70 } });
  def('eliptica escaladora', { eq: ['M30 92 H76 M74 92 L80 30'], hi: ['leg', 'leg2'], a: { x: 48, y: 42, t: 4, th: 30, sh: -10, th2: -6, sh2: -6, ua: 50, fa: 120 }, b: { x: 48, y: 42, t: 4, th: -6, sh: -6, th2: 30, sh2: -10, ua: 50, fa: 120 } });
  def('remo-ergometro', { eq: ['M6 84 H92 M88 60 V84'], cab: [88, 62], tool: 'hnd', hi: ['leg', 'arm'], a: { x: 30, y: 80, t: 26, th: 140, sh: 40, ua: 80, fa: 80 }, b: { x: 30, y: 80, t: -24, th: 96, sh: 96, ua: -6, fa: 100 } });
  def('cuerda saltos-tijera', { front: 1, hi: ['leg', 'leg2'], a: { leg: 3, arm: 24, el: 40 }, b: { leg: 3, arm: 26, el: 50, y: 44 } });
  def('saltos-tijera', { front: 1, hi: ['leg', 'leg2', 'arm', 'arm2'], a: { leg: 3, arm: 10, el: 0 }, b: { leg: 18, arm: 160, el: 0 } });
  def('cuerdas-batalla', { cab: [96, 88], tool: 'hnd', hi: ['arm'], a: { x: 46, g: 1, t: 20, th: 40, sh: -16, ua: 60, fa: 110 }, b: { x: 46, g: 1, t: 20, th: 40, sh: -16, ua: 30, fa: 50 } });
  def('burpees', { hi: ['leg', 'torso'], a: { ...ST, ua: 170, fa: 170 }, b: { ...PL, ua: 6, fa: -2 } });
  def('salto-cajon', X['salto-cajon']);
  def('pallof', X.pallof);

  function svg(id, o = {}) {
    const f = X[id]; if (!f) return '';
    const mk = f.front ? front : side;
    const kk = f.still ? 0 : (o.pose === 'a' ? 0 : 1);
    const steps = (o.still || f.still) ? [kk, kk, kk, kk] : [0, 1 / 3, 2 / 3, 1];
    const A0 = norm(f.a, f.front), B0 = norm(f.b, f.front);
    const poses = steps.map((k) => mk(lerp(A0, B0, k)));
    const P0 = poses[(o.still || f.still) ? 0 : (o.pose === 'a' ? 0 : 3)];
    const order = ['arm2', 'leg2', 'hips', 'leg', 'torso', 'arm'];
    const hi = f.hi || [];
    const anim = o.still || f.still ? (k) => '' : (attr, fn) => an(attr, poses.map(fn));
    let s = '';
    (f.eq || []).forEach((d) => { s += `<path class="fx-eq" d="${d}"/>`; });
    if (f.cab) s += `<path class="fx-cab" d="${D([f.cab, P0.W])}">${anim('d', (P) => D([f.cab, P.W]))}</path>`;
    order.forEach((k) => { if (!P0.L[k]) return; const far = k === 'arm2' || k === 'leg2';
      s += `<path class="${hi.includes(k) ? 'fx-hi' : 'fx-b'}${k === 'torso' ? ' fx-t' : ''}${far && !f.front ? ' fx-far' : ''}" d="${D(P0.L[k])}">${anim('d', (P) => D(P.L[k]))}</path>`; });
    s += `<circle class="fx-head" cx="${P0.h[0]}" cy="${P0.h[1]}" r="7.5">${anim('cx', (P) => P.h[0])}${anim('cy', (P) => P.h[1])}</circle>`;
    const tr = TOOL[f.tool];
    const tool = (key) => { if (!tr) return ''; return `<circle class="fx-tool" cx="${P0[key][0]}" cy="${P0[key][1]}" r="${tr}">${anim('cx', (P) => P[key][0])}${anim('cy', (P) => P[key][1])}</circle>`; };
    if (f.tool === 'pad') s += `<circle class="fx-tool" cx="${P0.L.leg[2][0]}" cy="${P0.L.leg[2][1]}" r="4.5">${anim('cx', (P) => P.L.leg[2][0])}${anim('cy', (P) => P.L.leg[2][1])}</circle>`;
    else if (tr) { s += tool('W'); if (f.front || f.tool === 'db') s += tool('W2'); }
    return `<svg class="fx ${o.cls || ''}" viewBox="-6 -16 112 112" role="img" aria-label="${o.label || ''}"><path class="fx-floor" d="M-6 92 H106"/>${s}</svg>`;
  }
  window.SIGMA_FIG = { has: (id) => !!X[id], svg, ids: Object.keys(X) };
})();
