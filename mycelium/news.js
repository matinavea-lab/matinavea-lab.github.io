// Novedades de cada actualización. Para agregar una: poner la nueva arriba de la lista, con fecha (id) más reciente.
(() => {
  const APP = 'Novedades de Mycelium RP';
  const SEEN = 'myc-news-seen';
  const NEWS = [
    { id: '2026-12-21', title: 'Tu perfil, más a mano', items: [
      ['Una cinta con las opciones', 'Al tocar tu inicial en el inicio se abre una cinta a la derecha con tu nombre, la sincronización, la llave de recuperación y más.'],
      ['Desliza para cerrar', 'Desliza la cinta hacia la derecha o toca fuera de ella para cerrarla.'],
    ] },
    { id: '2026-12-11c', title: 'Resultados de laboratorio completos', items: [
      ['Todas las filas', 'Si una muestra tiene varios puntos de microsonda, granos o métodos, se guardan todos como una tabla dentro del análisis.'],
      ['Muestras de otros autores', 'Al importar una compilación puedes crear registros para los códigos que no están, con coordenadas, unidad y referencia.'],
      ['Sin duplicar', 'Si vuelves a importar la misma hoja, se reemplazan esos datos.'],
    ] },
    { id: '2026-12-11b', title: 'Importa tus planillas tal como están', items: [
      ['Cualquier formato', 'Encuentra sola la fila de encabezados aunque arriba haya títulos agrupadores, y puedes elegir la hoja del Excel.'],
      ['Reconoce más columnas', 'Nombres en español o inglés (Sample, Rock name, Easting, Northing…). Las columnas sí/no se vuelven análisis y las demás se guardan como campos nuevos del proyecto.'],
      ['Coordenadas UTM', 'Si la planilla trae Este y Norte, calcula latitud y longitud (WGS84; zona 19 Sur por defecto, se puede cambiar).'],
    ] },
    { id: '2026-12-11', title: 'Tus proyectos en todos tus equipos', items: [
      ['Sin repetir la bienvenida', 'Al entrar desde otro equipo, Mycelium primero trae tus proyectos de la cuenta; la bienvenida solo aparece si todavía no tienes ninguno.'],
    ] },
    { id: '2026-12-10', title: 'Mycelium RP ya funciona de verdad', items: [
      ['Cuenta y proyectos cifrados', 'Entras con tu cuenta de matinavea-lab. Cada proyecto se cifra en tu teléfono: el servidor solo guarda datos ilegibles.'],
      ['Equipo con roles', 'Invita con un link como editor o lector. Tú apruebas cada solicitud y tu teléfono le entrega la llave del proyecto.'],
      ['Muestras, análisis y submuestras', 'Código automático, GPS, fotos y una línea de tiempo por análisis: tomada, preparada, enviada y resultados.'],
      ['Importa lo que ya tienes', 'Planillas Excel o CSV, fotos que se asocian por su nombre y resultados de laboratorio por código.'],
      ['Funciona sin señal', 'En terreno se guarda en el teléfono y se sube al volver la conexión.'],
    ] },
  ];
  // ---------- Novedades: ventana al abrir la app después de una actualización ----------
  const CSS = `
.news-dlg { border: 0; padding: 0; background: transparent; max-width: min(420px, calc(100vw - 32px)); width: 100%; color: var(--text, #eee); }
.news-dlg::backdrop { background: rgba(0,0,0,.55); backdrop-filter: blur(2px); }
.news-card { position: relative; background: var(--surface-hi, var(--surface, #1c1c1c)); border: 1px solid var(--line, rgba(255,255,255,.08)); border-radius: 24px; padding: 22px 20px 18px; box-shadow: 0 24px 60px rgba(0,0,0,.45); font-family: inherit; }
.news-x { position: absolute; top: 12px; right: 12px; width: 34px; height: 34px; border-radius: 50%; border: 0; background: var(--surface-2, rgba(127,127,127,.18)); color: var(--text, #eee); font: 400 20px/1 system-ui, sans-serif; }
.news-tag { font-size: 13px; color: var(--accent, var(--muted, #999)); font-weight: 600; margin: 0 40px 6px 0; }
.news-card h2 { font-size: 21px; line-height: 1.25; margin: 0 40px 14px 0; font-weight: 700; }
.news-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 12px; }
.news-list li { display: grid; grid-template-columns: 10px 1fr; gap: 10px; font-size: 15px; line-height: 1.4; }
.news-list li::before { content: ''; width: 8px; height: 8px; border-radius: 50%; margin-top: 7px; background: var(--accent, currentColor); }
.news-list b { display: block; font-weight: 600; }
.news-list span { color: var(--muted, #aaa); font-size: 14px; }
.news-more { margin: 14px 0 0; font-size: 13px; color: var(--muted, #aaa); }
.news-x:focus:not(:focus-visible) { outline: none; }
.news-acts { display: flex; gap: 8px; margin-top: 18px; }
.news-acts button { flex: 1; border: 0; border-radius: 99px; padding: 12px 16px; font: inherit; font-weight: 600; background: var(--surface-2, rgba(127,127,127,.18)); color: var(--text, #eee); }
.news-acts .pri { background: var(--active, var(--accent, #fff)); color: var(--on-active, var(--on-accent, #000)); }`;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const getSeen = () => { try { return localStorage.getItem(SEEN) || ''; } catch (e) { return ''; } };
  const setSeen = (id) => { try { localStorage.setItem(SEEN, id); } catch (e) {} };
  const fmt = (id) => { const [y, m, d] = id.slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('es-CL', { day: 'numeric', month: 'long' }); };
  function open(list, actions, all) {
    if (!document.getElementById('news-css')) { const st = document.createElement('style'); st.id = 'news-css'; st.textContent = CSS; document.head.appendChild(st); }
    let dlg = document.getElementById('news-dlg');
    if (!dlg) { dlg = document.createElement('dialog'); dlg.id = 'news-dlg'; dlg.className = 'news-dlg'; document.body.appendChild(dlg); }
    const n = list[0], act = !all && n.action && actions[n.action.run] ? n.action : null;
    const body = (e) => `<ul class="news-list">${e.items.map(([t, d]) => `<li><div><b>${esc(t)}</b><span>${esc(d)}</span></div></li>`).join('')}</ul>`;
    dlg.innerHTML = `<div class="news-card" role="document">
      <button class="news-x" type="button" aria-label="Cerrar">×</button>
      <p class="news-tag">${all ? 'Novedades' : `Nuevo · ${fmt(n.id)}`}</p>
      <h2>${esc(all ? APP : n.title)}</h2>
      ${all ? list.map((e) => `<p class="news-tag" style="margin-top:14px">${fmt(e.id)} · ${esc(e.title)}</p>${body(e)}`).join('') : body(n)}
      ${!all && list.length > 1 ? `<p class="news-more">Y ${list.length - 1} ${list.length === 2 ? 'novedad anterior' : 'novedades anteriores'} que no habías visto.</p>` : ''}
      <div class="news-acts">${act ? `<button type="button" class="pri" data-go>${esc(act.label)}</button><button type="button" data-ok>Entendido</button>` : '<button type="button" class="pri" data-ok>Entendido</button>'}</div>
    </div>`;
    const close = () => { setSeen(NEWS[0].id); dlg.close(); };
    dlg.querySelector('.news-x').addEventListener('click', close);
    dlg.querySelector('[data-ok]').addEventListener('click', close);
    const g = dlg.querySelector('[data-go]'); if (g) g.addEventListener('click', () => { close(); setTimeout(() => actions[act.run](), 60); });
    dlg.addEventListener('cancel', () => setSeen(NEWS[0].id));
    dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });
    if (!dlg.open) dlg.showModal();
  }
  // isNew: quien recién instala no necesita novedades (ya ve la bienvenida)
  window.showNews = ({ isNew = false, actions = {}, all = false } = {}) => {
    if (!NEWS.length) return;
    if (all) { open(NEWS, actions, true); return; }
    if (isNew) { setSeen(NEWS[0].id); return; }
    const seen = getSeen();
    const fresh = NEWS.filter((e) => e.id > seen);
    if (!fresh.length) return;
    const tryOpen = (n = 0) => {
      if (document.querySelector('dialog[open]:not(#news-dlg)')) { if (n < 20) setTimeout(() => tryOpen(n + 1), 1500); return; }
      open(fresh.slice(0, 3), actions, false);
    };
    setTimeout(tryOpen, 900);
  };
})();
