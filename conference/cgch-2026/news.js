// Novedades de cada actualización. Para agregar una: ponerla arriba de la lista, con fecha (id) más reciente.
(() => {
  const SEEN = 'cgch-news-seen';
  const EN = (() => { try { return localStorage.getItem('conf-lang') === 'en'; } catch (e) { return false; } })();
  const L = (es, en) => (EN ? en : es);
  const NEWS = [
    { id: '2026-12-17', title: 'Cambios del viernes', items: [
      ['Dos charlas intercambian horario', 'En el Auditorio Esteban Rodríguez Cairo (sesión AT7.7), la charla de Jesús Muñoz pasa a las 12:00 y la de Carolina Peña Raddatz a las 12:40. Están marcadas con ↻.'],
      ['Clausura a las 17:00', 'La ceremonia de clausura vuelve a las 17:00 en el Aula Magna; la hora de término está por confirmar.'],
    ], en: { title: 'Friday changes', items: [
      ['Two talks swap times', 'In the Esteban Rodríguez Cairo Auditorium (session AT7.7), Jesús Muñoz’s talk moves to 12:00 and Carolina Peña Raddatz’s to 12:40. Both are marked with ↻.'],
      ['Closing at 17:00', 'The closing ceremony is back at 17:00 in the Aula Magna; the end time is to be confirmed.'],
    ] } },
    { id: '2026-12-15b', title: 'Reunión Andean Geology cambia de sala', items: [
      ['Nueva sala', 'La reunión de Andean Geology de hoy martes a las 13:00 pasa del Pabellón GG al Auditorio Hugo Campos, en el Edificio Pugín. Aviso de la organización de la reunión.'],
    ], en: { title: 'Andean Geology meeting moves room', items: [
      ['New room', 'Today’s Andean Geology meeting (Tuesday, 13:00) moves from Pabellón GG to the Hugo Campos Auditorium in the Pugín Building, as announced by the meeting organizers.'],
    ] } },
    { id: '2026-12-15', title: 'Tu agenda parte por lo que viene', items: [
      ['Próximas', 'En Mi agenda, la lista ahora muestra solo las charlas que aún no terminan, así no tienes que bajar para encontrar las de hoy.'],
      ['Anteriores', 'Las charlas que ya pasaron se van solas a la pestaña Anteriores, con la más reciente arriba. Tus notas siguen ahí.'],
    ], en: { title: 'Your agenda starts with what is next', items: [
      ['Upcoming', 'In My agenda, the list now shows only talks that have not ended yet, so you do not have to scroll to find today’s.'],
      ['Past', 'Talks that are over move to the Past tab on their own, most recent first. Your notes stay there.'],
    ] } },
    { id: '2026-12-14b', title: 'Mapa satelital', items: [
      ['Mira el campus desde arriba', 'El mapa de "Ir a la sala" ahora muestra la imagen satelital del campus Isla Teja, con la ruta a pie, los números y los nombres de los edificios encima.'],
      ['Satélite o plano', 'Con el botón de arriba a la derecha vuelves al plano de siempre. La app recuerda cuál prefieres.'],
      ['Sin señal', 'Las zonas del mapa que ya viste quedan guardadas para usarlas sin internet en el campus.'],
    ], en: { title: 'Satellite map', items: [
      ['See the campus from above', 'The "Go to room" map now shows the satellite image of the Isla Teja campus, with the walking route, numbers and building names on top.'],
      ['Satellite or plan', 'Use the button at the top right to go back to the usual plan. The app remembers your choice.'],
      ['Offline', 'Map areas you have already viewed are saved so you can use them without internet on campus.'],
    ] } },
    { id: '2026-12-14', title: 'Programa actualizado (14 dic)', items: [
      ['Cambios del congreso', 'Cargamos el cronograma publicado por la organización el 14 de diciembre: 6 charlas cambiaron de día, hora o sala, 2 son nuevas y 8 ya no aparecen. La clausura del viernes pasa a las 18:30.'],
      ['Fíjate en el símbolo', '↻ cambió de horario o sala, ✦ es nueva y ✕ ya no aparece. Al abrir la charla ves qué tenía antes. Las tachadas siguen en tu agenda para que sepas que se cayeron.'],
      ['Avisos al día', 'Si tienes avisos activados, se reprograman solos con los horarios nuevos.'],
    ], en: { title: 'Updated program (Dec 14)', items: [
      ['Congress changes', 'We loaded the schedule published by the organizers on December 14: 6 talks changed day, time or room, 2 are new and 8 are no longer listed. Friday’s closing moves to 18:30.'],
      ['Look for the symbol', '↻ time or room changed, ✦ new, ✕ no longer listed. Open the talk to see what it was before. Crossed-out talks stay in your agenda so you know they were dropped.'],
      ['Reminders up to date', 'If reminders are on, they are rescheduled automatically.'],
    ] } },
    { id: '2026-12-13b', title: 'Cómo llegar de una charla a la otra', items: [
      ['Traslados en tu agenda', 'Entre dos charlas seguidas de tu lista ves de qué sala a cuál te mueves, cuántos minutos caminas y cuánto tiempo tienes. Si no alcanzas, te avisa.'],
      ['Botón Moverse', 'Abre el mapa con la ruta a pie ya marcada desde la sala de la charla anterior hasta la siguiente.'],
    ], en: { title: 'Getting from one talk to the next', items: [
      ['Moves in your agenda', 'Between two consecutive talks in your list you see which room you move to, how many minutes you walk and how much time you have. If you will not make it, you get a warning.'],
      ['Go button', 'Opens the map with the walking route from the previous talk’s room to the next one.'],
    ] } },
    { id: '2026-12-13a', title: 'Agenda en vista semanal y nombres en el mapa', items: [
      ['Vista Semana', 'En Mi agenda elige Lista o Semana: la semana muestra tus charlas como un calendario, una columna por día, con los choques marcados y una línea en la hora actual.'],
      ['Nombres en el mapa', 'El mapa de rutas muestra el nombre de cada edificio junto a su número.'],
    ], en: { title: 'Weekly agenda view and names on the map', items: [
      ['Week view', 'In My agenda choose List or Week: the week shows your talks as a calendar, one column per day, with overlaps marked and a line at the current time.'],
      ['Names on the map', 'The route map shows each building name next to its number.'],
    ] } },
    { id: '2026-12-12f', title: 'Bienvenida, idioma y avisos de la organización', items: [
      ['Español o English', 'Elige el idioma de la app en la bienvenida de Conference o en Mapa y más. El programa se muestra tal como lo publicó el congreso.'],
      ['Cambios de sala u horario', 'Ante cualquier cambio o error en el programa, el contacto es la organización del congreso; cada charla tiene el enlace.'],
    ], en: { title: 'Welcome, language and organizer contact', items: [
      ['Español or English', 'Choose the app language in the Conference welcome or in Map & more. The program is shown as published by the congress.'],
      ['Room or time changes', 'For any change or error in the program, contact the congress organizers; each talk has the link.'],
    ] } },
    { id: '2026-12-12e', title: 'Ahora dentro de Conference', items: [
      ['Una sola app', 'El programa del congreso ahora vive dentro de Conference: la flecha arriba a la izquierda te lleva a la lista de eventos.'],
      ['Instálala de nuevo', 'Si tenías el congreso en tu pantalla de inicio, bórralo y agrega Conference. Tu agenda, notas y avisos se mantienen.'],
    ], en: { title: 'Now inside Conference', items: [
      ['One app', 'The congress program now lives inside Conference: the arrow at the top left takes you to the list of events.'],
      ['Install it again', 'If you had the congress on your Home Screen, remove it and add Conference. Your agenda, notes and reminders are kept.'],
    ] } },
    { id: '2026-12-12d', title: 'Tema nuevo y mucho más', items: [
      ['Tema nuevo', 'Azul noche con letra Raleway, y un ícono con el símbolo de rumbo y manteo.'],
      ['Plenarias y conferencias especiales', 'Ahora son charlas: puedes buscarlas, marcarlas con ★ y recibir su aviso.'],
      ['Actividades y reuniones', 'Acreditación, ceremonias, foto oficial, documental, cena, teatro y reuniones están en Mapa y más, y se pueden agregar a tu agenda.'],
      ['Mis notas', 'Cada charla tiene un espacio para tus apuntes. Desde Mi agenda puedes compartirlos todos.'],
      ['Todas las sesiones', 'En Charlas toca "Ver todas las sesiones" para recorrerlas por área.'],
      ['Agenda por link', 'Al compartir tu agenda va un link: quien lo abre ve tus charlas y puede agregarlas a la suya.'],
      ['Probar aviso', 'Con los avisos activados, el botón Probar te manda una notificación en 1 a 2 minutos.'],
      ['Mapa más completo', 'Se suman el Pabellón GG, el Cine Club, las canchas y el Parque Saval (los tres primeros, ubicación aproximada).'],
    ] },
    { id: '2026-12-12c', title: 'Avisos en iPhone', items: [
      ['Instala la app primero', 'En iPhone los avisos solo funcionan con la app en tu pantalla de inicio: Compartir → Agregar a inicio, y ábrela desde ese ícono. En Mi agenda verás los pasos.'],
    ] },
    { id: '2026-12-12b', title: 'Avisos y cómo llegar a cada sala', items: [
      ['Avisos antes de cada charla', 'En Mi agenda toca Activar: te llega una notificación 5, 10 o 15 min antes de cada charla marcada, y antes de la sesión de tus pósters, aunque la app esté cerrada. En iPhone, primero agrega la app a tu pantalla de inicio.'],
      ['Ir a la sala', 'En cada charla toca "Ir a la sala": un mapa del campus marca la ruta a pie y cuántos minutos te toma.'],
      ['Desde donde estés', 'La ruta parte de la sala de tu charla anterior, del edificio que elijas o de tu ubicación GPS.'],
      ['Mapa del campus', 'En Mapa y más → Cómo llegar a cada edificio, toca un número para ver la ruta.'],
    ] },
    { id: '2026-12-12', title: 'Nueva cara y programa más completo', items: [
      ['Colores nuevos', 'Paleta cálida de beige, durazno y siena, también en modo oscuro.'],
      ['Diseño más limpio', 'Menos cajas y globos: las charlas se separan con líneas finas y se leen mejor.'],
      ['5 charlas que faltaban', 'Estaban en la grilla diaria del programa pero no en el listado por sesión. Ya aparecen en Charlas y en Ahora.'],
      ['Novedades', 'Cada vez que la app cambie verás este aviso. Puedes volver a verlo en Mapa y más.'],
    ] },
  ];
  let firstVisit = false; try { firstVisit = !localStorage.getItem('cgch26') && !localStorage.getItem(SEEN); } catch (e) {}
  const CSS = `
.news-dlg { border: 0; padding: 0; background: transparent; max-width: min(420px, calc(100vw - 32px)); width: 100%; color: var(--ink); }
.news-dlg::backdrop { background: rgba(40,20,10,.45); }
.news-card { position: relative; background: var(--bg); border-radius: 18px; padding: 22px 20px 18px; max-height: 80vh; overflow-y: auto; }
.news-x { position: absolute; top: 10px; right: 10px; width: 36px; height: 36px; border: 0; background: none; color: var(--muted); font: 400 24px/1 system-ui, sans-serif; }
.news-tag { font-size: 13px; color: var(--primary); font-weight: 600; margin: 0 40px 4px 0; }
.news-card h2 { font-size: 21px; line-height: 1.25; margin: 0 40px 10px 0; font-weight: 600; }
.news-list { list-style: none; margin: 0; padding: 0; }
.news-list li { padding: 10px 0; border-top: 1px solid var(--line); font-size: 15px; line-height: 1.4; }
.news-list b { display: block; font-weight: 600; }
.news-list span { color: var(--muted); font-size: 14px; }
.news-more { margin: 12px 0 0; font-size: 13px; color: var(--muted); }
.news-x:focus:not(:focus-visible) { outline: none; }
.news-ok { display: block; width: 100%; margin-top: 16px; border: 0; border-radius: 999px; padding: 12px 16px; font: inherit; font-weight: 600; background: var(--primary); color: var(--on-primary); }`;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const setSeen = () => { try { localStorage.setItem(SEEN, NEWS[0].id); } catch (e) {} };
  const tr = (e) => (EN && e.en ? e.en : e);
  const fmt = (id) => { const [y, m, d] = id.slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString(EN ? 'en-US' : 'es-CL', { day: 'numeric', month: 'long' }); };
  const body = (e) => `<ul class="news-list">${e.items.map(([t, d]) => `<li><b>${esc(t)}</b><span>${esc(d)}</span></li>`).join('')}</ul>`;
  function open(list, all) {
    if (!document.getElementById('news-css')) { const s = document.createElement('style'); s.id = 'news-css'; s.textContent = CSS; document.head.appendChild(s); }
    let dlg = document.getElementById('news-dlg');
    if (!dlg) { dlg = document.createElement('dialog'); dlg.id = 'news-dlg'; dlg.className = 'news-dlg'; document.body.appendChild(dlg); }
    dlg.innerHTML = `<div class="news-card"><button class="news-x" type="button" aria-label="${L('Cerrar', 'Close')}">×</button>
      ${all ? `<p class="news-tag">${L('Novedades', "What's new")}</p><h2>${L('Cambios en la app', 'Changes to the app')}</h2>${list.map((e) => `<p class="news-tag" style="margin-top:16px">${fmt(e.id)} · ${esc(tr(e).title)}</p>${body(tr(e))}`).join('')}`
        : list.map((e, i) => `<p class="news-tag"${i ? ' style="margin-top:22px"' : ''}>${L('Nuevo', 'New')} · ${fmt(e.id)}</p><h2>${esc(tr(e).title)}</h2>${body(tr(e))}`).join('')}
      <button class="news-ok" type="button">${L('Entendido', 'Got it')}</button></div>`;
    const close = () => { setSeen(); dlg.close(); };
    dlg.querySelector('.news-x').onclick = close; dlg.querySelector('.news-ok').onclick = close;
    dlg.oncancel = setSeen; dlg.onclick = (e) => { if (e.target === dlg) close(); };
    if (!dlg.open) dlg.showModal();
  }
  window.showNews = ({ all = false } = {}) => {
    if (!NEWS.length) return;
    if (all) return open(NEWS, true);
    if (firstVisit) return setSeen(); // quien recién llega no necesita novedades
    let seen = ''; try { seen = localStorage.getItem(SEEN) || ''; } catch (e) {}
    const fresh = NEWS.filter((e) => e.id > seen);
    if (!fresh.length) return;
    const go = () => setTimeout(() => { if ($sheetClosed()) open(fresh, false); }, 600);
    const w = document.getElementById('welcome');
    if (w && w.open) addEventListener('welcome-closed', go, { once: true }); else setTimeout(() => { const w2 = document.getElementById('welcome'); if (w2 && w2.open) addEventListener('welcome-closed', go, { once: true }); else go(); }, 300);
  };
  const $sheetClosed = () => { const s = document.getElementById('sheet'); return !s || s.hidden; };
})();
