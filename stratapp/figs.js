// StratApp — ilustraciones propias en SVG, con la tinta y el color de cada categoría (var(--cat)). Sin fondos.
window.STRAT = window.STRAT || {};
(() => {
  const S = (vb, body, label) => `<svg viewBox="${vb}" role="img" aria-label="${label}">${body}</svg>`;
  const T = (x, y, s, a = 'middle', cls = '') => `<text x="${x}" y="${y}" text-anchor="${a}" class="${cls}">${s}</text>`;
  const arrowDef = '<defs><marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="fill-ink"/></marker></defs>';
  const F = {};

  // ---------- ÍGNEA ----------
  F.qapf = () => {
    const P = (q, r) => { const y = 262 - q * 240, xl = 20 + q * 140, xr = 300 - q * 140; return [xl + r * (xr - xl), y]; };
    const H = (q) => { const [a, y] = P(q, 0), [b] = P(q, 1); return `<path d="M${a} ${y}H${b}"/>`; };
    const R = (r, q1 = 0, q2 = 0.6) => { const [a, b] = P(q1, r), [c, d] = P(q2, r); return `<path d="M${a} ${b}L${c} ${d}"/>`; };
    const lab = (q, r, s) => { const [x, y] = P(q, r); return T(x, y + 3, s, 'middle', 'sm'); };
    return S('0 0 320 282', `<path d="M160 22L300 262H20Z" class="fill-soft"/>
      <g class="ln">${H(0.6)}${H(0.2)}${H(0.05)}${R(0.1)}${R(0.35)}${R(0.65)}${R(0.9)}</g><path d="M160 22L300 262H20Z" class="ln2"/>
      ${T(160, 14, 'Q')}${T(10, 276, 'A', 'start')}${T(310, 276, 'P', 'end')}
      ${lab(0.78, 0.5, 'Qz > 60 %')}
      ${lab(0.4, 0.0, 'GA')}${lab(0.4, 0.22, 'SG')}${lab(0.4, 0.5, 'MG')}${lab(0.4, 0.78, 'GD')}${lab(0.4, 0.95, 'TO')}
      ${lab(0.12, 0.22, 'QS')}${lab(0.12, 0.5, 'QM')}${lab(0.12, 0.78, 'QMD')}${lab(0.12, 0.95, 'QD')}
      ${T(98, 256, 'S', 'middle', 'sm')}${T(160, 256, 'M', 'middle', 'sm')}${T(222, 256, 'MD', 'middle', 'sm')}${T(286, 256, 'D/G', 'middle', 'sm')}
`, 'Diagrama QAPF de rocas plutónicas')
      + `<p class="fig-leg">GA granito de feldespato alcalino · SG sienogranito · MG monzogranito · GD granodiorita · TO tonalita · QS cuarzosienita · QM cuarzomonzonita · QMD cuarzomonzodiorita · QD cuarzodiorita · S sienita · M monzonita · MD monzodiorita · D/G diorita o gabro.</p>`;
  };
  F.texturasIgneas = () => {
    const box = (x, t, inner) => `<g transform="translate(${x} 0)"><rect x="4" y="6" width="68" height="68" rx="6" class="ln2"/>${inner}${T(38, 90, t, 'middle', 'sm')}</g>`;
    const fan = '<path d="M10 14l14 4-3 13-13-2zM28 12l18 3-2 14-16-3zM50 10l16 6-4 14-14-4zM12 36l15-2 4 14-16 4zM34 34l14 2 2 15-15-1zM54 34l12-2 2 15-13 2zM10 58l14-1 2 12H10zM30 56l16 1v13H30zM52 55l14 1v14H52z" class="ln fill-cat2"/>';
    const por = '<rect x="5" y="7" width="66" height="66" rx="5" class="fill-dots"/><path d="M14 18l16 5-4 12-14-4zM44 40l18 3-3 14-16-4zM24 50l10 2-2 10-10-2zM50 14l8 2-1 9-8-2z" class="ln fill-cat"/>';
    const afa = '<rect x="5" y="7" width="66" height="66" rx="5" class="fill-dots"/>';
    const ves = '<rect x="5" y="7" width="66" height="66" rx="5" class="fill-dots"/><g class="ln fill-paper"><ellipse cx="22" cy="24" rx="6" ry="4"/><ellipse cx="48" cy="20" rx="4" ry="3"/><ellipse cx="56" cy="46" rx="7" ry="5"/><ellipse cx="26" cy="52" rx="5" ry="4"/><ellipse cx="40" cy="38" rx="3" ry="2"/><ellipse cx="18" cy="64" rx="3" ry="2"/></g>';
    return S('0 0 320 96', box(0, 'Fanerítica', fan) + box(80, 'Porfídica', por) + box(160, 'Afanítica', afa) + box(240, 'Vesicular', ves), 'Texturas ígneas');
  };
  F.cuerpos = () => S('0 0 320 190', `
    <path d="M0 70 Q80 64 160 70 T320 68" class="ln"/><path d="M0 92 Q80 86 160 92 T320 90" class="ln faint"/><path d="M0 114 Q80 108 160 114 T320 112" class="ln faint"/>
    <path d="M30 190 C40 140 70 128 110 130 C150 128 175 150 182 190 Z" class="ln fill-cat"/>
    <path d="M220 190 C222 160 236 150 250 150 C264 150 276 162 278 190Z" class="ln fill-cat"/>
    <path d="M247 150 L254 66 L262 66 L256 150" class="ln fill-cat"/>
    <path d="M254 66 L240 46 L276 46 L262 66" class="ln fill-cat"/><path d="M276 46 Q300 54 320 56" class="ln fill-none"/>
    <path d="M120 130 L128 92 L210 91 L210 97 L134 98 L126 130" class="ln fill-cat"/>
    <path d="M170 92 Q190 72 214 92" class="ln fill-cat"/>
    <path d="M70 130 L64 40 L70 40 L78 130" class="ln fill-cat"/>
    ${T(104, 170, 'Batolito')}${T(250, 182, 'Stock', 'middle', 'sm')}${T(268, 40, 'Domo / colada', 'middle', 'sm')}${T(140, 108, 'Filón manto', 'start', 'sm')}${T(196, 66, 'Lacolito', 'middle', 'sm')}${T(58, 34, 'Dique', 'middle', 'sm')}`, 'Formas de cuerpos ígneos');

  // ---------- SEDIMENTARIA ----------
  F.wentworth = () => {
    const cls = [['Arcilla', 1], ['Limo', 0.9], ['Arena', 1.3], ['Gránulo', 1.05], ['Guijarro', 1.15], ['Bolón', 0.95], ['Bloque', 1]];
    let x = 10; const tot = cls.reduce((s, c) => s + c[1], 0), W = 300;
    const segs = cls.map(([n, w], i) => { const ww = (w / tot) * W, out = `<rect x="${x}" y="30" width="${ww}" height="26" class="ln fill-cat" style="fill-opacity:${0.12 + i * 0.11}"/>${T(x + ww / 2, 47, n, 'middle', 'xs b')}`; x += ww; return out; });
    let x2 = 10; const marks = ['', '3,9 µm', '62,5 µm', '2 mm', '4 mm', '64 mm', '256 mm'].map((m, i) => { const xx = x2; x2 += (cls[i][1] / tot) * W; return m ? `<path d="M${xx} 56v6" class="ln"/>${T(xx, 74, m, 'middle', 'xs')}` : ''; });
    return S('0 0 320 86', `${T(10, 20, 'Fino', 'start', 'xs')}${T(310, 20, 'Grueso', 'end', 'xs')}${segs.join('')}${marks.join('')}`, 'Escala de Wentworth');
  };
  F.seleccion = () => {
    const g = (cx, cy, r, ang) => ang ? `<path d="M${cx - r} ${cy}l${r * .7} ${-r}l${r * 1.2} ${r * .3}l${r * .2} ${r * .9}l${-r} ${r * .7}z" class="ln fill-cat"/>` : `<circle cx="${cx}" cy="${cy}" r="${r}" class="ln fill-cat"/>`;
    const good = [[14, 14], [34, 16], [54, 13], [16, 34], [36, 35], [56, 33], [15, 54], [35, 55], [55, 54]].map(([x, y]) => g(x + 6, y + 4, 8, false)).join('');
    const bad = [[16, 18, 12], [44, 14, 5], [58, 26, 7], [30, 44, 4], [50, 50, 11], [16, 56, 6], [36, 62, 3], [62, 64, 3], [28, 30, 3]].map(([x, y, r]) => g(x + 4, y + 2, r, false)).join('');
    const ang = [[18, 20, 8], [46, 18, 8], [22, 50, 8], [50, 50, 8]].map(([x, y, r]) => g(x, y, r, true)).join('');
    const rnd = [[18, 20, 8], [46, 18, 8], [22, 50, 8], [50, 50, 8]].map(([x, y, r]) => g(x + 2, y + 2, r, false)).join('');
    const pane = (x, t, inner) => `<g transform="translate(${x} 0)"><rect x="2" y="4" width="74" height="74" rx="6" class="ln2"/>${inner}${T(39, 94, t, 'middle', 'sm')}</g>`;
    return S('0 0 320 100', pane(0, 'Buena selección', good) + pane(80, 'Mala selección', bad) + pane(160, 'Angulosos', ang) + pane(240, 'Redondeados', rnd), 'Selección y redondez de granos');
  };
  F.estructurasSed = () => {
    const pane = (x, t, inner) => `<g transform="translate(${x} 0)"><rect x="2" y="4" width="74" height="74" rx="6" class="ln2"/>${inner}${T(39, 94, t, 'middle', 'sm')}</g>`;
    const cruz = '<path d="M6 30H74M6 62H74" class="ln"/><path d="M12 62C20 50 26 36 34 30M24 62C32 50 38 36 46 30M36 62C44 50 50 36 58 30M48 62C56 50 62 38 70 31" class="ln"/><path d="M8 48h12" class="ln faint"/>';
    const rip = '<path d="M6 46 l10 -10 l4 10 l10 -10 l4 10 l10 -10 l4 10 l10 -10 l4 10 l10-10" class="ln"/><path d="M6 66 q8-12 16 0 t16 0 t16 0 t16 0" class="ln"/>' + T(70, 30, 'corriente', 'end', 'xs') + T(70, 76, 'oleaje', 'end', 'xs');
    const grad = Array.from({ length: 30 }, (_, i) => { const y = 14 + (i % 6) * 10 + (i % 2) * 3, s = 1 + (5 - (i % 6)) * 0.8; return `<circle cx="${10 + Math.floor(i / 6) * 13 + (i % 3)}" cy="${y}" r="${s}" class="fill-ink"/>`; }).join('') + '<path d="M6 72H74M6 8H74" class="ln faint"/>';
    const grie = '<path d="M6 30H74" class="ln"/><path d="M16 30l4 18 4-18M36 30l3 22 3-22M56 30l4 16 4-16" class="ln fill-cat"/><path d="M6 60H74" class="ln faint"/>' + T(39, 24, 'techo ↑', 'middle', 'xs');
    return S('0 0 320 100', pane(0, 'Estr. cruzada', cruz) + pane(80, 'Ondulitas', rip) + pane(160, 'Gradación', grad) + pane(240, 'Grietas', grie), 'Estructuras sedimentarias');
  };

  // ---------- METAMÓRFICA ----------
  F.facies = () => {
    const X = (t) => 40 + t * 0.27, Y = (p) => 220 - p * 12.5;
    const box = (t1, t2, p1, p2, o, name, cls = 'xs') => `<rect x="${X(t1)}" y="${Y(p2)}" width="${X(t2) - X(t1)}" height="${Y(p1) - Y(p2)}" class="ln fill-cat" style="fill-opacity:${o}"/>${T((X(t1) + X(t2)) / 2, (Y(p1) + Y(p2)) / 2 + 3, name, 'middle', cls)}`;
    return S('0 0 320 250', `${arrowDef}
      <path d="M40 16V220H312" class="ln" marker-start="url(#ah)" marker-end="url(#ah)"/>
      ${[200, 400, 600, 800].map((t) => `<path d="M${X(t)} 220v5" class="ln"/>${T(X(t), 234, t, 'middle', 'xs')}`).join('')}
      ${T(176, 246, 'Temperatura (°C)', 'middle', 'sm')}<text x="16" y="120" transform="rotate(-90 16 120)" text-anchor="middle" class="sm">Presión (profundidad) →</text>
      ${box(50, 200, 0, 5, 0.08, 'Zeolitas')}${box(200, 300, 2, 7, 0.16, 'PP')}${box(300, 500, 2, 7, 0.26, 'Esq. verdes')}
      ${box(500, 700, 2, 12, 0.38, 'Anfibolita')}${box(700, 1000, 2, 12, 0.5, 'Granulita')}
      ${box(100, 450, 7, 16, 0.22, 'Esquistos azules', 'sm')}${box(450, 1000, 12, 16, 0.14, 'Eclogita', 'sm')}
      ${box(300, 900, 0, 2, 0.6, 'Hornfels (contacto, baja P)')}`, 'Diagrama esquemático de facies metamórficas')
      + '<p class="fig-leg">PP: prehnita–pumpellyita. Esquema aproximado: los límites entre facies son transicionales y dependen de la composición de la roca.</p>';
  };
  F.texturasMeta = () => {
    const pane = (x, t, inner) => `<g transform="translate(${x} 0)"><rect x="2" y="4" width="74" height="74" rx="6" class="ln2"/>${inner}${T(39, 94, t, 'middle', 'sm')}</g>`;
    const piz = Array.from({ length: 12 }, (_, i) => `<path d="M6 ${10 + i * 5.6}H74" class="ln thin"/>`).join('');
    const esq = Array.from({ length: 7 }, (_, i) => `<path d="M6 ${14 + i * 9}q8-4 16 0t16 0t16 0t18 0" class="ln"/>`).join('') + '<path d="M20 34l6-3 6 3-6 3zM48 52l6-3 6 3-6 3z" class="fill-cat"/>';
    const gne = [12, 26, 40, 54, 66].map((y, i) => `<path d="M6 ${y}q17-5 34 0t34 0v8q-17 5-34 0t-34 0z" class="${i % 2 ? 'fill-ink' : 'fill-cat'}" style="fill-opacity:${i % 2 ? 0.75 : 0.35}"/>`).join('');
    const hor = '<rect x="5" y="7" width="66" height="66" rx="5" class="fill-dots"/>';
    return S('0 0 320 100', pane(0, 'Pizarra', piz) + pane(80, 'Esquisto', esq) + pane(160, 'Gneis', gne) + pane(240, 'Hornfels', hor), 'Texturas metamórficas');
  };

  // ---------- ESTRATIGRAFÍA ----------
  F.contactos = () => {
    const pane = (x, y, t, inner) => `<g transform="translate(${x} ${y})"><rect x="2" y="4" width="152" height="80" rx="6" class="ln2"/>${inner}${T(78, 100, t, 'middle', 'sm')}</g>`;
    const er = 'M6 42 q20 -6 40 2 t40 -4 t40 4 t20 -2';
    const ang = `<path d="${er}" class="ln thick"/>${[50, 60, 70, 80].map((y, i) => `<path d="M6 ${y + 10} L150 ${y - 30}" class="ln" clip-path="url(#cl1)"/>`).join('')}<path d="M6 20H150M6 30H150" class="ln"/>`;
    const dis = `<path d="M6 20H150M6 30H150" class="ln"/><path d="${er}" class="ln thick"/><path d="M6 56H150M6 68H150" class="ln"/>`;
    const inc = `<path d="M6 20H150M6 30H150" class="ln"/><path d="${er}" class="ln thick"/><g class="cross">${Array.from({ length: 10 }, (_, i) => `<path d="M${16 + i * 14} 58v8M${12 + i * 14} 62h8"/>`).join('')}</g>`;
    const par = `<path d="M6 20H150M6 30H150" class="ln"/><path d="M6 42H150" class="ln thick dash"/><path d="M6 56H150M6 68H150" class="ln"/>`;
    return S('0 0 320 220', `<defs><clipPath id="cl1"><rect x="6" y="44" width="146" height="40"/></clipPath></defs>${pane(0, 0, 'Discordancia angular', ang)}${pane(162, 0, 'Disconformidad', dis)}${pane(0, 108, 'Inconformidad', inc)}${pane(162, 108, 'Paraconformidad', par)}`, 'Tipos de discordancias');
  };
  F.principios = () => S('0 0 320 150', `
    <path d="M20 30H160M20 56H160M20 82H160M20 108H160" class="ln"/>${T(90, 46, '4  (más joven)', 'middle', 'sm')}${T(90, 72, '3', 'middle', 'sm')}${T(90, 98, '2', 'middle', 'sm')}${T(90, 124, '1  (más antigua)', 'middle', 'sm')}<path d="M20 134H160" class="ln"/>
    ${T(90, 18, 'Superposición', 'middle', 'sm b')}
    <path d="M180 30H310M180 56H310M180 82H310M180 108H310M180 134H310" class="ln"/>
    <path d="M226 140 L240 24 L250 24 L236 140Z" class="ln fill-cat"/>
    <path d="M276 140 L292 24" class="ln thick"/>${T(245, 18, 'Relaciones de corte', 'middle', 'sm b')}${T(212, 148, 'dique', 'middle', 'xs')}${T(296, 148, 'falla', 'middle', 'xs')}`, 'Principios de superposición y relaciones de corte');

  // ---------- ESTRUCTURAL ----------
  F.rumboManteo = () => S('0 0 320 190', `${arrowDef}
    <path d="M30 120 L190 70 L290 110 L130 160Z" class="ln faint fill-none"/>${T(262, 120, 'horizontal', 'middle', 'xs')}
    <path d="M30 120 L190 70 L230 150 L70 200Z" class="ln fill-cat" style="fill-opacity:.25"/>
    <path d="M30 120 L190 70" class="ln thick"/>${T(108, 86, 'rumbo', 'middle', 'sm b')}
    <path d="M120 96 L140 166" class="ln" marker-end="url(#ah)"/>${T(150, 150, 'manteo', 'start', 'sm b')}
    <path d="M120 96 L170 128" class="ln faint dash"/><path d="M134 110 q6 4 4 12" class="ln"/>${T(146, 116, 'δ', 'start', 'sm')}
    <path d="M250 20v30" class="ln" marker-end="url(#ah)" transform="rotate(180 250 35)"/>${T(250, 16, 'N', 'middle', 'sm b')}`, 'Rumbo y manteo de un plano');
  F.fallas = () => {
    const block = (x, t, hw, down) => `<g transform="translate(${x} 0)">${arrowDef}
      <path d="M6 40 L40 40 L60 100 L6 100Z" class="ln fill-cat" style="fill-opacity:.15"/><path d="M40 ${40 + hw} L96 ${40 + hw} L96 100 L60 100Z" class="ln fill-cat" style="fill-opacity:.35"/>
      <path d="M40 40 L60 100" class="ln thick"/>
      <path d="M12 58h22M12 72h26" class="ln faint"/><path d="M${66} ${58 + hw}h26M${70} ${72 + hw}h22" class="ln faint"/>
      ${down ? '<path d="M64 56 L72 80" class="ln" marker-end="url(#ah)"/><path d="M40 86 L32 62" class="ln" marker-end="url(#ah)"/>' : '<path d="M72 80 L64 56" class="ln" marker-end="url(#ah)"/><path d="M32 62 L40 86" class="ln" marker-end="url(#ah)"/>'}
      ${T(52, 120, t, 'middle', 'sm')}</g>`;
    const rumbo = `<g transform="translate(220 0)">${arrowDef}<rect x="6" y="20" width="90" height="84" rx="4" class="ln2"/><path d="M51 20V104" class="ln thick"/><path d="M30 30v56" class="ln" marker-end="url(#ah)"/><path d="M72 94V38" class="ln" marker-end="url(#ah)"/>${T(51, 120, 'De rumbo (planta)', 'middle', 'sm')}</g>`;
    return S('0 0 320 130', block(0, 'Normal', 14, true) + block(110, 'Inversa', -14, false) + rumbo, 'Tipos de fallas')
      + '<p class="fig-leg">Corte vertical: el bloque de la derecha es el colgante. Normal: baja. Inversa: sube. De rumbo: vista en planta, desplazamiento horizontal (aquí sinistral).</p>';
  };
  F.pliegues = () => S('0 0 320 170', `
    ${[0, 14, 28].map((d) => `<path d="M10 ${120 - d} C60 ${120 - d} 70 ${40 - d} 110 ${40 - d} C150 ${40 - d} 160 ${120 - d} 210 ${120 - d}" class="ln"/>`).join('')}
    <path d="M110 4 V130" class="ln dash"/>${T(118, 140, 'plano axial', 'start', 'xs')}
    <circle cx="110" cy="26" r="4" class="fill-cat"/>${T(124, 22, 'charnela', 'start', 'xs')}
    ${T(36, 74, 'flanco', 'middle', 'xs')}${T(186, 74, 'flanco', 'middle', 'xs')}${T(110, 160, 'Antiforme', 'middle', 'sm b')}
    ${[0, 14, 28].map((d) => `<path d="M220 ${60 + d} C250 ${60 + d} 255 ${130 + d} 270 ${130 + d} C285 ${130 + d} 290 ${60 + d} 316 ${60 + d}" class="ln"/>`).join('')}
    ${T(268, 40, 'Sinforme', 'middle', 'sm b')}`, 'Partes de un pliegue');
  F.cinematicos = () => S('0 0 320 150', `${arrowDef}
    <path d="M10 20H150M10 130H150M170 20H310M170 130H310" class="ln faint"/>
    <path d="M30 14h40" class="ln" marker-end="url(#ah)"/><path d="M130 136h-40" class="ln" marker-end="url(#ah)"/>
    <path d="M14 93 C36 93 52 89 66 81 L70 88 C56 93 36 95 14 93Z" class="ln fill-cat" style="fill-opacity:.45"/>
    <path d="M150 57 C128 57 104 61 90 69 L86 62 C100 57 124 55 150 57Z" class="ln fill-cat" style="fill-opacity:.45"/>
    <ellipse cx="78" cy="75" rx="15" ry="11" transform="rotate(-20 78 75)" class="ln fill-cat"/>${T(80, 118, 'σ: colas en escalón', 'middle', 'sm')}
    <path d="M190 14h40" class="ln" marker-end="url(#ah)"/><path d="M290 136h-40" class="ln" marker-end="url(#ah)"/>
    <path d="M174 98 C200 98 214 92 226 76 C232 66 246 64 252 74 C258 84 272 52 306 52" class="ln thick fill-none"/>
    <circle cx="240" cy="75" r="11" class="ln fill-cat"/>${T(240, 118, 'δ: colas en giro', 'middle', 'sm')}`, 'Porfiroclastos σ y δ con cizalle dextral')
    + '<p class="fig-leg">Ambos casos con cizalle dextral (arriba hacia la derecha). Mira hacia dónde salen las colas respecto de la foliación.</p>';

  // ---------- MINERALOGÍA ----------
  F.clivaje = () => {
    const pane = (x, t, inner) => `<g transform="translate(${x} 0)"><rect x="2" y="4" width="74" height="74" rx="6" class="ln2"/>${inner}${T(39, 94, t, 'middle', 'sm')}</g>`;
    const one = '<path d="M14 22h50M14 32h50M14 42h50M14 52h50M14 62h50" class="ln"/>';
    const two90 = '<rect x="18" y="18" width="42" height="46" class="ln fill-cat" style="fill-opacity:.25"/><path d="M18 30h42M18 42h42M18 54h42M30 18v46M44 18v46" class="ln thin"/>';
    const two56 = '<path d="M39 14 L62 41 L39 68 L16 41Z" class="ln fill-cat" style="fill-opacity:.25"/><path d="M27 27 L50 54M33 21 L56 48M27 55 L50 28M33 61 L56 34" class="ln thin"/>';
    const rho = '<path d="M20 24 L50 18 L62 46 L32 52Z M20 24 L14 56 L32 70 M32 52 L32 70 L56 64 L62 46" class="ln fill-cat" style="fill-opacity:.25"/>';
    const sub = (x, t) => T(x + 39, 106, t, 'middle', 'xs');
    return S('0 0 320 112', pane(0, '1 dirección', one) + sub(0, 'micas') + pane(80, '2 a 90°', two90) + sub(80, 'piroxenos, feldespatos') + pane(160, '2 a 56°/124°', two56) + sub(160, 'anfíboles') + pane(240, '3 romboédrico', rho) + sub(240, 'calcita'), 'Tipos de clivaje');
  };

  // ---------- ECONÓMICA ----------
  F.porfido = () => S('0 0 320 230', `
    <path d="M20 30 C20 30 160 6 300 30 L300 60 C230 50 90 50 20 60Z" class="fill-cat" style="fill-opacity:.15"/>${T(160, 44, 'Argílica avanzada (litocapa)', 'middle', 'sm')}
    <path d="M20 70 C90 58 230 58 300 70 L300 222 L20 222Z" class="fill-cat" style="fill-opacity:.08"/>${T(30, 96, 'Propilítica', 'start', 'sm')}
    <path d="M70 222 C70 150 110 90 160 86 C210 90 250 150 250 222Z" class="ln fill-cat" style="fill-opacity:.25"/>${T(220, 150, 'Fílica', 'middle', 'sm')}
    <path d="M110 222 C110 172 130 130 160 128 C190 130 210 172 210 222Z" class="ln fill-cat" style="fill-opacity:.5"/>${T(160, 190, 'Potásica', 'middle', 'sm b')}
    <path d="M142 222 L148 150 L172 150 L178 222" class="ln dash fill-none"/>${T(160, 142, 'pórfido', 'middle', 'xs')}`, 'Zonación de alteración en un pórfido cuprífero')
    + '<p class="fig-leg">Esquema simplificado: la alteración fílica suele sobreimponerse a la potásica, y la litocapa puede estar erosionada.</p>';
  F.supergeno = () => {
    const z = [['Capa lixiviada', 'limonitas', .12], ['Zona de óxidos', 'crisocola, malaquita, atacamita', .28], ['Enriquecimiento', 'calcosina, covelina', .55], ['Zona primaria', 'calcopirita, pirita', .35]];
    return S('0 0 320 200', `<path d="M60 14 q30 -8 60 0 t60 0 t60 0" class="ln"/>${T(250, 12, 'superficie', 'start', 'xs')}` + z.map(([n, m, o], i) => `<rect x="60" y="${16 + i * 44}" width="180" height="44" class="ln fill-cat" style="fill-opacity:${o}"/>${T(150, 36 + i * 44, n, 'middle', 'sm b')}${T(150, 50 + i * 44, m, 'middle', 'xs')}`).join('')
      + `<path d="M40 104 H300" class="ln dash"/>${T(300, 100, 'nivel freático', 'end', 'xs')}`, 'Perfil de oxidación y enriquecimiento supérgeno');
  };

  // ---------- PALEONTOLOGÍA ----------
  F.fosiles = () => {
    const pane = (x, y, t, inner) => `<g transform="translate(${x} ${y})"><rect x="2" y="2" width="100" height="84" rx="8" class="ln2"/>${inner}${T(52, 100, t, 'middle', 'sm')}</g>`;
    const amm = '<path d="M52 44 m0-34 a34 34 0 1 1 -0.1 0 M52 44 m0-24 a24 24 0 1 1 -0.1 0 M52 44 m0-14 a14 14 0 1 1 -0.1 0 M52 44 m0-6 a6 6 0 1 1 -0.1 0" class="ln"/>' + Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2; return `<path d="M${52 + Math.cos(a) * 24} ${44 + Math.sin(a) * 24}L${52 + Math.cos(a) * 34} ${44 + Math.sin(a) * 34}" class="ln thin"/>`; }).join('');
    const biv = '<path d="M52 14 C78 14 90 40 84 62 C70 74 34 74 20 62 C14 40 26 14 52 14Z" class="ln fill-cat" style="fill-opacity:.2"/>' + [0, 1, 2, 3, 4].map((i) => `<path d="M52 16 C${40 - i * 2} 30 ${34 - i * 3} 50 ${30 - i * 2} 66" class="ln thin"/><path d="M52 16 C${64 + i * 2} 30 ${70 + i * 3} 50 ${74 + i * 2} 66" class="ln thin"/>`).join('') + '<path d="M52 10V78" class="ln dash faint"/>';
    const bra = '<path d="M52 10 C80 16 88 44 80 64 C68 76 36 76 24 64 C16 44 24 16 52 10Z" class="ln fill-cat" style="fill-opacity:.2"/><path d="M52 10 C64 22 70 40 66 70M52 10 C40 22 34 40 38 70" class="ln thin"/><path d="M52 4V80" class="ln dash"/><circle cx="52" cy="14" r="3" class="ln fill-paper"/>';
    const gas = '<path d="M50 8 L66 40 C72 54 66 70 52 74 C40 76 32 66 36 54 Z" class="ln fill-cat" style="fill-opacity:.2"/><path d="M45 20 C52 24 58 24 60 28M41 31 C50 36 60 36 63 38M38 44 C50 50 62 50 67 50" class="ln thin"/><ellipse cx="50" cy="64" rx="7" ry="6" class="ln fill-paper"/>';
    const tri = '<path d="M52 8 C74 8 82 20 80 28 L72 30 L74 76 C66 80 38 80 30 76 L32 30 L24 28 C22 20 30 8 52 8Z" class="ln fill-cat" style="fill-opacity:.2"/><path d="M44 30 V76 M60 30 V76" class="ln"/>' + [36, 42, 48, 54, 60, 66, 72].map((y) => `<path d="M32 ${y}H72" class="ln thin"/>`).join('') + '<circle cx="40" cy="20" r="3" class="ln"/><circle cx="64" cy="20" r="3" class="ln"/>';
    const bel = '<path d="M44 10 L60 10 L60 60 C60 72 52 80 52 80 C52 80 44 72 44 60Z" class="ln fill-cat" style="fill-opacity:.3"/><path d="M52 14V70" class="ln thin"/>';
    return S('0 0 320 230', pane(0, 0, 'Ammonite', amm) + pane(108, 0, 'Bivalvo', biv) + pane(216, 0, 'Braquiópodo', bra) + pane(0, 116, 'Gastrópodo', gas) + pane(108, 116, 'Trilobite', tri) + pane(216, 116, 'Belemnite', bel), 'Grupos fósiles frecuentes')
      + '<p class="fig-leg">Bivalvo: el plano de simetría pasa entre las dos valvas. Braquiópodo: cada valva es simétrica respecto de un plano que la corta por la mitad.</p>';
  };
  F.icnofosiles = () => S('0 0 320 110', `
    <rect x="4" y="6" width="96" height="80" rx="6" class="ln2"/><path d="M20 20V78M38 20V72M56 20V80M74 20V70M90 20V76" class="ln thick"/>${T(52, 102, 'Skolithos (somero)', 'middle', 'sm')}
    <rect x="112" y="6" width="96" height="80" rx="6" class="ln2"/><path d="M118 60 C140 30 150 70 170 40 S196 54 204 30" class="ln thick"/>${Array.from({ length: 9 }, (_, i) => `<path d="M${124 + i * 9} ${60 - (i % 2) * 8}l4 -6" class="ln thin"/>`).join('')}${T(160, 102, 'Cruziana', 'middle', 'sm')}
    <rect x="220" y="6" width="96" height="80" rx="6" class="ln2"/><path d="M230 40 q8-20 16 0 t16 0 t16 0 t16 0 t8 0 M230 60 q8-20 16 0 t16 0 t16 0 t16 0" class="ln"/>${T(268, 102, 'Nereites (profundo)', 'middle', 'sm')}`, 'Icnofósiles');

  // ---------- TERRENO ----------
  F.declinacion = () => S('0 0 320 160', `${arrowDef}
    <circle cx="160" cy="84" r="62" class="ln2"/>
    <path d="M160 84 V16" class="ln thick" marker-end="url(#ah)"/>${T(160, 10, 'N geográfico', 'middle', 'sm b')}
    <path d="M160 84 L182 20" class="ln" marker-end="url(#ah)" style="stroke:var(--cat)"/>${T(196, 24, 'N magnético', 'start', 'sm')}
    <path d="M160 48 A36 36 0 0 1 172 50" class="ln"/>${T(172, 46, 'δ', 'start', 'sm')}
    ${T(160, 156, 'Rumbo geográfico = rumbo magnético + declinación (si es hacia el E)', 'middle', 'xs')}`, 'Declinación magnética');

  STRAT.FIGS = F;
})();
