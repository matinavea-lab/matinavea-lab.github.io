// Novedades de cada actualización. Para agregar una: poner la nueva arriba de la lista, con fecha (id) más reciente.
(() => {
  const APP = 'Novedades de Sigma Fit';
  const SEEN = 'sigma-news-seen';
  const NEWS = [
    { id: '2026-12-24', title: 'Entrenar y ver tu avance', items: [
      ['Tarjetas más compactas', 'Los ejercicios de la sesión ocupan menos alto de pantalla, con un fondo tenue de foliación y un porfiroclasto σ.'],
      ['El ejercicio que estás haciendo', 'La tarjeta del ejercicio en curso se destaca con un borde verde hasta que terminas todas sus series.'],
      ['Notas por ejercicio', 'Toca el ícono de la libreta, junto a los tres puntos, para anotar algo del ejercicio (por ejemplo, otra máquina u otro gimnasio). Se pone verde cuando tiene nota y la verás cada vez que lo hagas.'],
      ['Mis rutinas', 'En Progreso, elige una rutina y mira cómo evoluciona cada vez que la haces: series, kilos o duración.'],
      ['Duración en horas', 'Pasados los 60 minutos, el tiempo de la sesión se muestra en horas y minutos.'],
      ['Compartir cuando quieras', 'Si tocas "No compartir" por error, puedes volver a compartir. Y desde el historial de Entreno puedes compartir cualquier sesión en la Comunidad.'],
    ] },
    { id: '2026-12-23b', title: 'Dibujos propios de cada ejercicio', items: [
      ['Monitos animados', 'Los 128 ejercicios tienen ahora un dibujo del mismo estilo que muestra el movimiento, con la parte que trabaja en verde.'],
      ['Mapa muscular', 'Toca un ejercicio para ver qué músculos trabaja, de frente y de espalda: el principal en verde fuerte y los secundarios en verde suave.'],
      ['Explorar ejercicios', 'Al final de Entreno puedes ver todos los ejercicios, buscarlos y filtrarlos por zona, sin crear una rutina.'],
      ['¿Falta alguno?', 'Desde el explorador puedes sugerir un ejercicio que no esté y lo agregamos.'],
    ] },
    { id: '2026-12-23', title: 'Entrenar más cómodo', items: [
      ['Avance de la rutina', 'Arriba de tu sesión, una barra con el % de series hechas.'],
      ['Tipo de serie', 'Toca el número de cada serie para marcarla: σ de trabajo, C calentamiento, D dropset o F al fallo. El calentamiento no suma a tu volumen ni a tus récords.'],
      ['Tarjetas más limpias', 'Cada ejercicio muestra solo lo necesario: objetivo, descanso y cuántas series llevas.'],
      ['Descanso', 'Los botones ±15 s ahora responden al tocarlos, y cuando termina el descanso aparece un aviso grande con vibración y sonido.'],
      ['Tus rutinas en Hoy', 'En dos columnas, listas para empezar.'],
      ['72 ejercicios nuevos', 'Más variantes de pecho, espalda, hombros, brazos, piernas, glúteos, core y cardio.'],
    ] },
    { id: '2026-12-22', title: 'Sigma Fit más simple', items: [
      ['Hoy, al grano', 'Tu semana de entrenos en grande, tus rutinas listas para empezar y tu alimentación del día con un botón para agregar comida.'],
      ['Entreno ordenado', 'Dos botones: "Nueva rutina" y "Registrar actividad". Gym y deportes ahora están en un solo historial, con filtro.'],
      ['Progreso por mes', 'Un calendario del mes con tus días entrenados, números grandes comparados con el mes anterior y una tarjeta para ver cómo avanza cada ejercicio o tu peso.'],
      ['Reporte mensual', 'Volumen por semana, series por músculo y deportes quedan en el reporte del mes, que aparece al cerrar cada mes o desde "Ver reporte".'],
      ['Botón (i)', 'Toca la (i) de cualquier tarjeta para saber qué significa ese número.'],
      ['Menos cosas', 'Se quitó el registro de sueño y ánimo, y las ideas de recetas ahora están al final de Comida.'],
    ] },
    { id: '2026-12-21', title: 'Tu perfil, más ordenado', items: [
      ['Una cinta con las secciones', 'Al tocar tu inicial arriba se abre una cinta a la derecha con todas las secciones del perfil.'],
      ['Una ventana por sección', 'Toca una sección para abrir solo esa. Con "‹ Perfil" vuelves a la lista, y deslizando la cinta hacia la derecha la cierras.'],
    ] },
    { id: '2026-12-11b', title: 'Ajustes ahora es Perfil', items: [
      ['Tu perfil arriba a la derecha', 'Donde estaba la ruedita ahora aparece tu inicial o tu foto. Ahí está todo lo que antes era Ajustes.'],
      ['Más ordenado', 'Secciones claras: Cuenta, Preferencias, Tema, Privacidad y seguridad, Datos y respaldo, y Acerca de Sigma Fit.'],
      ['Foto de perfil', 'Toca tu círculo en Perfil para poner una foto. Se ve arriba a la derecha y, si usas la comunidad, junto a tus publicaciones.'],
    ] },
    { id: '2026-12-10', title: 'Ícono nuevo para Sigma Fit', items: [
      ['Nuevo diseño', 'El clasto entre líneas de foliación ahora lleva arriba un símbolo de lo que hace la app.'],
      ['Ícono en tu pantalla de inicio', 'Para verlo, borra el ícono antiguo (tus datos no se borran) y vuelve a agregarlo desde Safari: Compartir → Agregar a Inicio.'],
    ] },
    { id: '2026-12-09b', title: 'Comunidad más simple: comparte lo que entrenas', action: { label: 'Ver comunidad', run: 'community' }, items: [
      ['Se comparte solo', 'Al terminar una sesión, quienes te siguen ven "hiciste Torso A hoy" con duración, series y volumen. Puedes tocar "No compartir" al final de la sesión o apagarlo en tu perfil.'],
      ['Ver rutina', 'Toca una publicación para ver lo que hizo, serie por serie, y copiarla para entrenar ahora o guardarla.'],
      ['Menos botones', 'Ejercicio y Comidas arriba como pestañas, buscador más chico y tu perfil en tu foto.'],
      ['Seguidores y siguiendo', 'En cualquier perfil toca esos números para ver la lista y abrir cada perfil.'],
    ] },
    { id: '2026-12-09', title: 'Deportes más claros y recetas en la comunidad', action: { label: 'Ver comunidad', run: 'community' }, items: [
      ['Deportes en lista', 'Elige el deporte de una lista con íconos simples.'],
      ['Calorías editables', 'Toca ⓘ para ver cómo se calculan. Si tu reloj o tu celular te dio otro valor, escríbelo.'],
      ['Comunidad de recetas', 'Desliza entre Ejercicio y Comidas. Publica tus recetas y guarda las de otros.'],
      ['Borrar deslizando', 'Desliza a la izquierda una actividad o sesión para eliminarla. Todas las ventanas tienen ✕.'],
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
