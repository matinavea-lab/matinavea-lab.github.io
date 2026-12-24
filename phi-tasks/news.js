// Novedades de cada actualización. Para agregar una: poner la nueva arriba de la lista, con fecha (id) más reciente.
(() => {
  const APP = 'Novedades de Deltask';
  const SEEN = 'phi-news-seen';
  const NEWS = [
    { id: '2026-12-24', title: 'Deltask renovado', items: [
      ['Escribe todo de una vez', 'Pon fecha, hora, etiqueta y duración en el mismo texto: "revisar capítulo mañana 10:00 #tesis 45 min". Debajo ves cómo se va a guardar. Con el micrófono puedes dictarla.'],
      ['Agenda del día', 'Con "Agenda" ves tu día por horas: las tareas con hora quedan fijas y el resto se acomoda en los huecos. Toca un bloque para darle hora.'],
      ['Más tarde y plantillas', 'En el detalle de una tarea: "Más tarde" la mueve a mañana, al lunes o a otra fecha. Si tiene subtareas, guárdala como plantilla y créala de nuevo con "Desde una plantilla".'],
      ['Hitos', 'En Metas marca tus entregas importantes con fecha (un capítulo, un congreso) y asígnales tareas para ver su avance.'],
      ['Revisión semanal e informe del mes', 'En Resumen: repasa la semana y ordena lo pendiente en 5 minutos. Al empezar cada mes verás el informe del anterior.'],
      ['Tu foco por etiqueta', 'Resumen muestra a qué etiquetas y tareas le dedicaste tus pomodoros, y si tus estimaciones de tiempo son acertadas.'],
      ['Más claro', 'Títulos en español, un color por sección, números más grandes y botones (i) con las explicaciones.'],
    ] },
    { id: '2026-12-21', title: 'Tu perfil, más ordenado', items: [
      ['Una cinta con las secciones', 'Al tocar tu inicial arriba se abre una cinta a la derecha con todas las secciones del perfil.'],
      ['Una ventana por sección', 'Toca una sección para abrir solo esa. Con "‹ Perfil" vuelves a la lista, y deslizando la cinta hacia la derecha la cierras.'],
    ] },
    { id: '2026-12-11d', title: 'Subtareas más prácticas', items: [
      ['Se completa sola', 'Al marcar la última subtarea, la tarea queda hecha. Si desmarcas una, se reabre.'],
      ['% de avance', 'Junto al nombre de cada tarea ves el porcentaje de subtareas listas.'],
      ['Ordena las subtareas', 'Arrastra el asa ⋮⋮ para cambiar su orden. Las tareas se ordenan manteniéndolas presionadas y moviéndolas.'],
      ['Proyectos abajo', 'Los proyectos colaborativos ahora tienen su botón en la barra de abajo.'],
    ] },
    { id: '2026-12-11c', title: 'Proyectos colaborativos', items: [
      ['Trabaja en equipo', 'Con el botón Proyectos de la barra de abajo: crea un proyecto e invita con un código por WhatsApp. Cada tarea tiene responsable, fecha límite, estado, pasos y comentarios.'],
      ['Tus tareas en Hoy', 'Lo que te asignan con fecha aparece en Hoy, bajo "De tus proyectos". Puedes apagarlo en Perfil → Preferencias.'],
      ['Avisos', 'Te avisa cuando te asignan una tarea, cuando alguien termina una y el día antes y el día de la fecha límite (activa los avisos en Perfil → Cuenta).'],
    ] },
    { id: '2026-12-11b', title: 'Ajustes ahora es Perfil', items: [
      ['Tu perfil arriba a la derecha', 'Donde estaba la ruedita ahora aparece tu inicial. Ahí está todo lo que antes era Ajustes.'],
      ['Más ordenado', 'Secciones claras: Cuenta, Preferencias, Tema, Privacidad y seguridad, Datos y respaldo, y Acerca de Deltask.'],
    ] },
    { id: '2026-12-11', title: 'Entra con tu cuenta desde el inicio', items: [
      ['Sin repetir la bienvenida', 'Si reinstalas Deltask o lo abres en otro teléfono, toca "Iniciar sesión" en la primera pantalla: vuelven tus tareas, tu nombre y tus etiquetas, sin responder las preguntas otra vez.'],
    ] },
    { id: '2026-12-10', title: 'Ícono nuevo para Deltask', items: [
      ['Nuevo diseño', 'El clasto entre líneas de foliación ahora lleva arriba un símbolo de lo que hace la app.'],
      ['Ícono en tu pantalla de inicio', 'Para verlo, borra el ícono antiguo (tus datos no se borran) y vuelve a agregarlo desde Safari: Compartir → Agregar a Inicio.'],
    ] },
    { id: '2026-12-09c', title: 'Phi Tasks ahora se llama Deltask', items: [
      ['Nuevo nombre, misma app', 'Tus tareas, tu cuenta y tu link siguen iguales. Solo cambian el nombre y el ícono, ahora con el clasto δ.'],
      ['Ícono en tu pantalla de inicio', 'Para ver el nombre y el ícono nuevos, borra el ícono antiguo (no se borran tus datos) y vuelve a agregarlo desde Safari: Compartir → Agregar a Inicio.'],
    ] },
    { id: '2026-12-09b', title: 'Pega los pasos que te dio la IA', items: [
      ['Pegar pasos desde la IA', 'Bajo "Nueva tarea" toca ✦ Pegar pasos desde la IA. Pega la lista que te dio ChatGPT, Claude u otra y cada paso queda como subtarea.'],
      ['Instrucción lista para copiar', 'Le pide a la IA que te ordene los pasos para hacer tú la tarea, no que la haga por ti.'],
      ['Elige cuáles', 'Antes de crear la tarea puedes desmarcar los pasos que no quieras.'],
      ['También en tareas existentes', 'Abre una tarea y usa "Pegar pasos desde la IA" para sumarle subtareas.'],
    ] },
    { id: '2026-12-09', title: 'Pomodoro con avisos y tu cuenta', items: [
      ['Foco hasta las HH:MM', 'Al iniciar un pomodoro queda un aviso fijo con la hora en que termina.'],
      ['Aviso al terminar', 'Te llega una notificación con un consejo para la pausa, aunque cierres la app. Requiere cuenta y avisos activados.'],
      ['Respaldo y sincronización', 'Con tu cuenta, tus tareas quedan respaldadas y cifradas.'],
      ['Salud se mudó a Sigma Fit', 'Agua, sueño y ánimo ahora están en Sigma Fit. Exporta tus datos desde Ajustes.'],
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
