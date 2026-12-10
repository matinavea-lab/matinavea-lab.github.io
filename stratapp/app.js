// StratApp — apuntes de geología para terreno. Funciona sin conexión.
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const { CATS, NOTES, GLOSS, TIME, TIME_VERSION } = window.STRAT;
  const catById = (id) => CATS.find((c) => c.id === id);
  const noteById = (id) => NOTES.find((n) => n.id === id);
  const view = $('#view');
  const store = { get(k, d) { try { const v = localStorage.getItem('strat-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('strat-' + k, JSON.stringify(v)); } catch (e) {} } };

  // ---------- simbología litológica de cada categoría (como en una columna estratigráfica) ----------
  const PAT = {
    terreno: (c) => `<path d="M0 6h16M0 14h16" stroke="${c}" stroke-width="1.4"/>`,
    mineralogia: (c) => `<path d="M4 2l3 4-3 4-3-4zM12 8l3 4-3 4-3-4z" fill="none" stroke="${c}" stroke-width="1.2"/>`,
    ignea: (c) => `<path d="M4 2v6M1 5h6M12 9v6M9 12h6" stroke="${c}" stroke-width="1.4"/>`,
    sedimentaria: (c) => `<circle cx="3" cy="4" r="1.2" fill="${c}"/><circle cx="11" cy="7" r="1.2" fill="${c}"/><circle cx="6" cy="12" r="1.2" fill="${c}"/><circle cx="14" cy="14" r="1.2" fill="${c}"/>`,
    metamorfica: (c) => `<path d="M0 5q2-3 4 0t4 0 4 0 4 0M0 13q2-3 4 0t4 0 4 0 4 0" fill="none" stroke="${c}" stroke-width="1.3"/>`,
    estratigrafia: (c) => `<path d="M0 4h16M0 12h16M8 4v8M0 12v4M16 12v4" stroke="${c}" stroke-width="1.3"/>`,
    estructural: (c) => `<path d="M-2 10l12-12M4 18L18 4M12 20l8-8" stroke="${c}" stroke-width="1.3"/>`,
    economica: (c) => `<path d="M8 3l3 3-3 3-3-3z" fill="${c}"/><path d="M2 11l2 2-2 2-2-2zM14 11l2 2-2 2-2-2z" fill="${c}"/>`,
    paleontologia: (c) => `<path d="M3 11a5 5 0 0 1 10 0z" fill="none" stroke="${c}" stroke-width="1.3"/><path d="M8 6v5M5.2 7.3L6.5 11M10.8 7.3L9.5 11" stroke="${c}" stroke-width="1"/>`,
  };
  const bed = (cat, cls = '') => `<svg class="bed ${cls}" aria-hidden="true" preserveAspectRatio="none"><defs><pattern id="p-${cat.id}-${cls || 'x'}" width="16" height="16" patternUnits="userSpaceOnUse">${PAT[cat.id](cat.color)}</pattern></defs><rect width="100%" height="100%" fill="url(#p-${cat.id}-${cls || 'x'})"/></svg>`;

  // ---------- bloques de una ficha ----------
  function blocks(list) {
    return list.map(([k, a, b]) => {
      if (k === 'h') return `<h3>${esc(a)}</h3>`;
      if (k === 'p') return `<p>${esc(a)}</p>`;
      if (k === 'ul') return `<ul>${a.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
      if (k === 'ol') return `<ol>${a.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>`;
      if (k === 'fig') return STRAT.FIGS && STRAT.FIGS[a] ? `<figure class="fig">${STRAT.FIGS[a]()}</figure>` : '';
      if (k === 'tip') return `<aside class="tip"><b>En terreno</b>${esc(a)}</aside>`;
      if (k === 'tb') return `<div class="tbl" tabindex="0"><table><thead><tr>${a.map((x) => `<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${b.map((r) => `<tr>${r.map((x, i) => (i ? `<td>${esc(x)}</td>` : `<th scope="row">${esc(x)}</th>`)).join('')}</tr>`).join('')}</tbody></table></div>`;
      return '';
    }).join('');
  }
  const noteText = (n) => norm([n.t, n.r, ...n.b.flatMap(([, a, b]) => [a, b]).flat(2)].join(' '));

  // ---------- vistas ----------
  function home() {
    const q = store.get('q', '');
    view.innerHTML = `<header class="hero">
        <h1>StratApp</h1>
        <p>Apuntes de geología para consultar en terreno, sin señal.</p>
      </header>
      <label class="search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>
        <input id="q" type="search" placeholder="Buscar en apuntes y glosario" value="${esc(q)}" autocomplete="off" enterkeyhint="search"></label>
      <section id="results" aria-live="polite"></section>
      <section id="column" class="column" aria-label="Categorías">
        ${CATS.map((c, i) => { const n = NOTES.filter((x) => x.cat === c.id).length; return `<a class="layer" href="#/c/${c.id}" style="--h:${56 + ((i * 7) % 3) * 8}px">
          ${bed(c)}<div class="layer-txt"><b>${esc(c.name)}</b><span>${esc(c.short)} · ${n} ${n === 1 ? 'ficha' : 'fichas'}</span></div></a>`; }).join('')}
      </section>
      <footer class="foot"><a href="#/acerca">Acerca de StratApp</a></footer>`;
    const run = () => { const v = $('#q').value; store.set('q', v); renderResults(v); };
    $('#q').addEventListener('input', run);
    renderResults(q);
  }
  function renderResults(q) {
    const box = $('#results'), col = $('#column'); const t = norm(q).trim();
    if (!t) { box.innerHTML = ''; col.hidden = false; return; }
    col.hidden = true;
    const words = t.split(/\s+/);
    const hit = (s) => words.every((w) => s.includes(w));
    const notes = NOTES.filter((n) => hit(noteText(n))).sort((a, b) => (hit(norm(b.t)) ? 1 : 0) - (hit(norm(a.t)) ? 1 : 0));
    const gl = GLOSS.filter(([term, def]) => hit(norm(term + ' ' + def))).sort((a, b) => (norm(b[0]).startsWith(t) ? 1 : 0) - (norm(a[0]).startsWith(t) ? 1 : 0));
    box.innerHTML = (gl.length ? `<h2 class="sub">Glosario</h2><div class="list">${gl.slice(0, 8).map(glossRow).join('')}</div>` : '')
      + (notes.length ? `<h2 class="sub">Apuntes</h2><div class="list">${notes.map(noteRow).join('')}</div>` : '')
      + (!gl.length && !notes.length ? `<p class="empty">No encontré "${esc(q)}". Prueba con otra palabra o sin tildes.</p>` : '');
  }
  const noteRow = (n) => { const c = catById(n.cat); return `<a class="row" href="#/f/${n.id}"><i class="dot" style="background:${c.color}"></i><div><b>${esc(n.t)}</b><span>${esc(c.name)} · ${esc(n.r)}</span></div></a>`; };
  const glossRow = ([term, def, ref]) => `<details class="gl"><summary>${esc(term)}</summary><p>${esc(def)}</p>${ref && noteById(ref) ? `<a href="#/f/${ref}">Ver ficha: ${esc(noteById(ref).t)}</a>` : ''}</details>`;

  function category(id) {
    const c = catById(id); if (!c) return home();
    const list = NOTES.filter((n) => n.cat === id);
    view.innerHTML = `<a class="back" href="#/">Apuntes</a>
      <header class="cat-h">${bed(c, 'band')}<h1>${esc(c.name)}</h1><p>${esc(c.short)}</p></header>
      <div class="list">${list.map((n, i) => `<a class="row" href="#/f/${n.id}"><span class="num">${i + 1}</span><div><b>${esc(n.t)}</b><span>${esc(n.r)}</span></div></a>`).join('')}</div>`;
  }

  function note(id) {
    const n = noteById(id); if (!n) return home();
    const c = catById(n.cat), list = NOTES.filter((x) => x.cat === n.cat), i = list.indexOf(n);
    const prev = list[i - 1], next = list[i + 1];
    view.innerHTML = `<a class="back" href="#/c/${c.id}">${esc(c.name)}</a>
      <article class="note" style="--cat:${c.color}">
        <header><h1>${esc(n.t)}</h1><p class="lead">${esc(n.r)}</p></header>
        ${blocks(n.b)}
      </article>
      <nav class="pager">${prev ? `<a href="#/f/${prev.id}"><span>Anterior</span>${esc(prev.t)}</a>` : '<span></span>'}${next ? `<a class="nx" href="#/f/${next.id}"><span>Siguiente</span>${esc(next.t)}</a>` : ''}</nav>`;
    store.set('last', id);
  }

  function glossary() {
    const q = store.get('gq', '');
    view.innerHTML = `<header class="page-h"><h1>Glosario</h1><p>${GLOSS.length} términos. Toca uno para ver su definición.</p></header>
      <label class="search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>
        <input id="gq" type="search" placeholder="Buscar un término" value="${esc(q)}" autocomplete="off" enterkeyhint="search"></label>
      <div id="gl"></div>`;
    const draw = () => {
      const t = norm($('#gq').value).trim(); store.set('gq', $('#gq').value);
      const items = GLOSS.filter(([term, def]) => !t || norm(term).includes(t) || norm(def).includes(t)).sort((a, b) => a[0].localeCompare(b[0], 'es'));
      if (!items.length) { $('#gl').innerHTML = '<p class="empty">Sin resultados. Prueba sin tildes o con otra palabra.</p>'; return; }
      if (t) { $('#gl').innerHTML = `<div class="list">${items.map(glossRow).join('')}</div>`; return; }
      const groups = {};
      items.forEach((it) => { const l = norm(it[0])[0].toUpperCase(); (groups[l] = groups[l] || []).push(it); });
      $('#gl').innerHTML = Object.keys(groups).map((l) => `<h2 class="letter">${l}</h2><div class="list">${groups[l].map(glossRow).join('')}</div>`).join('');
    };
    $('#gq').addEventListener('input', draw); draw();
  }

  function timeScale() {
    const open = new Set(store.get('topen', ['Fanerozoico', 'Cenozoico', 'Mesozoico']));
    const rows = (list, depth) => list.map(([lvl, name, base, color, kids]) => {
      const has = kids && kids.length, isOpen = open.has(name);
      return `<div class="tnode lvl-${lvl}">
        <button type="button" class="trow" ${has ? `data-t="${esc(name)}" aria-expanded="${isOpen}"` : 'disabled'} style="--c:${color};--d:${depth}">
          <i class="sw"></i><span class="tn">${esc(name)}</span><span class="ta">${esc(base)}</span>${has ? '<span class="chev" aria-hidden="true"></span>' : ''}</button>
        ${has && isOpen ? `<div class="tkids">${rows(kids, depth + 1)}</div>` : ''}</div>`;
    }).join('');
    view.innerHTML = `<header class="page-h"><h1>Tiempo geológico</h1><p>Edad de la base de cada unidad, en millones de años (Ma). Toca para desplegar.</p></header>
      <div class="tscale">${rows(TIME, 0)}</div>
      <p class="note-s">Fuente: Tabla Cronoestratigráfica Internacional, ${esc(TIME_VERSION)} (stratigraphy.org). "~" indica edad aproximada. Para rocas se dice Inferior/Superior; para tiempo, Temprano/Tardío.</p>`;
    $$('[data-t]', view).forEach((b) => b.addEventListener('click', () => { const n = b.dataset.t; open.has(n) ? open.delete(n) : open.add(n); store.set('topen', [...open]); timeScale(); }));
  }

  // ---------- escala en cm y norte para fotos ----------
  let compassOn = false, heading = null;
  function ruler() {
    const pxmm = store.get('pxmm', 0), label = store.get('label', '');
    if (!pxmm) return calibrate(true);
    const W = Math.min(window.innerWidth, 560) - 32, cm = Math.floor(W / (pxmm * 10));
    const ticks = []; for (let mm = 0; mm <= cm * 10; mm++) ticks.push(`<line x1="${mm * pxmm}" x2="${mm * pxmm}" y1="0" y2="${mm % 10 === 0 ? 22 : mm % 5 === 0 ? 15 : 9}"/>`);
    const nums = []; for (let c = 0; c <= cm; c++) nums.push(`<text x="${c * pxmm * 10}" y="36">${c}</text>`);
    const today = new Date().toLocaleDateString('es-CL', { day: 'numeric', month: 'short', year: 'numeric' });
    view.innerHTML = `<div class="photo-card">
        <svg class="ruler" width="${cm * pxmm * 10 + 12}" height="42" viewBox="-1 0 ${cm * pxmm * 10 + 12} 42" aria-label="Escala de ${cm} centímetros">${ticks.join('')}${nums.join('')}</svg>
        <div class="north"><svg id="arrow" viewBox="0 0 100 140" aria-hidden="true"><path d="M50 8 L78 112 L50 92 L22 112 Z" class="ar-l"/><path d="M50 8 L50 92 L22 112 Z" class="ar-d"/><text x="50" y="136" text-anchor="middle">N</text></svg>
          <p class="nlbl" id="nlbl">${compassOn ? 'Norte magnético (brújula)' : 'Norte: apunta el celular al norte'}</p></div>
        <input id="lbl" class="photo-lbl" value="${esc(label)}" placeholder="Rótulo: muestra, punto o unidad" maxlength="40">
        <p class="photo-date">${today}</p>
      </div>
      <div class="ruler-acts"><button type="button" class="btn" id="cmp">${compassOn ? 'Fijar flecha' : 'Usar brújula'}</button><button type="button" class="btn" id="cal">Calibrar escala</button></div>
      <p class="note-s">Pon el celular junto a la muestra y saca la foto con otro equipo. Si activas la brújula, la flecha gira hacia el norte magnético; aléjate de martillos y rocas magnéticas.</p>`;
    $('#lbl').addEventListener('input', (e) => store.set('label', e.target.value));
    $('#cal').addEventListener('click', () => calibrate(false));
    $('#cmp').addEventListener('click', toggleCompass);
    paintArrow();
  }
  function paintArrow() { const a = $('#arrow'); if (a) a.style.transform = compassOn && heading != null ? `rotate(${-heading}deg)` : ''; }
  function onOrient(e) {
    let h = null;
    if (typeof e.webkitCompassHeading === 'number') h = e.webkitCompassHeading;
    else if (e.absolute && typeof e.alpha === 'number') h = 360 - e.alpha;
    if (h == null) return;
    const so = (screen.orientation && screen.orientation.angle) || 0; heading = (h + so) % 360; paintArrow();
  }
  async function toggleCompass() {
    if (compassOn) { compassOn = false; window.removeEventListener('deviceorientation', onOrient); window.removeEventListener('deviceorientationabsolute', onOrient); heading = null; ruler(); return; }
    try {
      if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        const r = await DeviceOrientationEvent.requestPermission(); if (r !== 'granted') { toast('Sin permiso para usar la brújula'); return; }
      }
      if (!('DeviceOrientationEvent' in window)) { toast('Este equipo no tiene brújula disponible'); return; }
      compassOn = true;
      window.addEventListener('deviceorientationabsolute', onOrient); window.addEventListener('deviceorientation', onOrient);
      ruler();
      setTimeout(() => { if (compassOn && heading == null) { const l = $('#nlbl'); if (l) l.textContent = 'La brújula no responde en este equipo'; } }, 2500);
    } catch (e) { toast('No se pudo activar la brújula'); }
  }
  function calibrate(first) {
    let pxmm = store.get('pxmm', 0) || 6.0;
    view.innerHTML = `<header class="page-h"><h1>Calibrar escala</h1><p>${first ? 'Antes de usar la escala hay que ajustarla a tu pantalla. Se hace una sola vez.' : 'Ajusta hasta que el rectángulo mida igual que una tarjeta.'}</p></header>
      <p class="cal-help">Pon una tarjeta bancaria o carnet sobre la pantalla, alineado a la izquierda, y ajusta hasta que el ancho coincida exacto (8,56 cm).</p>
      <div class="card-out" id="card"><span>8,56 cm</span></div>
      <div class="cal-ctrl"><button type="button" class="btn sq" data-d="-0.05" aria-label="Más angosto">−</button>
        <input type="range" id="pxmm" min="3" max="10" step="0.01" value="${pxmm}" aria-label="Tamaño"><button type="button" class="btn sq" data-d="0.05" aria-label="Más ancho">+</button></div>
      <button type="button" class="btn pri block" id="ok">Listo</button>`;
    const draw = () => { const c = $('#card'); c.style.width = `${85.6 * pxmm}px`; c.style.height = `${53.98 * pxmm}px`; };
    $('#pxmm').addEventListener('input', (e) => { pxmm = +e.target.value; draw(); });
    $$('[data-d]').forEach((b) => b.addEventListener('click', () => { pxmm = Math.round((pxmm + +b.dataset.d) * 100) / 100; $('#pxmm').value = pxmm; draw(); }));
    $('#ok').addEventListener('click', () => { store.set('pxmm', pxmm); ruler(); });
    draw();
  }

  function about() {
    view.innerHTML = `<a class="back" href="#/">Apuntes</a>
      <header class="page-h"><h1>Acerca de StratApp</h1></header>
      <article class="note">
        <p>Apuntes breves para consultar durante el trabajo de terreno: petrología, estratigrafía, geología estructural, geología económica, paleontología, glosario, escala del tiempo geológico y una escala en centímetros con norte para fotos.</p>
        <p>Una vez abierta, funciona sin señal. Para tenerla siempre a mano, agrégala a la pantalla de inicio: en iPhone, Safari → Compartir → Agregar a Inicio; en Android, Chrome → ⋮ → Instalar app.</p>
        <p>Los contenidos son un resumen de apoyo y no reemplazan la bibliografía del curso. Si encuentras un error o quieres sugerir un tema, escríbelo en la página de la app.</p>
        <p class="note-s">Escala del tiempo: ${esc(TIME_VERSION)}. Hecha por Matías Navea · matinavea-lab · Todos los derechos reservados.</p>
        <p><a class="btn" href="../apps/stratapp/">Opinar o sugerir</a> <a class="btn" href="#" id="news-all">Novedades</a></p>
      </article>`;
    $('#news-all').addEventListener('click', (e) => { e.preventDefault(); if (window.showNews) showNews({ all: true }); });
  }

  // ---------- utilidades ----------
  let tt;
  function toast(m) { let t = $('#toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); } t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2600); }

  // ---------- rutas ----------
  function route() {
    const h = location.hash.replace(/^#\/?/, '');
    const [a, b] = h.split('/');
    const tab = a === 'glosario' ? 'glosario' : a === 'tiempo' ? 'tiempo' : a === 'regla' ? 'regla' : 'apuntes';
    $$('.tabs a').forEach((x) => x.classList.toggle('on', x.dataset.tab === tab));
    document.body.dataset.tab = tab;
    if (a !== 'regla' && compassOn) { compassOn = false; window.removeEventListener('deviceorientation', onOrient); window.removeEventListener('deviceorientationabsolute', onOrient); }
    if (a === 'c') category(b); else if (a === 'f') note(b); else if (a === 'glosario') glossary(); else if (a === 'tiempo') timeScale(); else if (a === 'regla') ruler(); else if (a === 'acerca') about(); else home();
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);
  route();

  if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  if (window.showNews) showNews({ isNew: !store.get('seen', false), actions: { qapf: () => { location.hash = '#/f/qapf-plutonicas'; } } });
  store.set('seen', true);
})();
