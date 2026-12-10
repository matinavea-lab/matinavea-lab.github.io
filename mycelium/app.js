// Mycelium RP — prototipo de pantallas con datos de ejemplo (sin servidor todavía).
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const view = $('#view');

  // ---------- hifas: textura de red ramificada (determinista por semilla) ----------
  function hyphae(seed, w = 360, h = 180, n = 5) {
    let s = seed; const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    const paths = [];
    const grow = (x, y, a, len, depth) => {
      if (depth > 5 || len < 6) return;
      let d = `M${x.toFixed(1)} ${y.toFixed(1)}`;
      const steps = 4 + Math.floor(rnd() * 4);
      for (let i = 0; i < steps; i++) {
        a += (rnd() - 0.5) * 0.7; x += Math.cos(a) * len / steps; y += Math.sin(a) * len / steps;
        d += ` L${x.toFixed(1)} ${y.toFixed(1)}`;
        if (rnd() < 0.28) grow(x, y, a + (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 0.7), len * 0.62, depth + 1);
      }
      paths.push(`<path d="${d}" stroke-width="${Math.max(0.5, 1.6 - depth * 0.25).toFixed(2)}"/>`);
    };
    for (let i = 0; i < n; i++) grow(w * (0.45 + rnd() * 0.6), h * (rnd()), Math.PI * (0.75 + rnd() * 0.5), w * 0.55, 0);
    return `<svg class="hyphae" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${paths.join('')}</svg>`;
  }

  // ---------- datos de ejemplo ----------
  const STEPS = ['Tomada', 'Preparada', 'Enviada', 'Resultados'];
  const TYPES = ['Corte transparente', 'Roca total (mayores y trazas)', 'U-Pb en circón', 'Microsonda', 'Isótopos Sr-Nd', 'Lu-Hf en circón', 'Ar-Ar'];
  const ME = { id: 'u1', name: 'Matías Navea', ini: 'MN' };
  const DB = {
    projects: [
      { id: 'p1', name: 'Tesis doctoral', sub: 'Migración de fundidos · Cordillera de la Costa', seed: 7, members: [{ ...ME, role: 'Dueño' }, { id: 'u2', name: 'Profesora guía', ini: 'PG', role: 'Editora' }, { id: 'u3', name: 'Profesora co-guía', ini: 'CG', role: 'Editora' }] },
      { id: 'p2', name: 'Diques y filones', sub: 'Campaña de terreno 2026', seed: 23, members: [{ ...ME, role: 'Dueño' }, { id: 'u4', name: 'Colega de terreno', ini: 'CT', role: 'Editor' }] },
    ],
    samples: [
      { id: 's1', p: 'p1', code: 'MN-25-014', date: '2025-11-08', lat: -23.912, lon: -70.448, unit: 'Unidad gabroica', litho: 'Gabro bandeado con leucosomas', where: 'Caja 3 · Lab. UdeC', by: 'MN', desc: 'Bandeamiento magmático N20E/65W. Leucosomas de 1–3 cm discordantes al bandeamiento.', analyses: [{ t: 'Corte transparente', lab: 'UdeC', st: 3, d: ['2025-11-08', '2025-11-20', '2025-11-21', '2025-12-04'] }, { t: 'U-Pb en circón', lab: 'Macquarie', st: 2, d: ['2025-11-08', '2026-02-10', '2026-03-02'] }, { t: 'Roca total (mayores y trazas)', lab: 'ALS', st: 1, d: ['2025-11-08', '2026-01-15'] }], kids: ['s4'] },
      { id: 's2', p: 'p1', code: 'MN-25-015', date: '2025-11-08', lat: -23.915, lon: -70.452, unit: 'Unidad gabroica', litho: 'Leucosoma tonalítico', where: 'Caja 3 · Lab. UdeC', by: 'MN', desc: 'Vena de 3 cm con hornblenda peritéctica.', analyses: [{ t: 'Corte transparente', lab: 'UdeC', st: 2, d: ['2025-11-08', '2025-11-20', '2025-11-21'] }, { t: 'Microsonda', lab: 'UdeC', st: 0, d: ['2025-11-08'] }] },
      { id: 's3', p: 'p1', code: 'MN-26-003', date: '2026-04-17', lat: -23.871, lon: -70.401, unit: 'Diorita cuarcífera', litho: 'Diorita con enclaves máficos', where: 'Bodega del departamento', by: 'PG', desc: 'Enclaves elongados según la foliación magmática.', analyses: [{ t: 'Roca total (mayores y trazas)', lab: 'ALS', st: 3, d: ['2026-04-17', '2026-05-02', '2026-05-03', '2026-06-20'] }] },
      { id: 's4', p: 'p1', code: 'MN-25-014-Z', parent: 's1', date: '2026-02-10', lat: -23.912, lon: -70.448, unit: 'Unidad gabroica', litho: 'Concentrado de circón', where: 'Macquarie University', by: 'MN', desc: 'Montaje para U-Pb y Lu-Hf.', analyses: [{ t: 'U-Pb en circón', lab: 'Macquarie', st: 2, d: ['2026-02-10', '2026-02-20', '2026-03-02'] }] },
      { id: 's5', p: 'p2', code: 'DQ-26-001', date: '2026-09-02', lat: -23.95, lon: -70.39, unit: 'Enjambre de diques', litho: 'Dique andesítico', where: 'Caja 1', by: 'CT', desc: 'Dique N40W/80NE, 1,2 m de potencia, bordes enfriados.', analyses: [{ t: 'Corte transparente', lab: 'UdeC', st: 1, d: ['2026-09-02', '2026-09-15'] }] },
    ],
    activity: [['PG', 'agregó resultados de roca total', 's3', 'hace 2 h'], ['MN', 'envió MN-25-014 a U-Pb', 's1', 'ayer'], ['CT', 'registró DQ-26-001 en terreno', 's5', 'hace 3 días']],
  };
  const proj = (id) => DB.projects.find((p) => p.id === id);
  const smp = (id) => DB.samples.find((s) => s.id === id);
  const memberByIni = (ini) => DB.projects.flatMap((p) => p.members).find((m) => m.ini === ini) || { ini, name: ini };
  const fmtD = (d) => { if (!d) return ''; const [y, m, dd] = d.split('-').map(Number); return new Date(y, m - 1, dd).toLocaleDateString('es-CL', { day: 'numeric', month: 'short', year: 'numeric' }); };
  const av = (m, cls = '') => `<span class="av ${cls}" title="${esc(m.name)}">${esc(m.ini)}</span>`;
  const pending = () => DB.samples.flatMap((s) => s.analyses.filter((a) => a.st < 3).map((a) => ({ s, a })));
  const progress = (p) => { const as = DB.samples.filter((s) => s.p === p.id).flatMap((s) => s.analyses); return as.length ? Math.round((as.filter((a) => a.st === 3).length / as.length) * 100) : 0; };
  const ICON = {
    back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>', qr: '<svg viewBox="0 0 24 24"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2M14 18h2v2M18 18h2v2h-2z"/></svg>',
    pin: '<svg viewBox="0 0 24 24"><path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/></svg>', box: '<svg viewBox="0 0 24 24"><path d="M4 8l8-4 8 4v8l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v8"/></svg>',
    filter: '<svg viewBox="0 0 24 24"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>', chev: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
    cam: '<svg viewBox="0 0 24 24"><path d="M4 8h3l2-2h6l2 2h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>', gps: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/><circle cx="12" cy="12" r="7"/></svg>',
    lock: '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>', plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
    exp: '<svg viewBox="0 0 24 24"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',
  };

  // ---------- pantallas ----------
  function home() {
    const pend = pending();
    view.innerHTML = `<section class="hero dark">${hyphae(11, 360, 200, 6)}
        <div class="hero-in"><p class="hi">Hola, Matías</p><h1>Tus muestras,<br>conectadas.</h1></div>
        <button class="me" data-go="#/perfil" aria-label="Perfil">${av(ME, 'lg')}</button></section>
      <label class="search float"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input id="q" type="search" placeholder="Buscar código, unidad o litología" autocomplete="off"><span class="sq-btn">${ICON.qr}</span></label>
      <div id="qres"></div>
      <div class="quick"><a href="#/importar">${ICON.exp}<span>Importar Excel, fotos o resultados</span></a><a href="#/bienvenida">${ICON.plus}<span>Ver la bienvenida</span></a></div>
      <div class="sec"><h2>Proyectos</h2><button class="link" data-sheet="nuevo-proyecto">Nuevo</button></div>
      <div class="hscroll">${DB.projects.map((p, i) => `<a class="pcard ${i ? 'light' : 'dark'}" href="#/p/${p.id}">${i ? '' : hyphae(p.seed, 220, 240, 4)}
          <span class="pc-ic">${ICON.box}</span><h3>${esc(p.name)}</h3><p>${esc(p.sub)}</p>
          <div class="pc-foot"><span class="avs">${p.members.map((m) => av(m, 'sm')).join('')}</span><span class="pc-n">${DB.samples.filter((s) => s.p === p.id).length} muestras</span></div>
          <div class="bar"><i style="width:${progress(p)}%"></i></div></a>`).join('')}</div>
      <div class="sec"><h2>Análisis pendientes</h2><a class="link" href="#/muestras">Ver todo</a></div>
      <div class="tasks">${pend.slice(0, 4).map(({ s, a }) => `<a class="task" href="#/s/${s.id}"><span class="chk ${a.st >= 2 ? 'half' : ''}"></span><div><b>${esc(s.code)} · ${esc(a.t)}</b><span>${STEPS[a.st]} → ${STEPS[a.st + 1]} · ${esc(a.lab)}</span></div><i class="dot"></i></a>`).join('')}</div>
      <div class="sec"><h2>Actividad del grupo</h2></div>
      <div class="feed">${DB.activity.map(([ini, txt, sid, when]) => `<a class="act" href="#/s/${sid}">${av(memberByIni(ini), 'sm')}<p><b>${esc(memberByIni(ini).name)}</b> ${esc(txt)}<span>${when}</span></p></a>`).join('')}</div>`;
    $('#q').addEventListener('input', (e) => {
      const t = norm(e.target.value).trim(), box = $('#qres');
      if (!t) { box.innerHTML = ''; return; }
      const r = DB.samples.filter((s) => norm([s.code, s.unit, s.litho, s.desc].join(' ')).includes(t));
      box.innerHTML = `<div class="list">${r.map(sampleRow).join('') || '<p class="empty">Sin resultados</p>'}</div>`;
    });
  }
  const statusDots = (s) => `<span class="mini-tl">${s.analyses.map((a) => `<i class="st-${a.st}" title="${esc(a.t)}: ${STEPS[a.st]}"></i>`).join('')}</span>`;
  const sampleRow = (s) => `<a class="srow" href="#/s/${s.id}"><span class="s-ic">${s.parent ? '↳' : ICON.box}</span><div><b>${esc(s.code)}</b><span>${esc(s.litho)} · ${esc(s.unit)}</span></div>${statusDots(s)}</a>`;

  function project(id) {
    const p = proj(id); if (!p) return home();
    const ss = DB.samples.filter((s) => s.p === id);
    view.innerHTML = `<section class="phead dark">${hyphae(p.seed, 360, 220, 5)}
        <a class="iconbtn light" href="#/" aria-label="Volver">${ICON.back}</a>
        <div class="ph-in"><span class="lock">${ICON.lock} Cifrado de extremo a extremo</span><h1>${esc(p.name)}</h1><p>${esc(p.sub)}</p>
        <div class="ph-foot"><button class="avs big" data-sheet="miembros" aria-label="Miembros">${p.members.map((m) => av(m)).join('')}<span class="av add">+</span></button><span class="pct">${progress(p)} % de análisis listos</span></div></div></section>
      <div class="stats">${[['Muestras', ss.length], ['Análisis', ss.flatMap((s) => s.analyses).length], ['Pendientes', ss.flatMap((s) => s.analyses).filter((a) => a.st < 3).length]].map(([k, v]) => `<div><b>${v}</b><span>${k}</span></div>`).join('')}</div>
      <div class="chips" role="tablist">${['Todas', 'Pendientes', 'Con resultados', 'Hijas'].map((c, i) => `<button class="${i ? '' : 'on'}">${c}</button>`).join('')}<button class="chip-ic" aria-label="Filtros">${ICON.filter}</button></div>
      <div class="list">${ss.map(sampleRow).join('')}</div>
      <div class="row-acts"><button class="btn ghost" data-sheet="exportar">${ICON.exp} Exportar</button><a class="btn ghost" href="#/mapa">${ICON.pin} Ver en mapa</a></div>`;
  }

  function sample(id) {
    const s = smp(id); if (!s) return home();
    const p = proj(s.p), by = memberByIni(s.by), parent = s.parent && smp(s.parent);
    view.innerHTML = `<header class="top"><a class="iconbtn" href="#/p/${p.id}" aria-label="Volver">${ICON.back}</a><span class="top-t">${esc(p.name)}</span><a class="iconbtn" href="#/qr/${s.id}" aria-label="Etiqueta QR">${ICON.qr}</a></header>
      <p class="date">${fmtD(s.date)} · ${av(by, 'xs')} ${esc(by.name.split(' ')[0])}</p>
      <h1 class="big">${esc(s.code)}</h1>
      <p class="lead">${esc(s.litho)}</p>
      ${parent ? `<a class="parent" href="#/s/${parent.id}">Proviene de <b>${esc(parent.code)}</b></a>` : ''}
      <div class="photos"><div class="ph dark">${hyphae(s.code.length * 13, 200, 140, 3)}<span>Afloramiento</span></div><div class="ph">${ICON.cam}<span>Agregar foto</span></div></div>
      <dl class="facts"><div><dt>Unidad</dt><dd>${esc(s.unit)}</dd></div><div><dt>Coordenadas</dt><dd>${s.lat.toFixed(4)}, ${s.lon.toFixed(4)}</dd></div><div><dt>Dónde está</dt><dd>${esc(s.where)}</dd></div></dl>
      <p class="desc">${esc(s.desc)}</p>
      <div class="sec"><h2>Análisis</h2><button class="link" data-sheet="nuevo-analisis">Agregar</button></div>
      ${s.analyses.map((a) => `<section class="tl-card">
          <div class="tl-h"><div><b>${esc(a.t)}</b><span>${esc(a.lab)}</span></div><span class="tag ${a.st === 3 ? 'ok' : ''}">${STEPS[a.st]}</span></div>
          <ol class="tl">${STEPS.map((st, i) => `<li class="${i < a.st ? 'done' : i === a.st ? 'now' : ''}"><span class="node"></span><div><b>${st}</b><span>${a.d[i] ? fmtD(a.d[i]) : i === a.st + 1 ? '<button class="mini" data-sheet="avanzar">Marcar</button>' : '—'}</span></div></li>`).join('')}</ol>
          ${a.st === 3 ? `<button class="file">${ICON.exp} Resultados.xlsx</button>` : ''}
        </section>`).join('')}
      <div class="sec"><h2>Muestras hijas</h2><button class="link" data-sheet="hija">Agregar</button></div>
      <div class="list">${(s.kids || []).map((k) => sampleRow(smp(k))).join('') || '<p class="empty">Cortes, polvos o concentrados que salgan de esta muestra aparecerán aquí.</p>'}</div>
      <div class="sec"><h2>Historial</h2></div>
      <ul class="hist"><li><b>${esc(by.name.split(' ')[0])}</b> registró la muestra · ${fmtD(s.date)}</li>${s.analyses.filter((a) => a.st >= 2).map((a) => `<li><b>Matías</b> envió a ${esc(a.t)} · ${fmtD(a.d[2])}</li>`).join('')}</ul>`;
  }

  function samples() {
    view.innerHTML = `<header class="page-h"><h1>Muestras</h1><p>${DB.samples.length} en ${DB.projects.length} proyectos</p></header>
      <label class="search"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input type="search" placeholder="Buscar" autocomplete="off"><span class="sq-btn">${ICON.qr}</span></label>
      ${DB.projects.map((p) => `<div class="sec"><h2>${esc(p.name)}</h2></div><div class="list">${DB.samples.filter((s) => s.p === p.id).map(sampleRow).join('')}</div>`).join('')}`;
  }

  function newSample() {
    view.innerHTML = `<header class="top"><a class="iconbtn" href="#/" aria-label="Cancelar">${ICON.back}</a><span class="top-t">Nueva muestra</span><span></span></header>
      <div class="form">
        <label class="fl"><span>Proyecto</span><select>${DB.projects.map((p) => `<option>${esc(p.name)}</option>`).join('')}</select></label>
        <label class="fl"><span>Código</span><input value="MN-26-018"><small>Siguiente correlativo sugerido</small></label>
        <div class="gps-card dark">${hyphae(5, 360, 120, 3)}<div>${ICON.gps}<b>-23.9102, -70.4471</b><span>Precisión ± 4 m · 812 m s.n.m.</span></div><button class="btn light sm">Actualizar</button></div>
        <div class="photos"><div class="ph">${ICON.cam}<span>Foto</span></div><div class="ph">${ICON.cam}<span>Foto</span></div></div>
        <label class="fl"><span>Unidad</span><input placeholder="Ej. Unidad gabroica"></label>
        <label class="fl"><span>Litología</span><input placeholder="Ej. Gabro bandeado"></label>
        <label class="fl"><span>Descripción</span><textarea rows="3" placeholder="Textura, estructuras, relaciones de contacto…"></textarea></label>
        <label class="fl"><span>Análisis previstos</span></label>
        <div class="chips wrap">${TYPES.map((t, i) => `<button class="${i < 2 ? 'on' : ''}">${t}</button>`).join('')}</div>
        <button class="btn pri block">Guardar muestra</button>
        <p class="note">Sin señal se guarda en el teléfono y se sincroniza al volver a tener conexión.</p>
      </div>`;
    $$('.chips.wrap button').forEach((b) => b.addEventListener('click', () => b.classList.toggle('on')));
  }

  function map() {
    view.innerHTML = `<header class="page-h"><h1>Mapa</h1><p>Muestras de todos tus proyectos</p></header>
      <div class="mapbox">${hyphae(31, 360, 420, 3)}<svg class="contours" viewBox="0 0 360 420" aria-hidden="true">${Array.from({ length: 9 }, (_, i) => `<path d="M-20 ${40 + i * 44} C80 ${10 + i * 44} 160 ${90 + i * 40} 380 ${30 + i * 46}"/>`).join('')}</svg>
        ${DB.samples.filter((s) => !s.parent).map((s) => { const x = ((s.lon + 70.5) / 0.15) * 300 + 20, y = ((-23.84 - s.lat) / 0.13) * 360 + 30; return `<a class="mpin ${s.p === 'p1' ? '' : 'alt'}" href="#/s/${s.id}" style="left:${x.toFixed(0)}px;top:${y.toFixed(0)}px"><i></i><span>${esc(s.code)}</span></a>`; }).join('')}
        <p class="map-note">En la versión real: mapa topográfico (OpenStreetMap) y capas por proyecto</p></div>
      <div class="legend">${DB.projects.map((p, i) => `<span><i class="${i ? 'alt' : ''}"></i>${esc(p.name)}</span>`).join('')}</div>`;
  }

  function profile() {
    view.innerHTML = `<header class="page-h"><h1>Perfil</h1></header>
      <div class="me-card dark">${hyphae(3, 360, 160, 4)}${av(ME, 'lg')}<div><b>${esc(ME.name)}</b><span>matiasnavea.app@gmail.com · cuenta de matinavea-lab</span></div></div>
      <div class="list menu">${[['Importar', 'Excel, fotos y resultados'], ['Plantillas', 'Campos y análisis de tu disciplina'], ['Invitaciones', '1 pendiente'], ['Avisos', 'Resultados y nuevas muestras'], ['Laboratorios', 'UdeC, ALS, Macquarie'], ['Tipos de análisis', `${TYPES.length} configurados`], ['Respaldo cifrado', 'Descargar copia de mis proyectos'], ['Seguridad', 'Cifrado de extremo a extremo activo']].map(([a, b]) => `<button class="mrow"><div><b>${a}</b><span>${b}</span></div>${ICON.chev}</button>`).join('')}</div>`;
  }

  function qr(id) {
    const s = smp(id); if (!s) return home();
    let seed = s.code.split('').reduce((a, c) => a + c.charCodeAt(0), 0); const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
    const N = 25, cells = []; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const fin = (x < 7 && y < 7) || (x > 17 && y < 7) || (x < 7 && y > 17); if (fin) continue; if (rnd() < 0.48) cells.push(`<rect x="${x}" y="${y}" width="1" height="1"/>`); }
    const finder = (x, y) => `<rect x="${x}" y="${y}" width="7" height="7"/><rect x="${x + 1}" y="${y + 1}" width="5" height="5" fill="#fff"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3"/>`;
    view.innerHTML = `<header class="top"><a class="iconbtn" href="#/s/${s.id}" aria-label="Volver">${ICON.back}</a><span class="top-t">Etiqueta</span><span></span></header>
      <div class="label-card"><svg viewBox="-1 -1 27 27" class="qrsvg" aria-label="Código QR de ejemplo">${finder(0, 0)}${finder(18, 0)}${finder(0, 18)}${cells.join('')}</svg>
        <div><b>${esc(s.code)}</b><span>${esc(s.litho)}</span><span>${fmtD(s.date)} · ${s.lat.toFixed(4)}, ${s.lon.toFixed(4)}</span><span>Mycelium RP · ${esc(proj(s.p).name)}</span></div></div>
      <div class="row-acts"><button class="btn pri">Imprimir etiquetas</button><button class="btn ghost">Compartir PDF</button></div>
      <p class="note">El QR abre la muestra solo para miembros del proyecto. Imprime varias en una hoja adhesiva o en papel resistente al agua.</p>`;
  }


  // ---------- bienvenida: inicio de sesión → disciplina → plantillas ----------
  const TEMPLATES = {
    'Geología': { unit: 'Muestra', fields: ['Código', 'Coordenadas y altura', 'Unidad', 'Litología', 'Rumbo / manteo', 'Descripción', 'Fotos'], analyses: ['Corte transparente', 'Roca total', 'U-Pb en circón', 'Microsonda', 'Isótopos Sr-Nd'], kids: ['Corte', 'Polvo', 'Concentrado de circón'] },
    'Biología': { unit: 'Espécimen', fields: ['Código', 'Taxón', 'Coordenadas', 'Hábitat', 'Colector', 'Preservación', 'Fotos'], analyses: ['Extracción de ADN', 'PCR', 'Secuenciación', 'Morfometría'], kids: ['Tejido', 'ADN extraído'] },
    'Ecología': { unit: 'Parcela', fields: ['Código', 'Coordenadas', 'Tipo (parcela, transecto)', 'Cobertura', 'Especies observadas', 'Fotos'], analyses: ['Identificación', 'Biomasa', 'Análisis de suelo'], kids: ['Submuestra de suelo', 'Ejemplar de herbario'] },
    'Química': { unit: 'Lote', fields: ['Código', 'Compuesto', 'Condiciones de síntesis', 'Rendimiento', 'Responsable'], analyses: ['RMN', 'IR', 'DRX', 'Espectrometría de masas', 'HPLC'], kids: ['Fracción', 'Cristal'] },
    'Ciencias ambientales': { unit: 'Punto de muestreo', fields: ['Código', 'Coordenadas', 'Matriz (agua, suelo, aire)', 'pH, T°, conductividad', 'Fotos'], analyses: ['Metales (ICP-MS)', 'Aniones', 'Microbiología'], kids: ['Duplicado', 'Blanco'] },
    'Arqueología y paleontología': { unit: 'Hallazgo', fields: ['Código', 'Unidad y capa', 'Coordenadas', 'Material', 'Contexto', 'Fotos'], analyses: ['Datación 14C', 'Petrografía', 'Identificación taxonómica'], kids: ['Fragmento', 'Molde'] },
  };
  let ob = { step: 0, area: 'Geología', does: ['Terreno', 'Laboratorio'], team: 'Con mi grupo' };
  function onboarding() {
    document.body.dataset.r = 'ob';
    const steps = 4, bar = `<div class="ob-bar">${Array.from({ length: steps }, (_, i) => `<i class="${i <= ob.step ? 'on' : ''}"></i>`).join('')}</div>`;
    let body = '';
    if (ob.step === 0) body = `<div class="ob-hero dark">${hyphae(41, 360, 300, 7)}<img src="icons/logo.svg" alt="" class="ob-logo"><h1>Mycelium RP</h1><p>Tus muestras, análisis y equipo, conectados y cifrados.</p></div>
      <div class="form"><label class="fl"><span>Correo</span><input type="email" placeholder="tu@correo.cl"></label><label class="fl"><span>Contraseña</span><input type="password" placeholder="••••••••"></label>
      <button class="btn pri block" data-ob="next">Entrar</button><button class="btn ghost block" data-ob="next" style="margin-top:8px">Crear cuenta</button>
      <p class="note">Es la misma cuenta de tus apps de matinavea-lab. Tus datos se cifran en tu teléfono antes de subirse.</p></div>`;
    if (ob.step === 1) body = `<h1 class="ob-h">¿A qué te dedicas?</h1><p class="lead">Así preparo plantillas útiles para tu trabajo. Puedes cambiarlas después.</p>
      <div class="opts">${Object.keys(TEMPLATES).concat('Otra disciplina').map((a) => `<button class="opt ${ob.area === a ? 'on' : ''}" data-area="${a}">${a}</button>`).join('')}</div><button class="btn pri block" data-ob="next">Continuar</button>`;
    if (ob.step === 2) body = `<h1 class="ob-h">¿Cómo trabajas?</h1><p class="lead">Elige todo lo que aplique.</p>
      <div class="chips wrap" id="ob-does">${['Terreno', 'Laboratorio', 'Colecciones', 'Docencia', 'Datos de instrumentos'].map((d) => `<button class="${ob.does.includes(d) ? 'on' : ''}">${d}</button>`).join('')}</div>
      <p class="lead" style="margin-top:22px">¿Con quién?</p><div class="opts">${['Solo', 'Con mi grupo', 'Con varios grupos'].map((t) => `<button class="opt ${ob.team === t ? 'on' : ''}" data-team="${t}">${t}</button>`).join('')}</div><button class="btn pri block" data-ob="next">Continuar</button>`;
    if (ob.step === 3) { const t = TEMPLATES[ob.area] || TEMPLATES['Geología'];
      body = `<h1 class="ob-h">Tu plantilla</h1><p class="lead">Preparada para ${esc(ob.area.toLowerCase())}. Quita o agrega lo que quieras.</p>
      <div class="tpl dark">${hyphae(9, 360, 200, 4)}<span>Cada registro será un</span><b>${t.unit}</b></div>
      <h3 class="tpl-h">Campos</h3><div class="chips wrap">${t.fields.map((f) => `<button class="on">${f}</button>`).join('')}<button>+ Campo propio</button></div>
      <h3 class="tpl-h">Análisis</h3><div class="chips wrap">${t.analyses.map((f) => `<button class="on">${f}</button>`).join('')}<button>+ Otro</button></div>
      <h3 class="tpl-h">Submuestras</h3><div class="chips wrap">${t.kids.map((f) => `<button class="on">${f}</button>`).join('')}</div>
      <button class="btn pri block" data-ob="done">Crear mi primer proyecto</button><button class="btn ghost block" data-go="#/importar" style="margin-top:8px">Importar desde Excel</button>`; }
    view.innerHTML = `<div class="ob">${ob.step ? `<header class="top"><button class="iconbtn" data-ob="back" aria-label="Volver">${ICON.back}</button>${bar}<span></span></header>` : ''}${body}</div>`;
    $$('[data-area]').forEach((b) => b.addEventListener('click', () => { ob.area = b.dataset.area; onboarding(); }));
    $$('[data-team]').forEach((b) => b.addEventListener('click', () => { ob.team = b.dataset.team; onboarding(); }));
    $$('#ob-does button, .tpl ~ .chips button').forEach((b) => b.addEventListener('click', () => b.classList.toggle('on')));
    $$('.chips.wrap button').forEach((b) => { if (!b.closest('#ob-does')) b.addEventListener('click', () => b.classList.toggle('on')); });
    $$('[data-ob]').forEach((b) => b.addEventListener('click', () => { const k = b.dataset.ob; if (k === 'next') ob.step++; else if (k === 'back') ob.step--; else { location.hash = '#/'; return; } onboarding(); }));
  }

  // ---------- importar: Excel, fotos y archivos ----------
  function importer(kind) {
    const head = `<header class="top"><a class="iconbtn" href="${kind ? '#/importar' : '#/'}" aria-label="Volver">${ICON.back}</a><span class="top-t">Importar</span><span></span></header>`;
    if (!kind) {
      view.innerHTML = `${head}<h1 class="big" style="font-size:30px">Trae lo que ya tienes</h1><p class="lead">Desde el celular o el computador. Nada se sube sin cifrar.</p>
        <div class="imp">${[['excel', 'Planilla Excel o CSV', 'Cada fila se convierte en una muestra. Tú eliges qué columna es qué.', 'XLS'], ['fotos', 'Fotos', 'Se asocian solas si el nombre del archivo tiene el código de la muestra. Si traen GPS, se ubican en el mapa.', 'JPG'], ['archivos', 'Resultados y documentos', 'Tablas de laboratorio, PDF o imágenes. Si una tabla tiene una columna con códigos, cada fila queda en su muestra.', 'PDF']].map(([k, t, d, tag]) => `<a class="imp-card ${k === 'excel' ? 'dark' : ''}" href="#/importar/${k}">${k === 'excel' ? hyphae(17, 360, 160, 3) : ''}<span class="imp-tag">${tag}</span><div><b>${t}</b><span>${d}</span></div></a>`).join('')}</div>`;
      return;
    }
    if (kind === 'excel') {
      const cols = [['Sample ID', 'Código', true], ['Lat', 'Latitud', true], ['Long', 'Longitud', true], ['Fm / Unit', 'Unidad', true], ['Rock type', 'Litología', true], ['Thin section?', 'Análisis: corte transparente', true], ['Notes', 'Descripción', true], ['Box', 'Dónde está', true], ['Col I', 'No importar', false]];
      view.innerHTML = `${head}<div class="file-pill">${ICON.exp}<div><b>muestras_tesis_2025.xlsx</b><span>Hoja "Terreno" · 86 filas · 9 columnas</span></div></div>
        <h3 class="tpl-h">Columnas detectadas</h3><p class="note" style="margin-top:0">Reconocí casi todo; revisa lo que no corresponda.</p>
        <div class="map-list">${cols.map(([a, b, ok]) => `<div class="map-row"><span class="src">${esc(a)}</span><span class="arrow">→</span><button class="dst ${ok ? '' : 'off'}">${esc(b)}</button></div>`).join('')}</div>
        <h3 class="tpl-h">Vista previa</h3><div class="prev-tbl"><table><tr><th>Código</th><th>Unidad</th><th>Litología</th></tr><tr><td>MN-25-001</td><td>Unidad gabroica</td><td>Gabro</td></tr><tr><td>MN-25-002</td><td>Unidad gabroica</td><td>Leucosoma</td></tr><tr><td>MN-25-003</td><td>Diorita</td><td>Diorita</td></tr></table></div>
        <div class="warn-box"><b>3 filas para revisar</b><span>2 códigos repetidos y 1 fila sin coordenadas. Puedes importarlas igual y corregir después.</span></div>
        <button class="btn pri block">Importar 86 muestras</button>`;
    }
    if (kind === 'fotos') {
      const ph = [['MN-25-014_afloramiento.jpg', 'MN-25-014', 'nombre'], ['MN-25-014_detalle.jpg', 'MN-25-014', 'nombre'], ['IMG_4471.jpg', 'MN-25-015', 'GPS y hora'], ['IMG_4480.jpg', null, '']];
      view.innerHTML = `${head}<h1 class="big" style="font-size:28px">48 fotos</h1><p class="lead">45 asociadas solas · 3 por asignar</p>
        <div class="photo-grid">${ph.map(([n, c, how], i) => `<div class="pg ${c ? '' : 'todo'}"><div class="pg-img dark">${hyphae(60 + i * 7, 200, 160, 2)}</div><b>${esc(n)}</b><span>${c ? `→ ${esc(c)} <i>por ${how}</i>` : '<button class="mini">Asignar</button>'}</span></div>`).join('')}</div>
        <p class="note">Consejo: si nombras las fotos con el código (MN-25-014_algo.jpg) se asocian solas. Las del celular se ubican por su GPS y hora, comparándolas con tus muestras del día.</p>
        <button class="btn pri block">Guardar fotos cifradas</button>`;
    }
    if (kind === 'archivos') {
      view.innerHTML = `${head}<div class="file-pill">${ICON.exp}<div><b>ALS_resultados_lote7.xlsx</b><span>Tabla de laboratorio · 24 filas</span></div></div>
        <div class="tl-card" style="margin-top:14px"><div class="tl-h"><div><b>Encontré la columna "Sample"</b><span>22 códigos coinciden con tus muestras</span></div><span class="tag ok">22/24</span></div>
        <p class="note" style="margin-top:0">Cada fila quedará en su muestra, dentro del análisis "Roca total", y ese análisis pasará a Resultados.</p></div>
        <div class="warn-box"><b>2 códigos no existen</b><span>"MN25-07" y "STD-BHVO". Puedes ignorarlos (estándares) o crear las muestras.</span></div>
        <div class="file-pill" style="margin-top:14px">${ICON.exp}<div><b>Informe_UPb_Macquarie.pdf</b><span>Se adjunta al proyecto y a las muestras que elijas</span></div></div>
        <button class="btn pri block">Asociar resultados</button>`;
    }
  }

  // ---------- hojas ----------
  const SHEETS = {
    miembros: () => `<h2>Miembros</h2><div class="list">${proj('p1').members.map((m) => `<div class="mrow">${av(m)}<div><b>${esc(m.name)}</b><span>${m.role}</span></div></div>`).join('')}</div>
      <button class="btn pri block">Invitar con link</button><p class="note">Cada persona crea su cuenta y recibe la llave del proyecto protegida con su propia contraseña. Puedes elegir si será editor o lector.</p>`,
    exportar: () => `<h2>Exportar</h2><div class="list">${[['Excel (.xlsx)', 'Muestras, análisis y estados'], ['CSV', 'Para R, Python o tablas de papers'], ['GeoJSON', 'Para QGIS'], ['Respaldo cifrado', 'Copia completa del proyecto']].map(([a, b]) => `<button class="mrow"><div><b>${a}</b><span>${b}</span></div>${ICON.chev}</button>`).join('')}</div>`,
    avanzar: () => '<h2>Marcar avance</h2><p class="note">Elige la fecha y, si quieres, agrega una nota o archivo. Se avisará a los miembros del proyecto.</p><button class="btn pri block">Marcar como hecho hoy</button>',
    'nuevo-analisis': () => `<h2>Nuevo análisis</h2><div class="chips wrap">${TYPES.map((t) => `<button>${t}</button>`).join('')}</div><button class="btn pri block">Agregar</button>`,
    hija: () => `<h2>Muestra hija</h2><div class="chips wrap">${['Corte transparente', 'Polvo', 'Concentrado de circón', 'Montaje', 'Separado mineral'].map((t) => `<button>${t}</button>`).join('')}</div><button class="btn pri block">Crear</button>`,
    'nuevo-proyecto': () => '<h2>Nuevo proyecto</h2><label class="fl"><span>Nombre</span><input placeholder="Ej. FONDECYT 2027"></label><button class="btn pri block">Crear proyecto cifrado</button>',
  };
  function openSheet(k) { $('#sheet-in').innerHTML = `<div class="grab"></div>${SHEETS[k] ? SHEETS[k]() : ''}`; $('#sheet').hidden = false; $$('#sheet-in .chips button').forEach((b) => b.addEventListener('click', () => b.classList.toggle('on'))); }
  document.addEventListener('click', (e) => {
    const sh = e.target.closest('[data-sheet]'); if (sh) { e.preventDefault(); openSheet(sh.dataset.sheet); return; }
    if (e.target.closest('[data-close]')) $('#sheet').hidden = true;
    const g = e.target.closest('[data-go]'); if (g) location.hash = g.dataset.go;
  });

  function route() {
    $('#sheet').hidden = true;
    const [a, b] = location.hash.replace(/^#\/?/, '').split('/');
    const tab = { muestras: 'muestras', mapa: 'mapa', perfil: 'perfil' }[a] || (a ? '' : 'inicio');
    $$('.tabs [data-tab]').forEach((x) => x.classList.toggle('on', x.dataset.tab === tab));
    document.body.dataset.r = a || 'inicio';
    if (a === 'p') project(b); else if (a === 's') sample(b); else if (a === 'muestras') samples(); else if (a === 'nueva') newSample(); else if (a === 'mapa') map(); else if (a === 'perfil') profile(); else if (a === 'qr') qr(b); else if (a === 'bienvenida') { ob.step = 0; onboarding(); } else if (a === 'importar') importer(b); else home();
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route); route();
})();
