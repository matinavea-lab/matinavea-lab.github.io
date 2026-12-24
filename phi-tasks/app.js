// Deltask — app de salud y productividad (PWA). Datos guardados en localStorage.
(() => {
  'use strict';
  const KEY = 'dia-app-v1';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const CHECK_SVG = '<svg viewBox="0 0 24 24"><path d="M6 12.5l4 4 8-9"/></svg>';
  const CHEVRON = '<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>';
  const TOMATO = '<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="7.5"/><path d="M12 9v4l2.5 2M9.5 3h5"/></svg>';
  const EST_OPTIONS = [5, 10, 15, 20, 25, 30, 45, 60, 90, 120, 180];
  const PROJECT_COLORS = ['#6EA1C0', '#C7B49F', '#8EBFA8', '#A9A3C4', '#D99A8F', '#9FB7C9'];
  const REPEAT_LABEL = { daily: 'Cada día', weekdays: 'Días hábiles', weekly: 'Cada semana' };

  // ---------- Estado ----------
  const defaults = () => ({
    v: 3,
    tasks: [],      // {id, title, date|null, est, done, doneOn, order, subs:[], focusMin, project, recurId}
    recurring: [],  // {id, title, est, project, subs:[títulos], rule, dow, start, made:{fecha:true}}
    projects: [],   // etiquetas: {id, name, color}
    profile: { name: '', occupation: '', onboarded: false },
    habits: [],     // {id, name, group, done: {fecha: true}}
    focus: {},      // {fecha: minutos}
    health: {},     // {fecha: {water, sleep, mood}}
    workdays: {},   // {fecha: {start: ms, end: ms|null}}
    settings: { focusMin: 25, breakMin: 5, waterGoal: 8, workStart: '09:00', workEnd: '18:00', workDays: [1, 2, 3, 4, 5], report: 'weekly', theme: 'auto' },
    timer: null,
    focusTask: null,
    lastProject: null,
    filter: 'all',
    schedule: false,
  });

  let state = load();
  function load() {
    let s = defaults();
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) { const parsed = JSON.parse(raw); s = Object.assign(defaults(), parsed, { v: parsed.v || 1 }); }
    } catch (e) { /* sin almacenamiento */ }
    return migrate(s);
  }
  function migrate(s) {
    const d = defaults();
    if (s.v < 2) {
      s.tasks = (s.tasks || []).map((t, i) => ({
        id: t.id || uid(), title: t.title || t.text || '', date: t.date || t.created || dayKey(),
        est: t.est || 25, done: !!t.done, doneOn: t.doneOn || null, order: t.order ?? i, subs: t.subs || [], focusMin: t.focusMin || 0,
      }));
      s.habits = (s.habits || []).map((h) => ({ ...h, group: h.group || 'morning' }));
    }
    s.tasks = s.tasks.map((t) => ({ project: null, recurId: null, ...t }));
    s.settings = { ...d.settings, ...s.settings };
    s.recurring ||= []; s.templates ||= []; s.milestones ||= []; s.focusLog ||= []; s.reviews ||= {}; s.goals ||= []; s.achievements ||= {}; s.workdays ||= {}; s.projects ||= []; s.profile = { ...d.profile, ...(s.profile || {}) };
    s.v = 3;
    return s;
  }
  let onSaved = null;
  function save(opts = {}) {
    if (!opts.silent) { state.meta = state.meta || {}; state.meta.updatedAt = Date.now(); }
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
    if (!opts.silent && onSaved) onSaved();
  }

  // ---------- Tema claro / oscuro ----------
  function applyTheme() {
    const t = state.settings.theme || 'auto';
    if (t === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = t;
    try { localStorage.setItem('delta-theme', t); } catch (e) {}
    const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
    const m = document.querySelector('meta[name=theme-color]'); if (m && bg) m.setAttribute('content', bg);
  }
  matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => applyTheme());

  // ---------- Utilidades ----------
  const z = (n) => String(n).padStart(2, '0');
  const dayKey = (d = new Date()) => `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
  const parseKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const mondayOf = (d) => { const x = new Date(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
  const uid = () => Math.random().toString(36).slice(2, 10);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtMin = (m) => { m = Math.round(m); if (m < 60) return `${m} min`; const h = Math.floor(m / 60), r = m % 60; return r ? `${h} h ${r} min` : `${h} h`; };
  const fmtShort = (m) => { m = Math.round(m); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${z(m % 60)}`; };
  const fmtClock = (date) => `${z(date.getHours())}:${z(date.getMinutes())}`;
  const atTime = (k, hhmm) => { const d = parseKey(k); const [h, m] = hhmm.split(':').map(Number); d.setHours(h, m, 0, 0); return d; };
  const estLabel = (m) => (m < 60 ? m + ' min' : String(m / 60).replace('.', ',') + ' h');
  const DOW = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
  const DOW_SHORT = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const monthName = (d, opts) => opts ? d.toLocaleDateString('es-CL', opts) : `${d.toLocaleDateString('es-CL', { month: 'long' })} ${d.getFullYear()}`;
  const longDate = (k) => parseKey(k).toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long' });
  const projectOf = (id) => state.projects.find((p) => p.id === id) || null;

  let Collab = null;              // proyectos colaborativos (collab.js)
  let selected = dayKey();          // día seleccionado en Tasks, o 'inbox'
  let calMode = 'week';
  let calCursor = new Date();
  let sumCursor = new Date();
  let sumSelected = dayKey();
  let reportDay = dayKey();
  const openTasks = new Set();

  // ---------- Toast con deshacer ----------
  const PRAISE = ['¡Bien hecho! ✨', '¡Una menos! Sigue así', 'Excelente trabajo 💪', '¡Vas muy bien!', 'Paso a paso se llega lejos', '¡Tarea cumplida!', 'Eso es constancia 👏', '¡Genial! Date un respiro si lo necesitas', 'Cada tarea cuenta 🌱', '¡Bien! Lo estás logrando'];
  let toastTimer = null;
  function toast(msg, undoSnapshot) {
    const el = $('#toast');
    el.innerHTML = `<span>${esc(msg)}</span>${undoSnapshot ? '<button type="button">Deshacer</button>' : ''}`;
    el.classList.add('on');
    if (undoSnapshot) {
      $('button', el).onclick = () => {
        state = JSON.parse(undoSnapshot); save(); renderAll();
        el.classList.remove('on');
      };
    }
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('on'), undoSnapshot ? 5000 : 2200);
  }
  const snapshot = () => JSON.stringify(state);
  const praise = () => PRAISE[Math.floor(Math.random() * PRAISE.length)];

  // ---------- Navegación ----------
  const titles = { collab: 'Proyectos', tasks: 'Tareas', focus: 'Foco', habits: 'Hábitos', goals: 'Metas', health: 'Salud', summary: 'Resumen', report: 'Reporte' };
  function showTab(name) {
    $$('.tabbar button').forEach((x) => x.classList.toggle('on', x.dataset.tab === name));
    $$('.tab').forEach((t) => t.classList.toggle('active', t.id === 'tab-' + name));
    $('#title').textContent = titles[name]; document.body.dataset.tab = name;
    $('#btn-month').style.visibility = name === 'tasks' ? 'visible' : 'hidden';
    if (name === 'summary') renderSummary();
    if (name === 'focus') renderFocus();
    if (name === 'report') renderReport();
    if (name === 'habits') renderHabits();
    if (name === 'goals') renderGoals();
    if (name === 'collab' && Collab) Collab.show();
    window.scrollTo(0, 0);
  }
  $$('.tabbar button').forEach((b) => b.addEventListener('click', () => showTab(b.dataset.tab)));

  const drawer = $('#drawer'), scrim = $('#scrim');
  const openDrawer = (on) => { drawer.classList.toggle('on', on); scrim.classList.toggle('on', on); drawer.setAttribute('aria-hidden', !on); };
  $('#btn-menu').addEventListener('click', () => openDrawer(true));
  scrim.addEventListener('click', () => openDrawer(false));
  $$('.drawer-nav button').forEach((b) => b.addEventListener('click', () => {
    openDrawer(false);
    const go = b.dataset.go;
    if (go === 'calendar') { showTab('tasks'); setCalMode('month'); }
    else if (go === 'inbox') { showTab('tasks'); selectDay('inbox'); }

    else if (go === 'settings') PfPanel.open();
    else if (go === 'profile') openOnboarding(true);
    else if (go === 'report') { reportDay = dayKey(); showTab('report'); }
    else if (go === 'review') openReview();
    else if (go === 'monthrep') openMonthReport(new Date().getFullYear(), new Date().getMonth());
    else if (go === 'templates') { showTab('tasks'); templatesSheet(); }
    else showTab(go);
  }));
  let edgeX = null;
  document.addEventListener('touchstart', (e) => { const t = e.touches[0]; edgeX = t.clientX < 14 ? t.clientX : null; }, { passive: true });
  document.addEventListener('touchmove', (e) => { if (edgeX !== null && e.touches[0].clientX - edgeX > 60) { openDrawer(true); edgeX = null; } }, { passive: true });

  // ---------- Tareas recurrentes ----------
  const ruleMatches = (tpl, d) => tpl.rule === 'daily' || (tpl.rule === 'weekdays' && d.getDay() >= 1 && d.getDay() <= 5) || (tpl.rule === 'weekly' && d.getDay() === tpl.dow);
  function ensureRecurring(keys) {
    const today = dayKey();
    let changed = false;
    keys.forEach((k) => {
      if (!k || k === 'inbox' || k < today) return;
      state.recurring.forEach((tpl) => {
        if (k < tpl.start || tpl.made[k] || !ruleMatches(tpl, parseKey(k))) return;
        const maxOrder = state.tasks.filter((t) => t.date === k).reduce((m, t) => Math.max(m, t.order), -1);
        state.tasks.push({ id: uid(), title: tpl.title, date: k, est: tpl.est, done: false, doneOn: null, order: maxOrder + 1, subs: tpl.subs.map((s) => ({ id: uid(), title: s, done: false })), focusMin: 0, project: tpl.project, recurId: tpl.id });
        tpl.made[k] = true; changed = true;
      });
    });
    if (changed) save();
  }
  function setRepeat(t, rule) {
    const today = dayKey();
    let tpl = state.recurring.find((r) => r.id === t.recurId);
    const dropFuture = (tp) => {
      state.tasks = state.tasks.filter((x) => !(x.recurId === tp.id && !x.done && x.date > today && x !== t));
      Object.keys(tp.made).forEach((k) => { if (k > today && k !== t.date) delete tp.made[k]; });
    };
    if (rule === 'none') {
      if (tpl) { dropFuture(tpl); state.recurring = state.recurring.filter((r) => r !== tpl); }
      state.tasks.forEach((x) => { if (tpl && x.recurId === tpl.id) x.recurId = null; });
      t.recurId = null;
    } else if (tpl) {
      dropFuture(tpl); tpl.rule = rule; tpl.dow = parseKey(t.date).getDay();
    } else {
      tpl = { id: uid(), title: t.title, est: t.est, project: t.project, subs: t.subs.map((s) => s.title), rule, dow: parseKey(t.date).getDay(), start: t.date, made: { [t.date]: true } };
      state.recurring.push(tpl); t.recurId = tpl.id;
    }
    save();
  }

  // ---------- Calendario ----------
  const tasksOn = (k) => state.tasks.filter((t) => t.date === k);
  function setCalMode(m) {
    calMode = m; calCursor = selected === 'inbox' ? new Date() : parseKey(selected);
    renderCal();
  }
  $('#btn-month').addEventListener('click', () => setCalMode(calMode === 'week' ? 'month' : 'week'));
  $('#cal-prev').addEventListener('click', () => { calCursor = calMode === 'week' ? addDays(calCursor, -7) : new Date(calCursor.getFullYear(), calCursor.getMonth() - 1, 1); renderCal(); });
  $('#cal-next').addEventListener('click', () => { calCursor = calMode === 'week' ? addDays(calCursor, 7) : new Date(calCursor.getFullYear(), calCursor.getMonth() + 1, 1); renderCal(); });
  $('#inbox-btn').addEventListener('click', () => selectDay(selected === 'inbox' ? dayKey() : 'inbox'));

  function selectDay(k) {
    selected = k; openTasks.clear();
    if (k !== 'inbox') ensureRecurring([k]);
    renderCal(); renderTasks();
  }
  function renderCal() {
    const today = dayKey();
    const body = $('#cal-body');
    const ref = selected === 'inbox' ? new Date() : parseKey(selected);
    $('#month-label').textContent = calMode === 'week' ? 'Ver mes' : 'Ver semana';
    const inboxN = state.tasks.filter((t) => !t.date && !t.done).length;
    $('#inbox-btn').innerHTML = selected === 'inbox' ? '← Volver al día' : `Sin fecha${inboxN ? ` (${inboxN})` : ''}`;
    $('#inbox-btn').classList.toggle('on', selected === 'inbox');
    if (calMode === 'week') {
      const mon = mondayOf(calCursor);
      const end = addDays(mon, 6);
      ensureRecurring(Array.from({ length: 7 }, (_, i) => dayKey(addDays(mon, i))));
      $('#cal-title').textContent = mon.getMonth() === end.getMonth() ? monthName(mon) : `${monthName(mon, { month: 'short' })} – ${monthName(end, { month: 'short', year: 'numeric' })}`.replace(/\./g, '');
      body.className = 'week';
      body.innerHTML = Array.from({ length: 7 }, (_, i) => {
        const d = addDays(mon, i), k = dayKey(d);
        const list = tasksOn(k), pend = list.filter((t) => !t.done).length;
        const label = list.length ? `<i class="${pend ? '' : 'done'}" title="${pend ? pend + ' pendientes' : 'listo'}"></i>` : '';
        return `<button class="dchip ${k === today ? 'today' : ''} ${k === selected ? 'sel' : ''}" data-k="${k}">
          <span class="dw">${DOW_SHORT[d.getDay()]}</span><span class="dn">${d.getDate()}</span><span class="dc">${label}</span></button>`;
      }).join('');
    } else {
      const first = new Date(calCursor.getFullYear(), calCursor.getMonth(), 1);
      $('#cal-title').textContent = monthName(first);
      const start = mondayOf(first);
      body.className = 'month';
      let html = ['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d) => `<span class="dow">${d}</span>`).join('');
      for (let i = 0; i < 42; i++) {
        const d = addDays(start, i), k = dayKey(d);
        if (i >= 35 && d.getMonth() !== first.getMonth()) break;
        const list = tasksOn(k);
        const dot = list.length ? `<i class="${list.every((t) => t.done) ? 'done' : ''}"></i>` : '';
        html += `<button class="mday ${d.getMonth() !== first.getMonth() ? 'out' : ''} ${k === today ? 'today' : ''} ${k === selected ? 'sel' : ''}" data-k="${k}">${d.getDate()}${dot}</button>`;
      }
      body.innerHTML = html;
    }
    $$('[data-k]', body).forEach((b) => b.addEventListener('click', () => selectDay(b.dataset.k)));
  }

  // ---------- Jornada laboral ----------
  function renderWorkday() {
    const box = $('#workday');
    const today = dayKey();
    if (selected === 'inbox') { box.style.display = 'none'; return; }
    box.style.display = '';
    const w = state.workdays[selected];
    const st = state.settings;
    const isWorkDay = st.workDays.includes(parseKey(selected).getDay());
    const plan = Math.max(1, (atTime(today, st.workEnd) - atTime(today, st.workStart)) / 60000);
    const schedule = `<button type="button" class="wd-hours" id="wd-hours" aria-label="Editar horario laboral">Horario ${st.workStart}–${st.workEnd} <span>✎</span></button>`;
    let title = '', detail = '', action = '', mins = null;
    if (w) {
      mins = ((w.end || Date.now()) - w.start) / 60000;
      if (!w.end) { title = `Trabajando · ${fmtMin(mins)}`; detail = `Desde las ${fmtClock(new Date(w.start))}`; action = '<button type="button" class="wd-act" id="wd-end">Terminar</button>'; }
      else { title = `Trabajaste ${fmtMin(mins)}`; detail = `${fmtClock(new Date(w.start))} → ${fmtClock(new Date(w.end))}`; if (selected === today) action = '<button type="button" class="wd-act muted" id="wd-reopen">Reanudar</button>'; }
    } else if (!isWorkDay) { title = 'Día libre'; if (selected === today) action = '<button type="button" class="wd-act muted" id="wd-start">Trabajar igual</button>'; }
    else if (selected > today) title = 'Jornada laboral';
    else if (selected < today) title = 'Jornada no registrada';
    else { title = 'Jornada laboral'; action = '<button type="button" class="wd-act" id="wd-start">Iniciar</button>'; }
    const pct = mins == null ? 0 : Math.min(100, (mins / plan) * 100);
    const over = mins != null && mins > plan;
    box.innerHTML = `
      <div class="wd-top"><span class="wd-title">${title}</span>${action}</div>
      ${mins != null ? `<div class="wd-bar ${over ? 'over' : ''}" title="${Math.round((mins / plan) * 100)}% de tu horario"><i style="width:${pct}%"></i></div>` : ''}
      <div class="wd-sub">${detail ? `<span>${detail}</span><span class="dot">·</span>` : ''}${!w && !isWorkDay ? '' : schedule}</div>`;
    const a = $('#wd-start', box), e = $('#wd-end', box), r = $('#wd-reopen', box), h = $('#wd-hours', box);
    if (a) a.onclick = () => { state.workdays[today] = { start: Date.now(), end: null }; save(); renderWorkday(); renderTasks(); toast('Jornada iniciada. ¡Buen día! ☀︎'); };
    if (e) e.onclick = () => { const snap = snapshot(); state.workdays[today].end = Date.now(); save(); renderWorkday(); toast('Jornada terminada. Tu reporte está en el menú', snap); };
    if (r) r.onclick = () => { state.workdays[today].end = null; save(); renderWorkday(); };
    if (h) h.onclick = openHours;
  }
  const hoursDlg = $('#hours');
  function openHours() { $('#h-start').value = state.settings.workStart; $('#h-end').value = state.settings.workEnd; hoursDlg.showModal(); }
  hoursDlg.addEventListener('close', () => {
    if (hoursDlg.returnValue !== 'save') return;
    if (/^\d\d:\d\d$/.test($('#h-start').value)) state.settings.workStart = $('#h-start').value;
    if (/^\d\d:\d\d$/.test($('#h-end').value)) state.settings.workEnd = $('#h-end').value;
    save(); renderTasks(); toast('Horario laboral actualizado');
  });
  setInterval(() => { const w = state.workdays[dayKey()]; if (w && !w.end && selected === dayKey()) renderWorkday(); }, 60000);

  // ---------- Tareas ----------
  $('#task-est').innerHTML = EST_OPTIONS.map((m) => `<option value="${m}" ${m === 25 ? 'selected' : ''}>${estLabel(m)}</option>`).join('');
  function renderProjectPick() {
    $('#proj-pick').innerHTML = [{ id: '', name: 'Sin etiqueta', color: 'transparent' }, ...state.projects].map((p) =>
      `<button type="button" class="pchip ${(state.lastProject || '') === p.id ? 'on' : ''}" data-p="${p.id}">${p.id ? `<i style="background:${p.color}"></i>` : ''}${esc(p.name)}</button>`).join('');
    $$('#proj-pick .pchip').forEach((b) => { b.onmousedown = (e) => e.preventDefault(); b.onclick = () => { state.lastProject = b.dataset.p || null; save(); renderProjectPick(); $('#task-input').focus(); }; });
  }
  function renderFilter() {
    const used = new Set(dayTasks().map((t) => t.project).filter(Boolean));
    const opts = [{ id: 'all', name: 'Todos' }, ...state.projects.filter((p) => used.has(p.id))];
    if (state.filter !== 'all' && !used.has(state.filter)) state.filter = 'all';
    $('#proj-filter').innerHTML = (opts.length > 1 ? opts.map((p) =>
      `<button type="button" class="ftab ${state.filter === p.id ? 'on' : ''}" data-f="${p.id}">${esc(p.name)}</button>`).join('') : '<span></span>') +
      (selected === 'inbox' || selected < dayKey() || !dayTasks().some((t) => !t.done) ? '' : `<button type="button" class="ftab hours ${state.schedule ? 'on' : ''}" id="sched-toggle">${state.schedule ? 'Ocultar agenda' : 'Agenda'}</button>`);
    if ($('#proj-filter').children.length === 1 && !$('#proj-filter').firstElementChild.textContent) $('#proj-filter').innerHTML = '';
    $$('#proj-filter [data-f]').forEach((b) => b.onclick = () => { state.filter = b.dataset.f; save(); renderTasks(); });
    const st = $('#sched-toggle'); if (st) st.onclick = () => { state.schedule = !state.schedule; save(); renderTasks(); };
  }
  const tf = $('#task-form');
  const showOpts = () => tf.classList.toggle('typing', document.activeElement === $('#task-input') || $('#task-input').value.trim() !== '');
  $('#task-input').addEventListener('focus', showOpts);
  $('#task-input').addEventListener('input', showOpts);
  $('#task-input').addEventListener('blur', () => setTimeout(showOpts, 150));
  $('#task-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const v = $('#task-input').value.trim();
    if (!v) return;
    addQuickTask(v);
    $('#task-input').value = ''; $('#qp').innerHTML = '';
    save(); renderTasks(); renderCal();
    $('#task-input').focus(); showOpts();
  });

  // ---------- Pegar pasos desde la IA: convierte una lista en subtareas ----------
  const MARK = /^(\s*)(?:[-*•·–—▪◦●○■□✓✔→>]+|\d{1,2}[.)\-:]|\(?\d{1,2}\)|[a-zA-Z][.)]|paso\s+\d+\s*[:.)-]?|\[[ xX]?\])\s+/i;
  const CHATTY = /^(aqu[ií] tienes|claro|por supuesto|te propongo|estos son|estas son|a continuaci[oó]n|espero que|si quieres|¿quieres|puedo ayudarte|¡?[eé]xito|recuerda|nota:|consejo:|tips?:)/i;
  const cleanLine = (l) => l.replace(/\*\*|__|`/g, '').replace(/^#+\s*/, '').replace(/^\[[ xX]?\]\s*/, '').replace(/\s+/g, ' ').trim();
  function parseAiSteps(text) {
    const raw = String(text || '').replace(/\r/g, '').split('\n').filter((l) => l.trim());
    const marked = raw.map((l) => { const m = l.match(MARK); return m ? { ind: m[1].replace(/\t/g, '    ').length, t: cleanLine(l.slice(m[0].length)) } : null; });
    let steps, title = '';
    if (marked.filter(Boolean).length >= 2) {
      const minInd = Math.min(...marked.filter(Boolean).map((x) => x.ind));
      steps = marked.filter((x) => x && x.ind <= minInd + 1).map((x) => x.t);
      // un encabezado antes de la lista puede ser el nombre de la tarea
      const first = raw.findIndex((l, i) => marked[i]);
      const head = raw.slice(0, first).map(cleanLine).filter((l) => l && !CHATTY.test(l));
      if (head.length) title = head[head.length - 1].replace(/:$/, '');
    } else {
      steps = raw.map(cleanLine).filter((l) => l && !CHATTY.test(l) && !/:$/.test(l));
    }
    steps = steps.map((s) => s.replace(/[.;]$/, '').trim()).filter((s) => s.length > 1).map((s) => (s.length > 100 ? s.slice(0, 99).trimEnd() + '…' : s));
    return { title: title.slice(0, 120), steps: steps.slice(0, 30) };
  }
  let aiTarget = null, aiSteps = [];
  const aiPrompt = (t) => `Ayúdame a organizarme para hacer yo mismo esta tarea: «${t || '(escribe aquí tu tarea)'}». No la hagas por mí; solo ordéname los pasos que tengo que seguir, de principio a fin, como acciones cortas que pueda ir tachando. Responde solo con una lista numerada, un paso por línea, sin explicaciones.`;
  function openAi(task) {
    aiTarget = task || null; aiSteps = [];
    $('#ai-h').textContent = task ? 'Pegar pasos en esta tarea' : 'Pegar desde la IA';
    $('#ai-title-wrap').classList.toggle('hidden', !!task);
    $('#ai-title').value = task ? task.title : $('#task-input').value.trim();
    $('#ai-text').value = '';
    renderAi();
    $('#ai-sheet').showModal();
  }
  function renderAi() {
    const title = aiTarget ? aiTarget.title : $('#ai-title').value.trim();
    $('#ai-prompt').textContent = aiPrompt(title);
    $('#ai-prev').innerHTML = aiSteps.map((s, i) => `<li class="${s.on ? '' : 'off'}"><input type="checkbox" data-i="${i}" ${s.on ? 'checked' : ''} aria-label="Incluir paso"><span>${esc(s.t)}</span></li>`).join('');
    const n = aiSteps.filter((s) => s.on).length;
    $('#ai-ok').disabled = !n || (!aiTarget && !$('#ai-title').value.trim());
    $('#ai-ok').textContent = aiTarget ? `Agregar ${n} ${n === 1 ? 'subtarea' : 'subtareas'}` : `Crear tarea con ${n} ${n === 1 ? 'subtarea' : 'subtareas'}`;
  }
  function readAi() {
    const r = parseAiSteps($('#ai-text').value);
    aiSteps = r.steps.map((t) => ({ t, on: true }));
    if (!aiTarget && !$('#ai-title').value.trim() && r.title) $('#ai-title').value = r.title;
    renderAi();
  }
  $('#ai-open').addEventListener('click', () => openAi());
  $('#ai-title').addEventListener('input', renderAi);
  $('#ai-text').addEventListener('input', readAi);
  $('#ai-prev').addEventListener('change', (e) => { const i = e.target.dataset.i; if (i == null) return; aiSteps[i].on = e.target.checked; renderAi(); });
  $('#ai-copy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText($('#ai-prompt').textContent); toast('Instrucción copiada. Pégala en tu IA'); } catch (e) { toast('No se pudo copiar; selecciónala y cópiala'); }
  });
  $('#ai-clip').addEventListener('click', async () => {
    try { const t = await navigator.clipboard.readText(); if (!t) { toast('El portapapeles está vacío'); return; } $('#ai-text').value = t; readAi(); }
    catch (e) { toast('Mantén presionado el cuadro y elige Pegar'); $('#ai-text').focus(); }
  });
  $('#ai-ok').addEventListener('click', () => {
    const subs = aiSteps.filter((s) => s.on).map((s) => ({ id: uid(), title: s.t, done: false }));
    if (!subs.length) return;
    if (aiTarget) {
      aiTarget.subs.push(...subs);
      toast(`${subs.length} ${subs.length === 1 ? 'subtarea agregada' : 'subtareas agregadas'}`);
    } else {
      const title = $('#ai-title').value.trim(); if (!title) { $('#ai-title').focus(); return; }
      const date = selected === 'inbox' ? null : selected;
      const maxOrder = dayTasks().reduce((m, t) => Math.max(m, t.order), -1);
      const t = { id: uid(), title, date, est: Number($('#task-est').value), done: false, doneOn: null, order: maxOrder + 1, subs, focusMin: 0, project: state.lastProject, recurId: null };
      state.tasks.push(t); openTasks.add(t.id);
      $('#task-input').value = ''; showOpts();
      toast(`Tarea creada con ${subs.length} ${subs.length === 1 ? 'subtarea' : 'subtareas'}`);
    }
    save(); renderTasks(); renderCal();
    $('#ai-sheet').close();
  });

  // Hoy muestra también las pendientes atrasadas; la bandeja muestra las sin fecha
  function dayTasks() {
    const today = dayKey();
    if (selected === 'inbox') return state.tasks.filter((t) => !t.date);
    return state.tasks.filter((t) => t.date === selected || (selected === today && !t.done && t.date && t.date < today));
  }
  function dayTasksSorted() {
    let list = dayTasks();
    if (state.filter !== 'all') list = list.filter((t) => t.project === state.filter);
    const pend = list.filter((t) => !t.done).sort((a, b) => a.order - b.order);
    const done = list.filter((t) => t.done).sort((a, b) => a.order - b.order);
    return [...pend, ...done];
  }
  // Hora de inicio para planificar: ahora (si es hoy) o el inicio del horario laboral
  function planStart() {
    const today = dayKey();
    if (selected === today) {
      let base = new Date();
      const ws = atTime(today, state.settings.workStart);
      if (!state.workdays[today] && base < ws) base = ws;
      base.setMinutes(Math.ceil(base.getMinutes() / 5) * 5, 0, 0);
      return base;
    }
    return atTime(selected, state.settings.workStart);
  }

  function renderTasks() {
    const today = dayKey();
    const inbox = selected === 'inbox';
    const h = new Date().getHours();
    $('#greeting').textContent = state.profile.name && selected === today ? `${h < 12 ? 'Buenos días' : h < 20 ? 'Buenas tardes' : 'Buenas noches'}, ${state.profile.name}` : '';
    if (inbox) $('#day-title').textContent = 'Sin fecha';
    else {
      const d = parseKey(selected);
      const rel = selected === today ? 'Hoy' : selected === dayKey(addDays(new Date(), 1)) ? 'Mañana' : selected === dayKey(addDays(new Date(), -1)) ? 'Ayer' : '';
      $('#day-title').textContent = (rel ? rel + ', ' : '') + d.toLocaleDateString('es-CL', { weekday: rel ? undefined : 'long', day: 'numeric', month: 'long' });
    }
    renderWorkday(); renderProjectPick(); renderFilter();
    const list = dayTasksSorted();
    const pend = list.filter((t) => !t.done);
    const totalEst = list.reduce((s, t) => s + t.est, 0);
    const pendEst = pend.reduce((s, t) => s + t.est, 0);
    // Hora estimada de término
    let endTxt = '';
    if (!inbox && pend.length && selected >= today) {
      const endAt = new Date(planStart().getTime() + pendEst * 60000);
      const limit = atTime(selected, state.settings.workEnd);
      const over = (endAt - limit) / 60000;
      endTxt = `Terminas ~${fmtClock(endAt)}${endAt.toDateString() !== parseKey(selected).toDateString() ? ' (+1 día)' : ''}`;
      if (over > 0) endTxt += ` · ${fmtMin(over)} sobre tu horario`;
    }
    $('#day-sub').textContent = inbox
      ? (list.length ? `${pend.length} pendientes · asígnales un día cuando quieras` : 'Anota aquí ideas o tareas sin día')
      : !list.length ? 'Sin tareas para este día'
      : pend.length ? `${list.length - pend.length} de ${list.length} hechas · quedan ≈ ${fmtMin(pendEst)}` : `¡Día completo! ${list.length} de ${list.length} hechas`;
    void totalEst;
    $('#day-end').textContent = endTxt;
    $('#day-end').classList.toggle('warn', endTxt.includes('sobre'));
    // Pasar pendientes a mañana (al terminar la jornada o después del horario)
    const wd = state.workdays[today];
    const showCarry = selected === today && pend.length && ((wd && wd.end) || new Date() >= atTime(today, state.settings.workEnd));
    $('#carry').style.display = showCarry ? 'block' : 'none';
    if (showCarry) $('#carry').textContent = `Pasar ${pend.length} pendiente${pend.length > 1 ? 's' : ''} a mañana →`;
    $('#day-prog').innerHTML = !inbox && list.length ? `<i style="width:${Math.round((list.length - pend.length) / list.length * 100)}%"></i>` : '';
    renderAgenda();

    const ul = $('#task-list');
    if (!list.length) { ul.innerHTML = ''; return; }
    ul.innerHTML = '';
    const sched = state.schedule && !inbox && selected >= today ? new Map(scheduleDay(selected).map((x) => [x.t.id, x])) : null;
    const clock = sched;
    list.forEach((t) => {
      const li = document.createElement('li');
      const proj = projectOf(t.project);
      const tpl = state.recurring.find((r) => r.id === t.recurId);
      li.className = 'task' + (t.done ? ' done' : '') + (openTasks.has(t.id) ? ' open' : '') + (clock ? ' timed' : '');
      li.dataset.id = t.id;
      const subsDone = t.subs.filter((s) => s.done).length;
      let lead = t.done ? '' : pend.indexOf(t) + 1;
      if (sched && !t.done && sched.get(t.id)) lead = fmtClock(sched.get(t.id).s);
      else if (t.time && !t.done) lead = t.time;
      const ms = t.ms ? state.milestones.find((m) => m.id === t.ms) : null;
      const real = t.focusMin || 0;
      const ratio = real / t.est;
      li.innerHTML = `
        <div class="swipe-bg">Borrar</div>
        <div class="task-inner" style="--pc:${proj ? proj.color : 'transparent'}">
          <div class="task-main">
            <span class="prio">${lead}</span>
            <button class="check ${t.done ? 'on' : ''}" aria-label="Completar">${CHECK_SVG}</button>
            <div class="task-body">
              <div class="task-title">${esc(t.title)}${t.subs.length ? ` <span class="pct ${subsDone === t.subs.length ? 'full' : ''}">${Math.round(subsDone / t.subs.length * 100)}%</span>` : ''}</div>
              <div class="task-meta">${[
                t.time ? `<span class="m-time">🕙 ${t.time}</span>` : '',
                proj ? `<span class="m-proj"><i style="background:${proj.color}"></i>${esc(proj.name)}</span>` : '',
                ms ? `<span class="m-ms">◆ ${esc(ms.title)}</span>` : '',
                `<span>${real ? `🍅 ${fmtMin(real)} de ${fmtMin(t.est)}` : fmtMin(t.est)}</span>`,
                t.subs.length ? `<span class="sub-meta"><i class="sub-bar"><b style="width:${Math.round(subsDone / t.subs.length * 100)}%"></b></i>${subsDone}/${t.subs.length}</span>` : '',
                tpl ? `<span>↻ ${REPEAT_LABEL[tpl.rule].toLowerCase()}</span>` : '',
                !t.done && t.date && t.date < today ? '<span class="late">atrasada</span>' : '',
              ].filter(Boolean).join('<span class="sep">·</span>')}</div>
            </div>
            <button class="more" aria-label="Opciones">${CHEVRON}</button>
          </div>
          <div class="task-panel">
            ${real ? `<div class="evr"><div class="evr-bar"><i style="width:${Math.min(100, ratio * 100)}%" class="${ratio > 1 ? 'over' : ''}"></i></div>
              <span>Real ${fmtMin(real)} de ${fmtMin(t.est)} estimados${ratio > 1 ? ` · +${fmtMin(real - t.est)}` : ''}</span></div>` : ''}
            <input class="title-edit" value="${esc(t.title)}" maxlength="120" aria-label="Nombre de la tarea" enterkeyhint="done">
            <ul class="subs">${t.subs.map((s) => `
              <li class="sub ${s.done ? 'done' : ''}" data-sid="${s.id}">
                <span class="sub-grip" aria-label="Mover subtarea" role="button">⋮⋮</span>
                <button class="check ${s.done ? 'on' : ''}" aria-label="Completar subtarea">${CHECK_SVG}</button>
                <span>${esc(s.title)}</span><button class="del" aria-label="Borrar subtarea">×</button>
              </li>`).join('')}</ul>
            <form class="sub-form"><input placeholder="Agregar subtarea…" maxlength="100"><button type="submit" aria-label="Agregar subtarea">+</button></form>
            <button type="button" class="ai-link ai-sub">Pegar pasos desde la IA</button>
            ${t.done ? '' : `<button class="pomo-btn">${TOMATO} Hacer pomodoro para esta tarea</button>`}
            <div class="panel-grid">
              <label>Etiqueta<select class="proj-edit"><option value="">Sin etiqueta</option>${state.projects.map((p) => `<option value="${p.id}" ${p.id === t.project ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>
              <label>Estimado<select class="est-edit">${EST_OPTIONS.map((m) => `<option value="${m}" ${m === t.est ? 'selected' : ''}>${estLabel(m)}</option>`).join('')}</select></label>
              <label>Día<input type="date" class="date-edit" value="${t.date || ''}"></label>
              ${t.date ? `<label>Hora<input type="time" class="time-edit" value="${t.time || ''}" step="300"></label>` : ''}
              ${state.milestones.length ? `<label>Hito<select class="ms-edit"><option value="">Ninguno</option>${state.milestones.filter((m) => !m.done || m.id === t.ms).map((m) => `<option value="${m.id}" ${m.id === t.ms ? 'selected' : ''}>${esc(m.title)}</option>`).join('')}</select></label>` : ''}
              ${t.date ? `<label>Repetir<select class="rep-edit"><option value="none">No</option>${Object.entries(REPEAT_LABEL).map(([k, v]) => `<option value="${k}" ${tpl && tpl.rule === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>` : ''}
            </div>
            <div class="panel-actions">
              ${t.done ? '' : '<button class="mini later">Más tarde</button>'}
              ${t.subs.length ? '<button class="mini as-tpl">Guardar como plantilla</button>' : ''}
              <button class="mini danger del-task">Borrar</button>
            </div>
          </div>
        </div>`;
      $('.task-main > .check', li).onclick = (e) => { e.stopPropagation(); toggleTask(t); };
      $('.more', li).onclick = (e) => { e.stopPropagation(); toggleOpen(t.id, li); };
      $('.task-body', li).onclick = () => { if (!li.dataset.gesture) toggleOpen(t.id, li); };
      $$('.sub', li).forEach((sl) => {
        const s = t.subs.find((x) => x.id === sl.dataset.sid);
        $('.check', sl).onclick = () => {
          s.done = !s.done;
          const all = t.subs.every((x) => x.done);
          if (all && !t.done) { openTasks.delete(t.id); toggleTask(t); return; }      // última subtarea: la tarea queda hecha sola
          if (!s.done && t.done) { toggleTask(t); toast('Tarea reabierta: le queda una subtarea'); return; }
          save(); renderTasks();
        };
        $('.del', sl).onclick = () => { t.subs = t.subs.filter((x) => x !== s); save(); renderTasks(); };
      });
      enableSubDrag($('.subs', li), t);
      $('.ai-sub', li).onclick = (e) => { e.stopPropagation(); openAi(t); };
      $('.sub-form', li).onsubmit = (e) => {
        e.preventDefault();
        const v = $('input', e.target).value.trim(); if (!v) return;
        t.subs.push({ id: uid(), title: v, done: false }); save(); renderTasks();
        setTimeout(() => { const f = $(`[data-id="${t.id}"] .sub-form input`); if (f) f.focus(); }, 0);
      };
      const te = $('.title-edit', li);
      te.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); te.blur(); } };
      te.onchange = () => {
        const v = te.value.trim();
        if (!v) { te.value = t.title; return; }
        if (v === t.title) return;
        t.title = v;
        const tp = state.recurring.find((r) => r.id === t.recurId); if (tp) tp.title = v;
        save(); renderTasks(); toast('Nombre actualizado');
      };
      const pb = $('.pomo-btn', li); if (pb) pb.onclick = () => startPomodoroFor(t);
      $('.proj-edit', li).onchange = (e) => { t.project = e.target.value || null; save(); renderTasks(); };
      $('.est-edit', li).onchange = (e) => { t.est = Number(e.target.value); save(); renderTasks(); };
      $('.date-edit', li).onchange = (e) => {
        t.date = e.target.value || null; save(); renderTasks(); renderCal();
        toast(t.date ? 'Tarea movida al ' + parseKey(t.date).toLocaleDateString('es-CL', { day: 'numeric', month: 'long' }) : 'Tarea movida a sin fecha');
      };
      const rep = $('.rep-edit', li);
      if (rep) rep.onchange = (e) => { setRepeat(t, e.target.value); renderTasks(); renderCal(); toast(e.target.value === 'none' ? 'Ya no se repite' : `Se repetirá: ${REPEAT_LABEL[e.target.value].toLowerCase()}`); };
      const lt = $('.later', li); if (lt) lt.onclick = () => postponeSheet(t);
      const at = $('.as-tpl', li); if (at) at.onclick = () => saveTemplate(t);
      const tme = $('.time-edit', li); if (tme) tme.onchange = (e) => { t.time = e.target.value || null; save(); renderTasks(); toast(t.time ? `A las ${t.time}` : 'Sin hora fija'); };
      const mse = $('.ms-edit', li); if (mse) mse.onchange = (e) => { t.ms = e.target.value || null; save(); renderTasks(); renderMilestones(); };
      $('.del-task', li).onclick = () => deleteTask(t);
      enableGestures(li, t);
      ul.appendChild(li);
    });
    if (Collab) Collab.renderToday();
  }
  function editTask(t) {
    openTasks.add(t.id);
    setTimeout(() => {
      renderTasks();
      const inp = $(`[data-id="${t.id}"] .title-edit`);
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); inp.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    }, 0);
  }
  $('#carry').addEventListener('click', () => {
    const today = dayKey(), tomorrow = dayKey(addDays(new Date(), 1));
    const snap = snapshot();
    const moving = dayTasks().filter((t) => !t.done).sort((a, b) => a.order - b.order);
    let base = state.tasks.filter((t) => t.date === tomorrow).reduce((m, t) => Math.max(m, t.order), -1);
    moving.forEach((t) => { t.date = tomorrow; t.order = ++base; });
    void today;
    save(); renderTasks(); renderCal();
    toast(`${moving.length} tarea${moving.length > 1 ? 's' : ''} para mañana. ¡Buen descanso!`, snap);
  });
  function toggleOpen(id, li) { if (openTasks.has(id)) openTasks.delete(id); else openTasks.add(id); li.classList.toggle('open'); }
  function toggleTask(t) {
    const snap = snapshot();
    t.done = !t.done; t.doneOn = t.done ? dayKey() : null;
    syncGoalStep(t);
    save();
    if (t.done) {
      const left = dayTasks().filter((x) => !x.done).length;
      toast(left === 0 ? '¡Terminaste todo! 🎉 Excelente día' : praise(), snap);
    }
    renderTasks(); renderCal(); renderGoals();
  }
  function deleteTask(t) {
    const snap = snapshot();
    state.tasks = state.tasks.filter((x) => x !== t);
    if (state.focusTask === t.id) state.focusTask = null;
    save(); renderTasks(); renderCal();
    toast('Tarea borrada', snap);
  }

  // Ordenar subtareas arrastrando el asa ⋮⋮ (dedo o mouse)
  function enableSubDrag(ul, t) {
    $$('.sub-grip', ul).forEach((g) => {
      g.addEventListener('pointerdown', (e) => {
        e.preventDefault(); e.stopPropagation();
        const li = g.closest('.sub'); let lastY = e.clientY, startY = e.clientY, startTop = li.offsetTop;
        li.classList.add('dragging'); if (navigator.vibrate) navigator.vibrate(10);
        const move = (ev) => {
          lastY = ev.clientY;
          const r = li.getBoundingClientRect(), mid = r.top + r.height / 2;
          for (const o of $$('.sub:not(.dragging)', ul)) {
            const orr = o.getBoundingClientRect(), om = orr.top + orr.height / 2;
            const before = o.compareDocumentPosition(li) & Node.DOCUMENT_POSITION_FOLLOWING;
            if (before && mid < om) { ul.insertBefore(li, o); break; }
            if (!before && mid > om) ul.insertBefore(li, o.nextSibling);
          }
          li.style.transform = `translateY(${(lastY - startY) - (li.offsetTop - startTop)}px)`;
        };
        const up = () => {
          window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
          li.classList.remove('dragging'); li.style.transform = '';
          const ids = $$('.sub', ul).map((x) => x.dataset.sid);
          t.subs.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)); save(); renderTasks();
        };
        window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
      });
    });
  }

  // ---------- Gestos: mantener presionado para ordenar, deslizar a la izquierda para borrar ----------
  function enableGestures(li, t) {
    const inner = $('.task-inner', li);
    const ul = $('#task-list');
    let timer = null, mode = null, startY = 0, startX = 0, startTop = 0, dx = 0, moved = false;
    const canDrag = !t.done;
    const onHold = (y) => { if (canDrag) beginDrag(y); else { mode = 'press'; li.dataset.gesture = '1'; li.classList.add('pressing'); if (navigator.vibrate) navigator.vibrate(15); } };
    const beginDrag = (y) => {
      mode = 'drag'; li.dataset.gesture = '1'; moved = false;
      startY = y; startTop = li.offsetTop;
      li.classList.add('dragging');
      if (navigator.vibrate) navigator.vibrate(15);
    };
    const moveDrag = (y) => {
      if (Math.abs(y - startY) > 6) moved = true;
      const off = () => `translateY(${(y - startY) - (li.offsetTop - startTop)}px) scale(1.02)`;
      li.style.transform = off();
      const r = li.getBoundingClientRect(); const mid = r.top + r.height / 2;
      for (const s of $$('.task:not(.done):not(.dragging)', ul)) {
        const sr = s.getBoundingClientRect(); const smid = sr.top + sr.height / 2;
        const sBefore = s.compareDocumentPosition(li) & Node.DOCUMENT_POSITION_FOLLOWING;
        if (sBefore && mid < smid) { ul.insertBefore(li, s); break; }
        if (!sBefore && mid > smid) ul.insertBefore(li, s.nextSibling);
      }
      li.style.transform = off();
    };
    const endDrag = () => {
      li.classList.remove('dragging'); li.style.transform = '';
      if (!moved) { editTask(t); return; }   // presión larga sin mover: editar
      $$('.task:not(.done)', ul).forEach((el, i) => { const x = state.tasks.find((y) => y.id === el.dataset.id); if (x) x.order = i; });
      state.hintSeen = true; save(); setTimeout(renderTasks, 0);
    };
    const moveSwipe = (x) => {
      dx = Math.min(0, x - startX);
      inner.style.transform = `translateX(${dx}px)`;
      li.classList.toggle('arm', dx < -90);
    };
    const endSwipe = () => {
      inner.style.transition = 'transform .2s ease';
      if (dx < -90) {
        inner.style.transform = 'translateX(-110%)';
        state.hintSeen = true; setTimeout(() => deleteTask(t), 180);
      } else {
        inner.style.transform = '';
        setTimeout(() => { inner.style.transition = ''; li.classList.remove('swiping', 'arm'); }, 200);
      }
    };
    const finish = () => {
      clearTimeout(timer);
      if (mode === 'drag') endDrag();
      else if (mode === 'swipe') endSwipe();
      else if (mode === 'press') { li.classList.remove('pressing'); editTask(t); }
      mode = null;
      setTimeout(() => { delete li.dataset.gesture; }, 50);
    };
    const isControl = (el) => el.closest('button, input, select, form, .task-panel');
    li.addEventListener('touchstart', (e) => {
      if (isControl(e.target)) return;
      const p = e.touches[0]; startX = p.clientX; startY = p.clientY; dx = 0; mode = null;
      timer = setTimeout(() => onHold(startY), 420);
    }, { passive: true });
    li.addEventListener('touchmove', (e) => {
      const p = e.touches[0];
      const mx = p.clientX - startX, my = p.clientY - startY;
      if (!mode) {
        if (Math.abs(mx) > 10 && Math.abs(mx) > Math.abs(my) * 1.3 && mx < 0) { clearTimeout(timer); mode = 'swipe'; li.dataset.gesture = '1'; li.classList.add('swiping'); }
        else if (Math.abs(my) > 8 || Math.abs(mx) > 8) { clearTimeout(timer); return; }
        else return;
      }
      e.preventDefault();
      if (mode === 'drag') { moveDrag(p.clientY); autoScroll(p.clientY); } else moveSwipe(p.clientX);
    }, { passive: false });
    li.addEventListener('touchend', finish);
    li.addEventListener('touchcancel', finish);
    // Computador: mantener presionado con el mouse para ordenar
    li.addEventListener('mousedown', (e) => {
      if (isControl(e.target) || e.button !== 0) return;
      startX = e.clientX; startY = e.clientY;
      timer = setTimeout(() => onHold(startY), 350);
      const mm = (ev) => { if (mode === 'press') return; if (mode !== 'drag') { if (Math.abs(ev.clientY - startY) > 6) clearTimeout(timer); return; } ev.preventDefault(); moveDrag(ev.clientY); };
      const mu = () => { document.removeEventListener('mousemove', mm); document.removeEventListener('mouseup', mu); finish(); };
      document.addEventListener('mousemove', mm); document.addEventListener('mouseup', mu);
    });
  }
  function autoScroll(y) {
    if (y < 80) window.scrollBy(0, -8);
    else if (y > window.innerHeight - 170) window.scrollBy(0, 8);
  }

  // ---------- Hábitos ----------
  const GROUPS = { morning: 'Mañana', afternoon: 'Tarde', evening: 'Noche' };
  const GROUP_IC = { morning: '☀︎', afternoon: '◐', evening: '☾' };
  const DAY_SHORT = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
  // Frecuencia: {type:'daily'} | {type:'days', days:[1..5]} | {type:'weekly', times:3}; meta: target (y unidad)
  const freqOf = (h) => h.freq || { type: 'daily' };
  const habitTarget = (h) => h.target || 1;
  const habitVal = (h, k) => (typeof h.done[k] === 'number' ? h.done[k] : h.done[k] ? habitTarget(h) : 0);
  const habitDone = (h, k) => habitVal(h, k) >= habitTarget(h);
  const scheduledOn = (h, k) => { const f = freqOf(h); return f.type !== 'days' || f.days.includes(parseKey(k).getDay()); };
  const weekKeys = (k) => { const m = mondayOf(parseKey(k)); return Array.from({ length: 7 }, (_, i) => dayKey(addDays(m, i))); };
  const weekCount = (h, k) => weekKeys(k).filter((x) => habitDone(h, x)).length;
  function freqLabel(h) {
    const f = freqOf(h);
    if (f.type === 'days') return [1, 2, 3, 4, 5, 6, 0].filter((d) => f.days.includes(d)).map((d) => DAY_SHORT[d]).join(' ');
    if (f.type === 'weekly') return `${f.times} veces por semana`;
    return 'Cada día';
  }
  // Racha: días programados seguidos (o semanas seguidas si es "N veces por semana")
  function streak(h) {
    const f = freqOf(h); let n = 0;
    if (f.type === 'weekly') {
      let d = new Date();
      if (weekCount(h, dayKey(d)) < f.times) d = addDays(mondayOf(d), -1);
      while (weekCount(h, dayKey(d)) >= f.times && n < 200) { n++; d = addDays(mondayOf(d), -1); }
      return n;
    }
    let d = new Date();
    if (!habitDone(h, dayKey(d))) d = addDays(d, -1);
    for (let i = 0; i < 400; i++, d = addDays(d, -1)) {
      const k = dayKey(d);
      if (!scheduledOn(h, k)) continue;
      if (!habitDone(h, k)) break;
      n++;
    }
    return n;
  }
  const streakLabel = (h) => { const s = streak(h); return freqOf(h).type === 'weekly' ? `${s} sem` : `${s}`; };

  const hf = $('#habit-form');
  const showHOpts = () => hf.classList.toggle('typing', document.activeElement === $('#habit-input') || $('#habit-input').value.trim() !== '');
  $('#habit-input').addEventListener('focus', showHOpts);
  $('#habit-input').addEventListener('input', showHOpts);
  $('#habit-input').addEventListener('blur', () => setTimeout(showHOpts, 200));
  $('#habit-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const v = $('#habit-input').value.trim();
    if (!v) return;
    state.habits.push({ id: uid(), name: v, group: $('#habit-group').value, done: {}, freq: { type: 'daily' }, target: 1, unit: '' });
    $('#habit-input').value = '';
    save(); renderHabits();
  });
  let habitDay = dayKey();
  $('#hday-prev').addEventListener('click', () => { habitDay = dayKey(addDays(parseKey(habitDay), -1)); renderHabits(); });
  $('#hday-next').addEventListener('click', () => { if (habitDay < dayKey()) { habitDay = dayKey(addDays(parseKey(habitDay), 1)); renderHabits(); } });
  function renderHabits() {
    const wrap = $('#habit-groups');
    const today = dayKey();
    if (habitDay > today) habitDay = today;
    const sel = habitDay;
    const rel = sel === today ? 'Hoy' : sel === dayKey(addDays(new Date(), -1)) ? 'Ayer' : '';
    $('#habit-day').textContent = (rel ? rel + ', ' : '') + parseKey(sel).toLocaleDateString('es-CL', { weekday: rel ? undefined : 'long', day: 'numeric', month: 'long' });
    $('#hday-next').disabled = sel >= today;
    const due = state.habits.filter((h) => scheduledOn(h, sel));
    const doneCount = due.filter((h) => habitDone(h, sel)).length;
    $('#habit-count').textContent = state.habits.length ? `${doneCount} de ${due.length} cumplidos` : 'Se reinician cada día y llevan tu racha';
    $('#habit-hint').style.display = state.habits.length && !state.habitHintSeen ? 'block' : 'none';
    if (!state.habits.length) { wrap.innerHTML = ''; return; }
    wrap.innerHTML = '';
    Object.keys(GROUPS).forEach((g) => {
      const hs = state.habits.filter((h) => h.group === g);
      if (!hs.length) return;
      const box = document.createElement('div');
      box.className = 'hgroup';
      const gDue = hs.filter((h) => scheduledOn(h, sel));
      box.innerHTML = `<div class="hgroup-head">${GROUP_IC[g]} ${GROUPS[g]}<span>${gDue.filter((h) => habitDone(h, sel)).length}/${gDue.length}</span></div>`;
      hs.forEach((h) => {
        const target = habitTarget(h), val = habitVal(h, sel), on = val >= target;
        const f = freqOf(h), off = !scheduledOn(h, sel);
        const days = Array.from({ length: 14 }, (_, i) => dayKey(addDays(parseKey(sel), i - 13)));
        const meta = off ? 'No toca hoy'
          : f.type === 'weekly' ? `${weekCount(h, sel)}/${f.times} esta semana · racha ${streakLabel(h)}`
          : `${freqLabel(h)} · racha ${streakLabel(h)}`;
        const row = document.createElement('div');
        row.className = 'habit' + (off ? ' off' : '');
        row.innerHTML = `
          <div class="habit-ic">${esc(h.name.trim()[0] || '•').toUpperCase()}</div>
          <div class="habit-body">
            <div class="habit-name">${esc(h.name)}${target > 1 ? ` <span class="habit-goal">${target}${h.unit ? ' ' + esc(h.unit) : ''}</span>` : ''}${h.remind ? ` <span class="habit-goal">⏰ ${h.remind}</span>` : ''}</div>
            <div class="habit-meta">${meta}</div>
            <div class="dots">${days.map((k) => `<i class="${habitDone(h, k) ? 'on' : habitVal(h, k) ? 'part' : ''} ${scheduledOn(h, k) ? '' : 'off'} ${k === sel ? 'today' : ''}"></i>`).join('')}</div>
          </div>
          ${target > 1
            ? `<button class="check hcheck count ${on ? 'on' : val ? 'part' : ''}" aria-label="Sumar 1" style="--p:${Math.min(1, val / target)}"><span>${on ? CHECK_SVG : `${val}/${target}`}</span></button>`
            : `<button class="check hcheck ${on ? 'on' : ''}" aria-label="Marcar hábito">${CHECK_SVG}</button>`}`;
        $('.hcheck', row).onclick = () => {
          if (target > 1) {
            if (on) { delete h.done[sel]; }
            else {
              h.done[sel] = val + 1;
              if (val + 1 >= target) { const st = streak(h); toast(st > 1 && sel === today ? `🔥 Racha de ${streakLabel(h)}` : praise()); }
            }
          } else if (on) delete h.done[sel];
          else { h.done[sel] = true; const st = streak(h); toast(st > 1 && sel === today ? `🔥 Racha de ${streakLabel(h)}${f.type === 'weekly' ? '' : ' días'}` : praise()); }
          save(); renderHabits();
        };
        onLongPress(row, () => openHabitEdit(h), '.hcheck');
        box.appendChild(row);
      });
      wrap.appendChild(box);
    });
  }
  // Mantener presionado (táctil o mouse) para abrir la edición
  function onLongPress(el, fn, ignoreSel) {
    let t = null, x = 0, y = 0;
    const cancel = () => { clearTimeout(t); el.classList.remove('pressing'); };
    const start = (cx, cy, target) => {
      if (ignoreSel && target.closest(ignoreSel)) return;
      x = cx; y = cy; el.classList.add('pressing');
      t = setTimeout(() => { el.classList.remove('pressing'); if (navigator.vibrate) navigator.vibrate(15); fn(); }, 450);
    };
    el.addEventListener('touchstart', (e) => start(e.touches[0].clientX, e.touches[0].clientY, e.target), { passive: true });
    el.addEventListener('touchmove', (e) => { const p = e.touches[0]; if (Math.abs(p.clientX - x) > 8 || Math.abs(p.clientY - y) > 8) cancel(); }, { passive: true });
    el.addEventListener('touchend', cancel); el.addEventListener('touchcancel', cancel);
    el.addEventListener('mousedown', (e) => { if (e.button === 0) start(e.clientX, e.clientY, e.target); });
    el.addEventListener('mousemove', (e) => { if (Math.abs(e.clientX - x) > 6 || Math.abs(e.clientY - y) > 6) cancel(); });
    el.addEventListener('mouseup', cancel); el.addEventListener('mouseleave', cancel);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  // Edición del hábito
  const heDlg = $('#habit-edit');
  let editingHabit = null, he = null;
  function renderHabitEdit() {
    $$('#he-groups button[data-g]').forEach((b) => b.classList.toggle('on', b.dataset.g === he.group));
    $$('#he-freq button').forEach((b) => b.classList.toggle('on', b.dataset.f === he.freq.type));
    $('#he-days').style.display = he.freq.type === 'days' ? 'grid' : 'none';
    $('#he-times').style.display = he.freq.type === 'weekly' ? 'flex' : 'none';
    $('#he-days').innerHTML = [1, 2, 3, 4, 5, 6, 0].map((d) => `<button type="button" class="ob-day ${he.freq.days.includes(d) ? 'on' : ''}" data-d="${d}">${DAY_SHORT[d]}</button>`).join('');
    $$('#he-days button').forEach((b) => b.onclick = () => { const d = Number(b.dataset.d); he.freq.days = he.freq.days.includes(d) ? he.freq.days.filter((x) => x !== d) : [...he.freq.days, d]; renderHabitEdit(); });
    $('#he-times-n').textContent = he.freq.times;
    $('#he-target-n').textContent = he.target;
  }
  function openHabitEdit(h) {
    editingHabit = h;
    const f = freqOf(h);
    he = { group: h.group, freq: { type: f.type, days: f.days ? [...f.days] : [1, 2, 3, 4, 5], times: f.times || 3 }, target: habitTarget(h) };
    $('#he-name').value = h.name;
    $('#he-unit').value = h.unit || '';
    $('#he-time').value = h.remind || '';
    renderHabitEdit();
    state.habitHintSeen = true; save();
    heDlg.showModal();
  }
  $$('#he-groups button[data-g]').forEach((b) => b.onclick = () => { he.group = b.dataset.g; renderHabitEdit(); });
  $$('#he-freq button').forEach((b) => b.onclick = () => { he.freq.type = b.dataset.f; renderHabitEdit(); });
  $$('#he-times button').forEach((b) => b.onclick = () => { he.freq.times = Math.min(7, Math.max(1, he.freq.times + Number(b.dataset.t))); renderHabitEdit(); });
  $$('.he-target button').forEach((b) => b.onclick = () => { he.target = Math.min(100, Math.max(1, he.target + Number(b.dataset.q))); renderHabitEdit(); });
  $('#he-delete').onclick = () => {
    const h = editingHabit; if (!h) return;
    const snap = snapshot();
    state.habits = state.habits.filter((x) => x !== h);
    save(); heDlg.close('deleted'); renderHabits();
    toast('Hábito borrado', snap);
  };
  $('#he-ics').onclick = () => {
    const time = $('#he-time').value;
    if (!/^\d\d:\d\d$/.test(time)) { toast('Elige primero la hora del recordatorio'); return; }
    downloadHabitICS({ name: $('#he-name').value.trim() || editingHabit.name, freq: he.freq }, time);
  };
  heDlg.addEventListener('close', () => {
    if (heDlg.returnValue === 'save' && editingHabit) {
      const h = editingHabit;
      const v = $('#he-name').value.trim(); if (v) h.name = v;
      h.group = he.group;
      if (he.freq.type === 'days' && !he.freq.days.length) he.freq.type = 'daily';
      h.freq = he.freq.type === 'days' ? { type: 'days', days: he.freq.days.sort() } : he.freq.type === 'weekly' ? { type: 'weekly', times: he.freq.times } : { type: 'daily' };
      h.target = he.target; h.unit = $('#he-unit').value.trim();
      h.remind = /^\d\d:\d\d$/.test($('#he-time').value) ? $('#he-time').value : '';
      if (h.remind && 'Notification' in window && Notification.permission === 'default') Notification.requestPermission().catch(() => {});
      save(); renderHabits(); toast('Hábito actualizado');
    }
    editingHabit = null;
  });

  // ---------- Recordatorios ----------
  // Evento repetitivo para el calendario del iPhone (.ics con alarma), confiable aunque la app esté cerrada
  function downloadHabitICS(h, time) {
    const [hh, mm] = time.split(':');
    const start = new Date(); start.setHours(Number(hh), Number(mm), 0, 0);
    const f = h.freq;
    const BY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
    const rrule = f.type === 'days' && f.days.length ? `RRULE:FREQ=WEEKLY;BYDAY=${f.days.map((d) => BY[d]).join(',')}` : 'RRULE:FREQ=DAILY';
    const stamp = (d) => `${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}T${z(d.getHours())}${z(d.getMinutes())}00`;
    const end = new Date(start.getTime() + 10 * 60000);
    const icsText = (s) => s.replace(/[\\;,]/g, (c) => '\\' + c);
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Deltask//ES', 'BEGIN:VEVENT',
      `UID:${uid()}@delta-tasks`, `DTSTAMP:${stamp(new Date())}`, `DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`, rrule,
      `SUMMARY:${icsText('Hábito: ' + h.name)}`, 'DESCRIPTION:Recordatorio de Deltask',
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsText(h.name)}`, 'TRIGGER:PT0M', 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    a.download = `recordatorio-${h.name.toLowerCase().replace(/[^a-z0-9áéíóúñ]+/gi, '-').slice(0, 30)}.ics`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast('Abre el archivo y toca "Añadir" para guardarlo en tu calendario');
  }
  // Aviso dentro de la app cuando está abierta a la hora del recordatorio
  function checkReminders() {
    const now = new Date(), k = dayKey(now), hm = `${z(now.getHours())}:${z(now.getMinutes())}`;
    state.reminded ||= {};
    state.habits.forEach((h) => {
      if (!h.remind || h.remind > hm || !scheduledOn(h, k) || habitDone(h, k)) return;
      const key = `${h.id}:${k}`; if (state.reminded[key]) return;
      const late = (now - atTime(k, h.remind)) / 60000; if (late > 90) return;
      state.reminded[key] = true; save();
      toast(`⏰ ${h.name}`);
      try { if ('Notification' in window && Notification.permission === 'granted') navigator.serviceWorker?.ready.then((r) => r.showNotification('Deltask', { body: `Recordatorio: ${h.name}`, icon: 'icons/icon-192.png', tag: key })); } catch (e) {}
    });
    Object.keys(state.reminded).forEach((key) => { if (!key.endsWith(k)) delete state.reminded[key]; });
  }
  setInterval(checkReminders, 30000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkReminders(); });

  // ---------- Pomodoro ----------
  const RING = 2 * Math.PI * 52;
  $('#ring').style.strokeDasharray = RING;
  let tick = null;
  const durationOf = (mode) => (mode === 'focus' ? state.settings.focusMin : state.settings.breakMin) * 60000;
  const timer = () => (state.timer ||= { mode: 'focus', running: false, remaining: durationOf('focus'), endsAt: 0 });
  const remainingMs = () => { const t = timer(); return t.running ? Math.max(0, t.endsAt - Date.now()) : t.remaining; };
  function setMode(mode) { state.timer = { mode, running: false, remaining: durationOf(mode), endsAt: 0 }; save(); renderTimer(); }
  $$('#mode-seg button').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));
  $('#timer-start').addEventListener('click', () => {
    const t = timer(); unlockAudio();
    if (!t.running && 'Notification' in window && Notification.permission === 'default') Notification.requestPermission().catch(() => {});
    if (t.running) { t.remaining = remainingMs(); t.running = false; } else { t.endsAt = Date.now() + t.remaining; t.running = true; }
    save(); renderTimer(); syncSound(); schedulePomodoroPush(); runningNotice();
  });
  $('#timer-reset').addEventListener('click', () => { setMode(timer().mode); syncSound(); schedulePomodoroPush(); });
  $('#focus-pick').addEventListener('change', (e) => { state.focusTask = e.target.value || null; save(); renderFocus(); });

  // aviso del sistema al terminar cada fase, con un consejo distinto cada vez
  const BREAK_TIPS = ['Aprovecha de levantarte y estirar 🧘', 'Hidrátate: toma un vaso de agua 💧', 'Mira algo lejano 20 segundos para descansar la vista 👀', 'Camina un poco y suelta los hombros 🚶', 'Respira hondo tres veces 🌬️', 'Abre una ventana y toma aire fresco 🌿', 'Endereza la espalda y mueve el cuello despacio 🙆'];
  function phaseNotify(wasFocus) {
    const body = wasFocus ? `Pomodoro completo. ${BREAK_TIPS[Math.floor(Math.random() * BREAK_TIPS.length)]}` : 'Descanso terminado. ¡A seguir con foco! 🎯';
    try { if ('Notification' in window && Notification.permission === 'granted') navigator.serviceWorker?.ready.then((r) => r.showNotification(wasFocus ? '¡Pomodoro completo!' : 'Volvamos al foco', { body, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: 'pomodoro', renotify: true, vibrate: [200, 100, 200] })); } catch (e) {}
    return body;
  }
  // aviso fijo mientras corre el pomodoro: se ve en la pantalla bloqueada con la hora de término
  function runningNotice() {
    try {
      if (!('Notification' in window) || Notification.permission !== 'granted' || !navigator.serviceWorker) return;
      const t = timer();
      navigator.serviceWorker.ready.then((r) => {
        if (!t.running) { r.getNotifications({ tag: 'pomodoro' }).then((ns) => ns.forEach((n) => { if (n.data && n.data.running) n.close(); })); return; }
        const end = new Date(t.endsAt).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' });
        const task = state.tasks.find((x) => x.id === state.focusTask);
        r.showNotification(t.mode === 'focus' ? `Foco hasta las ${end}` : `Descanso hasta las ${end}`, {
          body: t.mode === 'focus' ? `${task ? task.title + ' · ' : ''}Te aviso cuando termine.` : 'Te aviso cuando sea hora de volver al foco.',
          icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: 'pomodoro', silent: true, data: { running: true },
        });
      });
    } catch (e) {}
  }
  function startPomodoroFor(t) {
    state.focusTask = t.id;
    if (!timer().running) setMode('focus');
    save(); showTab('focus');
    toast('Pomodoro listo para: ' + t.title);
  }
  function finish() {
    const t = timer();
    beep();
    if (t.mode === 'focus') {
      const k = dayKey();
      state.focus[k] = (state.focus[k] || 0) + state.settings.focusMin;
      const task = state.tasks.find((x) => x.id === state.focusTask);
      if (task) task.focusMin = (task.focusMin || 0) + state.settings.focusMin;
      (state.focusLog ||= []).push({ d: k, m: state.settings.focusMin, task: task ? task.id : null, p: task ? task.project : null });
      state.timer = { mode: 'break', running: false, remaining: durationOf('break'), endsAt: 0 };
      toast(phaseNotify(true));
    } else {
      state.timer = { mode: 'focus', running: false, remaining: durationOf('focus'), endsAt: 0 };
      toast(phaseNotify(false));
    }
    save(); renderFocus(); renderTasks(); syncSound(); schedulePomodoroPush();
  }
  function renderTimer() {
    const t = timer();
    let ms = remainingMs();
    if (t.running && ms <= 0) { finish(); ms = remainingMs(); }
    const sec = Math.ceil(ms / 1000);
    $('#timer').textContent = `${z(Math.floor(sec / 60))}:${z(sec % 60)}`;
    $('#ring').style.strokeDashoffset = RING * (1 - ms / durationOf(timer().mode));
    $('#timer-start').textContent = timer().running ? 'Pausar' : (ms < durationOf(timer().mode) ? 'Seguir' : 'Iniciar');
    $$('#mode-seg button').forEach((b) => b.classList.toggle('on', b.dataset.mode === timer().mode));
    document.title = timer().running ? `${$('#timer').textContent} · Deltask` : 'Deltask';
    clearInterval(tick);
    if (timer().running) tick = setInterval(renderTimer, 500);
  }
  // ---------- Sonidos: mezclador (generados en el teléfono) + música de YouTube ----------
  // Grabaciones reales (carpeta sounds/, ver CREDITS.md) + ruido marrón generado
  const AMBIENT = [
    { id: 'rain', name: 'Lluvia', ic: '🌧', file: 'light-rain' },
    { id: 'window', name: 'Lluvia en la ventana', ic: '🪟', file: 'rain-on-window' },
    { id: 'storm', name: 'Tormenta', ic: '⛈', file: 'thunder' },
    { id: 'sea', name: 'Mar', ic: '🌊', file: 'waves' },
    { id: 'river', name: 'Río', ic: '🏞', file: 'river' },
    { id: 'wind', name: 'Viento', ic: '💨', file: 'wind' },
    { id: 'forest', name: 'Viento en los árboles', ic: '🌲', file: 'wind-in-trees' },
    { id: 'fire', name: 'Fogata', ic: '🔥', file: 'campfire' },
  ];
  const OTHER = [
    { id: 'cafe', name: 'Cafetería', ic: '☕', note: 'Conversaciones y tazas', file: 'cafe' },
    { id: 'library', name: 'Biblioteca', ic: '📚', note: 'Silencio con vida', file: 'library' },
    { id: 'keyboard', name: 'Teclado', ic: '⌨️', note: 'Alguien escribiendo', file: 'keyboard' },
    { id: 'brown', name: 'Ruido de concentración', ic: '〰', note: 'Ruido marrón, parecido al del video de estudio' },
  ];
  const MUSIC = [
    { id: 'jfKfPfyJRdk', name: 'Lofi para estudiar', note: 'Lofi Girl · en vivo' },
    { id: 'nWjC1RnLYbM', name: 'Piano tranquilo', note: 'Lofi Girl · en vivo' },
    { id: '74cOUSKXMz0', name: 'Estudio 50-10', note: 'iCanStudy · 3 horas' },
  ];
  const ALL_SOUNDS = [...AMBIENT, ...OTHER];
  const mix = () => {
    const m = (state.mix ||= {});
    Object.keys(m).forEach((k) => { if (!ALL_SOUNDS.some((x) => x.id === k)) delete m[k]; });
    return m;
  };
  const channels = {};
  const buffers = {};      // archivos ya decodificados
  const loading = new Set();
  let previewing = false;

  function brownBuffer() {
    const len = audioCtx.sampleRate * 6, buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate), d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
    return buf;
  }
  async function getBuffer(x) {
    if (buffers[x.id]) return buffers[x.id];
    if (!x.file) return (buffers[x.id] = brownBuffer());
    loading.add(x.id); if ($('#sounds').open) renderMixer();
    try {
      const res = await fetch(`sounds/${x.file}.mp3`);
      const arr = await res.arrayBuffer();
      buffers[x.id] = await new Promise((ok, ko) => audioCtx.decodeAudioData(arr, ok, ko));
    } catch (e) { toast('No se pudo cargar ' + x.name + '. Revisa tu conexión'); }
    loading.delete(x.id); if ($('#sounds').open) renderMixer();
    return buffers[x.id];
  }
  function buildSound(id) {
    const x = ALL_SOUNDS.find((s) => s.id === id);
    const out = audioCtx.createGain(); out.gain.value = 0;
    out.connect(audioCtx.destination);
    const ch = { out, src: null, stopped: false };
    getBuffer(x).then((buf) => {
      if (!buf || ch.stopped) return;
      const src = audioCtx.createBufferSource(); src.buffer = buf; src.loop = true;
      if (x.file === undefined) { const f = audioCtx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500; src.connect(f); f.connect(out); }
      else src.connect(out);
      src.start(0, Math.random() * Math.max(0, buf.duration - 1));
      ch.src = src;
    });
    ch.stop = () => { ch.stopped = true; try { ch.src && ch.src.stop(); } catch (e) {} try { out.disconnect(); } catch (e) {} };
    return ch;
  }
  const audioActive = () => previewing || (timer().running && timer().mode === 'focus');
  function syncSound() {
    const active = audioActive();
    const want = active ? mix() : {};
    if (active && Object.keys(want).length) unlockAudio();
    Object.keys(channels).forEach((id) => {
      if (!want[id]) {
        const ch = channels[id]; delete channels[id];
        try { ch.out.gain.cancelScheduledValues(audioCtx.currentTime); ch.out.gain.setTargetAtTime(0, audioCtx.currentTime, 0.3); } catch (e) {}
        setTimeout(ch.stop, 1200);
      }
    });
    Object.entries(want).forEach(([id, vol]) => {
      if (!audioCtx) return;
      if (!channels[id]) channels[id] = buildSound(id);
      channels[id].out.gain.setTargetAtTime(vol, audioCtx.currentTime, 0.4);
    });
    syncMusic(active);
    updateSoundBtn();
  }
  function updateSoundBtn() {
    const names = ALL_SOUNDS.filter((x) => mix()[x.id]).map((x) => x.name);
    if (state.music) names.push((MUSIC.find((x) => x.id === state.music.id) || state.music).name);
    $('#sound-btn').textContent = names.length ? '♫ ' + names.join(' + ') : '♫ Silencio';
    $('#sound-btn').classList.toggle('on', names.length > 0);
  }

  // Hoja de sonidos
  const soundsDlg = $('#sounds');
  $('#sound-btn').addEventListener('click', () => { unlockAudio(); previewing = true; renderMixer(); soundsDlg.showModal(); syncSound(); });
  soundsDlg.addEventListener('close', () => { previewing = false; syncSound(); });
  $('#mix-stop').addEventListener('click', () => { state.mix = {}; state.music = null; save(); renderMixer(); syncSound(); });
  function mixRow(x) {
    const vol = mix()[x.id];
    return `<div class="mix-row ${vol ? 'on' : ''}" data-id="${x.id}">
      <button type="button" class="mix-toggle"><span class="mix-ic">${x.ic}</span><span><b>${x.name}</b>${loading.has(x.id) ? '<small>Cargando…</small>' : x.note ? `<small>${x.note}</small>` : ''}</span><i class="mix-dot"></i></button>
      ${vol ? `<input type="range" min="0.05" max="1" step="0.05" value="${vol}" aria-label="Volumen de ${x.name}">` : ''}
    </div>`;
  }
  function renderMixer() {
    $('#mix-ambient').innerHTML = AMBIENT.map(mixRow).join('');
    $('#mix-other').innerHTML = OTHER.map(mixRow).join('');
    const n = AMBIENT.filter((x) => mix()[x.id]).length, n2 = OTHER.filter((x) => mix()[x.id]).length;
    $('#amb-count').textContent = n ? `· ${n} activo${n > 1 ? 's' : ''}` : '';
    $('#other-count').textContent = n2 ? `· ${n2} activo${n2 > 1 ? 's' : ''}` : '';
    const cur = state.music;
    const list = [...MUSIC]; if (cur && !MUSIC.some((m) => m.id === cur.id)) list.push({ id: cur.id, name: cur.name, note: 'Tu enlace' });
    $('#mix-music').innerHTML = list.map((m) => `<button type="button" class="music-opt ${cur && cur.id === m.id ? 'on' : ''}" data-m="${m.id}"><b>${esc(m.name)}</b><small>${esc(m.note || '')}</small></button>`).join('');
    $('#music-now').textContent = cur ? '· ' + (MUSIC.find((m) => m.id === cur.id) || cur).name : '';
    if (cur) $('#music-group').open = true;
    $$('#sounds .mix-row').forEach((row) => {
      const id = row.dataset.id;
      $('.mix-toggle', row).onclick = () => { if (mix()[id]) delete mix()[id]; else mix()[id] = 0.6; save(); renderMixer(); syncSound(); };
      const r = $('input', row); if (r) r.oninput = (e) => { mix()[id] = Number(e.target.value); save(); syncSound(); };
    });
    $$('#mix-music .music-opt').forEach((b) => b.onclick = () => {
      const m = MUSIC.find((x) => x.id === b.dataset.m) || state.music;
      state.music = state.music && state.music.id === b.dataset.m ? null : { id: b.dataset.m, name: m.name };
      save(); renderMixer(); syncSound();
    });
  }
  $('#yt-add').addEventListener('click', () => {
    const v = $('#yt-link').value.trim();
    const m = v.match(/(?:v=|youtu\.be\/|embed\/|live\/|shorts\/)([\w-]{11})/) || v.match(/^([\w-]{11})$/);
    if (!m) { toast('No reconozco ese link de YouTube'); return; }
    state.music = { id: m[1], name: 'Mi enlace' }; $('#yt-link').value = '';
    save(); renderMixer(); syncSound();
  });

  // Reproductor de YouTube (pequeño y visible, como exige YouTube)
  let ytPlayer = null, ytReady = false, ytLoading = false, ytCurrent = null;
  const ytQueue = [];
  function loadYT(cb) {
    if (ytReady) return cb();
    ytQueue.push(cb);
    if (!ytLoading) {
      ytLoading = true;
      window.onYouTubeIframeAPIReady = () => { ytReady = true; ytQueue.splice(0).forEach((f) => f()); };
      const tag = document.createElement('script'); tag.src = 'https://www.youtube.com/iframe_api'; document.head.appendChild(tag);
    }
  }
  function syncMusic(active) {
    const want = state.music && active;
    $('#yt-wrap').classList.toggle('on', !!state.music);
    if (!state.music) { if (ytPlayer && ytPlayer.pauseVideo) try { ytPlayer.pauseVideo(); } catch (e) {} return; }
    loadYT(() => {
      if (!ytPlayer) {
        ytCurrent = state.music.id;
        ytPlayer = new YT.Player('yt-player', { videoId: state.music.id, host: 'https://www.youtube-nocookie.com', playerVars: { playsinline: 1, rel: 0 },
          events: { onReady: () => syncMusic(audioActive()) } });
        return;
      }
      if (!ytPlayer.loadVideoById || !state.music) return;
      try {
        if (state.music.id !== ytCurrent) { ytCurrent = state.music.id; if (want) ytPlayer.loadVideoById(state.music.id); else ytPlayer.cueVideoById(state.music.id); }
        else if (want) ytPlayer.playVideo(); else ytPlayer.pauseVideo();
      } catch (e) {}
    });
  }
  let audioCtx = null;
  function unlockAudio() { try { if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)(); audioCtx.resume(); } catch (e) {} }
  function beep() {
    try {
      if (!audioCtx) return;
      [0, 0.35, 0.7].forEach((delay) => {
        const o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.frequency.value = 880; o.connect(g); g.connect(audioCtx.destination);
        const t0 = audioCtx.currentTime + delay;
        g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.3, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.25);
        o.start(t0); o.stop(t0 + 0.3);
      });
    } catch (e) {}
  }
  function renderFocus() {
    const today = dayKey();
    const pending = state.tasks.filter((t) => !t.done && (!t.date || t.date <= today)).sort((a, b) => ((a.date || '') === (b.date || '') ? a.order - b.order : (a.date || '') < (b.date || '') ? 1 : -1));
    const cur = state.tasks.find((t) => t.id === state.focusTask);
    $('#focus-pick').innerHTML = '<option value="">Sin tarea</option>' + pending.map((t) => `<option value="${t.id}" ${t.id === state.focusTask ? 'selected' : ''}>${esc(t.title)}</option>`).join('');
    $('#focus-task').innerHTML = cur ? `Trabajando en <b>${esc(cur.title)}</b>${cur.focusMin ? ` · ${fmtMin(cur.focusMin)} de foco` : ''}` : '';
    const m = state.focus[today] || 0;
    $('#focus-today').textContent = `Hoy ${fmtMin(m)}`;
    const days = Array.from({ length: 7 }, (_, i) => addDays(mondayOf(new Date()), i));
    const vals = days.map((d) => state.focus[dayKey(d)] || 0);
    const max = Math.max(1, ...vals);
    $('#focus-bars').innerHTML = days.map((d, i) => `<div class="fw-bar ${dayKey(d) === today ? 'today' : ''}" title="${fmtMin(vals[i])}"><i style="height:${Math.max(6, Math.round((vals[i] / max) * 100))}%" class="${vals[i] ? 'on' : ''}"></i><span>${DOW[d.getDay()]}</span></div>`).join('');
    updateSoundBtn();
    renderTimer();
  }

  // ---------- Salud ----------
  const H = () => (state.health[dayKey()] ||= { water: 0, sleep: null, mood: null });
  $('#water-plus').addEventListener('click', () => { H().water++; save(); renderHealth(); if (H().water === state.settings.waterGoal) toast('💧 ¡Meta de agua cumplida!'); });
  $('#water-minus').addEventListener('click', () => { H().water = Math.max(0, H().water - 1); save(); renderHealth(); });
  $('#sleep-range').addEventListener('input', (e) => { H().sleep = Number(e.target.value); save(); renderHealth(); });
  $$('#moods button').forEach((b) => b.addEventListener('click', () => { const m = Number(b.dataset.m); H().mood = H().mood === m ? null : m; save(); renderHealth(); }));
  const moodNames = { 1: 'Mal', 2: 'Bajo', 3: 'Normal', 4: 'Bien', 5: 'Muy bien' };
  const moodEmoji = ['', '😞', '😕', '😐', '🙂', '😄'];
  function renderHealth() {
    const h = state.health[dayKey()] || { water: 0, sleep: null, mood: null };
    const goal = state.settings.waterGoal;
    $('#water-label').textContent = `${h.water} / ${goal}`;
    $('#water-glasses').innerHTML = Array.from({ length: Math.max(goal, h.water) }, (_, i) => `<span class="${i < h.water ? 'on' : ''}">💧</span>`).join('');
    $('#sleep-range').value = h.sleep ?? 0;
    $('#sleep-label').textContent = h.sleep == null ? 'Sin registrar' : `${h.sleep} h`;
    $$('#moods button').forEach((b) => b.classList.toggle('on', Number(b.dataset.m) === h.mood));
    $('#mood-label').textContent = h.mood ? moodNames[h.mood] : 'Sin registrar';
    bars('#water-bars', (k) => state.health[k]?.water || 0, (v) => v || '');
    bars('#sleep-bars', (k) => state.health[k]?.sleep || 0, (v) => v || '');
    bars('#mood-bars', (k) => state.health[k]?.mood || 0, (v) => moodEmoji[v] || '', 5);
  }
  function bars(sel, get, label, fixedMax) {
    const days = Array.from({ length: 7 }, (_, i) => addDays(new Date(), i - 6));
    const vals = days.map((d) => get(dayKey(d)));
    const max = fixedMax || Math.max(1, ...vals);
    const today = dayKey();
    $(sel).innerHTML = days.map((d, i) => `<div class="bar ${dayKey(d) === today ? 'today' : ''}"><b>${label(vals[i])}</b><i style="height:${Math.round((vals[i] / max) * 100)}%"></i>${DOW[d.getDay()]}</div>`).join('');
  }


  // ---------- Summary ----------
  function dayScore(k) {
    const ts = tasksOn(k), hs = state.habits, parts = [];
    if (ts.length) parts.push(ts.filter((t) => t.done).length / ts.length);
    const dueH = hs.filter((h) => scheduledOn(h, k)); if (dueH.length) parts.push(dueH.filter((h) => habitDone(h, k)).length / dueH.length);
    const f = state.focus[k] || 0;
    if (f) parts.push(Math.min(1, f / 100));
    if (!parts.length) return { level: 0, any: false };
    const avg = parts.reduce((a, b) => a + b, 0) / parts.length;
    return { level: avg === 0 ? 0 : avg < 0.34 ? 1 : avg < 0.67 ? 2 : avg < 1 ? 3 : 4, any: true, avg };
  }
  $('#sum-prev').addEventListener('click', () => { sumCursor = new Date(sumCursor.getFullYear(), sumCursor.getMonth() - 1, 1); renderSummary(); });
  $('#sum-next').addEventListener('click', () => { sumCursor = new Date(sumCursor.getFullYear(), sumCursor.getMonth() + 1, 1); renderSummary(); });
  function renderSummary() {
    const today = dayKey();
    const first = new Date(sumCursor.getFullYear(), sumCursor.getMonth(), 1);
    const nDays = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    $('#sum-title').textContent = monthName(first);
    let tasksDone = 0, focusMin = 0, workMin = 0;
    const monthKeys = [];
    for (let i = 1; i <= nDays; i++) {
      const k = dayKey(new Date(first.getFullYear(), first.getMonth(), i));
      monthKeys.push(k);
      tasksDone += tasksOn(k).filter((t) => t.done).length;
      focusMin += state.focus[k] || 0;
      const w = state.workdays[k]; if (w) workMin += ((w.end || (k === today ? Date.now() : w.start)) - w.start) / 60000;
    }
    renderHabitCalendars(first, monthKeys);
    renderWeekCard(); renderTrends();
    renderFocusTags(); reviewCard();
    $('#month-stats').innerHTML = `
      <div class="stat"><b>${tasksDone}</b><span>tareas hechas</span></div>
      <div class="stat"><b>${fmtMin(focusMin)}</b><span>de foco</span></div>
      <div class="stat"><b>${fmtMin(workMin)}</b><span>de jornada</span></div>`;
    // Por proyecto y precisión de estimación (tareas hechas del mes)
    const doneMonth = state.tasks.filter((t) => t.done && t.date && monthKeys.includes(t.date));
    const byProj = state.projects.map((p) => {
      const ts = doneMonth.filter((t) => t.project === p.id);
      return { p, n: ts.length, min: ts.reduce((s, t) => s + (t.focusMin || t.est), 0) };
    }).filter((x) => x.n);
    const maxMin = Math.max(1, ...byProj.map((x) => x.min));
    const withReal = doneMonth.filter((t) => t.focusMin);
    const factor = withReal.length ? withReal.reduce((s, t) => s + t.focusMin, 0) / withReal.reduce((s, t) => s + t.est, 0) : null;
    $('#proj-summary').innerHTML = `
      <div class="card-head"><h3>Por etiqueta</h3></div>
      ${byProj.length ? byProj.map((x) => `<div class="pbar"><span><i style="background:${x.p.color}"></i>${esc(x.p.name)}</span><div><i style="width:${(x.min / maxMin) * 100}%;background:${x.p.color}"></i></div><b>${fmtMin(x.min)}</b></div>`).join('')
        : '<p class="small muted">Aún no hay tareas completadas con etiqueta este mes.</p>'}
      <div class="card-head" style="margin-top:16px"><h3>Estimado vs real</h3></div>
      <p class="small muted" style="margin:0">${factor == null ? 'Usa pomodoros en tus tareas para comparar el tiempo real con lo estimado.'
        : factor > 1.05 ? `Tus tareas te toman en promedio <b>${factor.toFixed(1).replace('.', ',')}×</b> lo que estimas. Conviene estimar un poco más.`
        : factor < 0.95 ? `Terminas en promedio en <b>${Math.round(factor * 100)}%</b> del tiempo estimado. Estimas con holgura.`
        : 'Tus estimaciones son muy precisas. ¡Bien!'}</p>`;
    renderDayDetail(sumSelected);
  }
  // ---------- Resumen semanal y tendencias ----------
  function weekStats(monday) {
    const today = dayKey();
    const keys = Array.from({ length: 7 }, (_, i) => dayKey(addDays(monday, i))).filter((k) => k <= today);
    let focus = 0, work = 0, tasks = 0, due = 0, hdone = 0;
    keys.forEach((k) => {
      focus += state.focus[k] || 0;
      const w = state.workdays[k]; if (w) work += ((w.end || (k === today ? Date.now() : w.start)) - w.start) / 60000;
      tasks += tasksOn(k).filter((t) => t.done).length;
      state.habits.forEach((h) => { if (freqOf(h).type !== 'weekly' && scheduledOn(h, k)) { due++; if (habitDone(h, k)) hdone++; } });
    });
    state.habits.forEach((h) => { const f = freqOf(h); if (f.type === 'weekly' && keys.length) { due += f.times; hdone += Math.min(f.times, keys.filter((k) => habitDone(h, k)).length); } });
    return { keys, focus, work, tasks, habitPct: due ? Math.round((hdone / due) * 100) : null };
  }
  function renderWeekCard() {
    const mon = mondayOf(new Date());
    const cur = weekStats(mon), prev = weekStats(addDays(mon, -7));
    const delta = (a, b, fmt) => {
      if (!b && !a) return '';
      if (!b) return '<span class="up">nuevo</span>';
      const d = Math.round(((a - b) / b) * 100);
      return d === 0 ? '<span class="eq">=</span>' : `<span class="${d > 0 ? 'up' : 'down'}">${d > 0 ? '↑' : '↓'} ${Math.abs(d)}%</span>`;
    };
    // mejor día y hábito más constante
    let best = null;
    cur.keys.forEach((k) => { const sc = dayScore(k); if (sc.any && (!best || sc.avg > best.avg)) best = { k, avg: sc.avg }; });
    const habitRank = state.habits.map((h) => ({ h, n: cur.keys.filter((k) => habitDone(h, k)).length })).sort((a, b) => b.n - a.n)[0];
    $('#week-card').innerHTML = `
      <div class="card-head"><h3>Esta semana</h3>${ib('semana')}</div>
      <div class="wk-grid">
        <div><b>${fmtMin(cur.focus)}</b><span>foco ${delta(cur.focus, prev.focus)}</span></div>
        <div><b>${fmtMin(cur.work)}</b><span>jornada ${delta(cur.work, prev.work)}</span></div>
        <div><b>${cur.tasks}</b><span>tareas ${delta(cur.tasks, prev.tasks)}</span></div>
        <div><b>${cur.habitPct == null ? '—' : cur.habitPct + '%'}</b><span>hábitos ${cur.habitPct != null && prev.habitPct != null ? delta(cur.habitPct, prev.habitPct) : ''}</span></div>
      </div>
      <ul class="wk-notes">
        ${best ? `<li>⭐ Mejor día: <b>${parseKey(best.k).toLocaleDateString('es-CL', { weekday: 'long' })}</b> (${Math.round(best.avg * 100)}%)</li>` : ''}
        ${habitRank && habitRank.n ? `<li>🔥 Más constante: <b>${esc(habitRank.h.name)}</b> (${habitRank.n} de ${cur.keys.length} días)</li>` : ''}
      </ul>`;
  }
  function renderTrends() {
    const mon = mondayOf(new Date());
    const weeks = Array.from({ length: 8 }, (_, i) => addDays(mon, (i - 7) * 7));
    const data = weeks.map((m) => { const s = weekStats(m); return { m, f: s.focus / 60, w: s.work / 60 }; });
    const max = Math.max(1, ...data.map((d) => Math.max(d.f, d.w)));
    $('#trend-card').innerHTML = `
      <div class="card-head"><h3>Últimas 8 semanas ${ib('tendencia')}</h3><span class="tr-legend"><i class="f"></i>foco <i class="w"></i>jornada</span></div>
      <div class="tr-chart">${data.map((d, i) => `
        <div class="tr-col ${i === 7 ? 'now' : ''}" title="Foco ${d.f.toFixed(1)} h · Jornada ${d.w.toFixed(1)} h">
          <div class="tr-bars"><i class="w" style="height:${(d.w / max) * 100}%"></i><i class="f" style="height:${(d.f / max) * 100}%"></i></div>
          <span>${d.m.getDate()}/${d.m.getMonth() + 1}</span>
        </div>`).join('')}</div>
      <p class="small muted" style="margin:8px 0 0">Horas por semana. Máximo: ${max.toFixed(1)} h.</p>`;
  }

  // Un calendario por hábito (y agua), deslizable hacia el lado
  let hcalIndex = 0;
  function habitCalendars() {
    const list = state.habits.map((h, i) => ({ key: 'h:' + h.id, name: h.name, ic: GROUP_IC[h.group] || '•', color: i % 3, done: (k) => habitDone(h, k), due: (k) => scheduledOn(h, k) }));
    list.push({ key: 'focus', name: 'Días con foco', ic: '◷', color: 1, done: (k) => (state.focus[k] || 0) > 0 });
    return list;
  }
  function renderHabitCalendars(first, monthKeys) {
    const today = dayKey();
    const cals = habitCalendars();
    const offset = (first.getDay() + 6) % 7;
    const track = $('#hcal-track');
    const prevScroll = track.scrollLeft;
    track.innerHTML = cals.map((c) => {
      const past = monthKeys.filter((k) => k <= today && (!c.due || c.due(k)));
      const count = past.filter((k) => c.done(k)).length;
      let run = 0, d = new Date(); if (!c.done(dayKey(d))) d = addDays(d, -1); while (c.done(dayKey(d)) && run < 1000) { run++; d = addDays(d, -1); }
      const days = monthKeys.map((k, i) => `<button class="hd ${k > today ? 'future' : c.done(k) ? 'on c' + c.color : c.due && !c.due(k) ? 'skip' : ''} ${k === today ? 'today' : ''} ${k === sumSelected ? 'sel' : ''}" data-k="${k}">${i + 1}</button>`).join('');
      return `<div class="hcal">
        <div class="hcal-head"><span class="hcal-ic">${c.ic}</span><b>${esc(c.name)}</b><span class="hcal-count">${count}/${past.length || 0} días${run > 1 ? ` · 🔥 ${run}` : ''}</span></div>
        <div class="heat-dow"><span>L</span><span>M</span><span>X</span><span>J</span><span>V</span><span>S</span><span>D</span></div>
        <div class="heat">${'<span class="blank"></span>'.repeat(offset)}${days}</div>
      </div>`;
    }).join('');
    $('#hcal-dots').innerHTML = cals.length > 1 ? cals.map((_, i) => `<i class="${i === hcalIndex ? 'on' : ''}"></i>`).join('') : '';
    track.scrollLeft = prevScroll || hcalIndex * track.clientWidth;
    $$('#hcal-track .hd').forEach((b) => b.addEventListener('click', () => { sumSelected = b.dataset.k; renderSummary(); }));
  }
  $('#hcal-track').addEventListener('scroll', () => {
    const t = $('#hcal-track');
    const i = Math.round(t.scrollLeft / Math.max(1, t.clientWidth));
    if (i !== hcalIndex) { hcalIndex = i; $$('#hcal-dots i').forEach((d, j) => d.classList.toggle('on', j === i)); }
  }, { passive: true });
  function renderDayDetail(k) {
    const ts = tasksOn(k).sort((a, b) => a.order - b.order);
    const hs = state.habits, h = state.health[k] || {}, sc = dayScore(k);
    $('#day-detail').innerHTML = `
      <div class="card-head"><h3>${longDate(k)}</h3><span class="chip ${sc.level >= 3 ? 'sea' : ''}">${sc.any ? Math.round(sc.avg * 100) + '%' : 'Sin datos'}</span></div>
      <div class="detail-grid">
        <div><b>${ts.filter((t) => t.done).length}/${ts.length}</b><span>tareas</span></div>
        <div><b>${hs.filter((x) => scheduledOn(x, k) && habitDone(x, k)).length}/${hs.filter((x) => scheduledOn(x, k)).length}</b><span>hábitos</span></div>
        <div><b>${fmtMin(state.focus[k] || 0)}</b><span>de foco</span></div>
        ${h.water || h.sleep != null || h.mood ? `<div><b>${h.water || 0} 💧 · ${h.sleep != null ? h.sleep + ' h' : '—'} · ${h.mood ? moodEmoji[h.mood] : '—'}</b><span>agua · sueño · ánimo</span></div>` : ''}
      </div>
      ${ts.length ? `<ul class="detail-list">${ts.map((t) => `<li class="${t.done ? 'done' : ''}">${t.done ? '✓' : '○'} ${esc(t.title)}</li>`).join('')}</ul>` : ''}
      <button class="mini" id="detail-report" style="margin-top:12px">Ver reporte de este día</button>`;
    $('#detail-report').onclick = () => { reportDay = k; showTab('report'); };
  }

  // ---------- Reporte del día ----------
  $('#rep-prev').addEventListener('click', () => { reportDay = dayKey(addDays(parseKey(reportDay), -1)); renderReport(); });
  $('#rep-next').addEventListener('click', () => { reportDay = dayKey(addDays(parseKey(reportDay), 1)); renderReport(); });
  function reportData(k) {
    const today = dayKey();
    const ts = tasksOn(k).sort((a, b) => a.order - b.order);
    const done = ts.filter((t) => t.done), pend = ts.filter((t) => !t.done);
    const w = state.workdays[k];
    const workMin = w ? ((w.end || (k === today ? Date.now() : w.start)) - w.start) / 60000 : 0;
    const h = state.health[k] || {};
    const habitsDue = state.habits.filter((x) => scheduledOn(x, k));
    const habitsDone = habitsDue.filter((x) => habitDone(x, k));
    return { ts, done, pend, w, workMin, h, habitsDone, habitsDue, focus: state.focus[k] || 0,
      estDone: done.reduce((s, t) => s + t.est, 0), realDone: done.reduce((s, t) => s + (t.focusMin || 0), 0) };
  }
  function reportText(k) {
    const r = reportData(k);
    const proj = (t) => { const p = projectOf(t.project); return p ? ` [${p.name}]` : ''; };
    const lines = [
      `Reporte del día — ${longDate(k)}`, '',
      `Jornada: ${r.w ? `${fmtClock(new Date(r.w.start))} – ${r.w.end ? fmtClock(new Date(r.w.end)) : 'en curso'} (${fmtMin(r.workMin)})` : 'no registrada'}`,
      `Foco (pomodoro): ${fmtMin(r.focus)}`,
      `Tareas: ${r.done.length} de ${r.ts.length} completadas`, '',
      'Completadas:', ...(r.done.length ? r.done.map((t) => `  ✓ ${t.title}${proj(t)} — estimado ${fmtMin(t.est)}${t.focusMin ? `, real ${fmtMin(t.focusMin)}` : ''}`) : ['  —']), '',
      'Pendientes:', ...(r.pend.length ? r.pend.map((t) => `  ○ ${t.title}${proj(t)} — ${fmtMin(t.est)}`) : ['  —']), '',
      `Hábitos: ${r.habitsDone.length} de ${r.habitsDue.length}${r.habitsDone.length ? ' (' + r.habitsDone.map((x) => x.name).join(', ') + ')' : ''}`,
      ...(r.h.water || r.h.sleep != null || r.h.mood ? [`Salud: agua ${r.h.water || 0} vasos · sueño ${r.h.sleep != null ? r.h.sleep + ' h' : '—'} · ánimo ${r.h.mood ? moodNames[r.h.mood] : '—'}`] : []),
    ];
    return lines.join('\n');
  }
  function renderReport() {
    const k = reportDay, r = reportData(k);
    $('#rep-title').textContent = longDate(k);
    $('#rep-next').disabled = k >= dayKey();
    const proj = (t) => { const p = projectOf(t.project); return p ? `<i class="pdot" style="background:${p.color}"></i>` : ''; };
    $('#report-body').innerHTML = `
      <div class="stats">
        <div class="stat"><b>${r.w ? fmtMin(r.workMin) : '—'}</b><span>${r.w ? `${fmtClock(new Date(r.w.start))} – ${r.w.end ? fmtClock(new Date(r.w.end)) : 'ahora'}` : 'jornada'}</span></div>
        <div class="stat"><b>${fmtMin(r.focus)}</b><span>de foco</span></div>
        <div class="stat"><b>${r.done.length}/${r.ts.length}</b><span>tareas</span></div>
      </div>
      <div class="card">
        <div class="card-head"><h3>Completadas</h3>${r.realDone ? `<span class="chip">real ${fmtMin(r.realDone)} / est. ${fmtMin(r.estDone)}</span>` : ''}</div>
        ${r.done.length ? `<ul class="detail-list">${r.done.map((t) => `<li>✓ ${proj(t)}${esc(t.title)}<span class="muted small" style="margin-left:auto">${t.focusMin ? fmtMin(t.focusMin) + ' / ' : ''}${fmtMin(t.est)}</span></li>`).join('')}</ul>` : '<p class="small muted">Ninguna todavía.</p>'}
        <div class="card-head" style="margin-top:14px"><h3>Pendientes</h3></div>
        ${r.pend.length ? `<ul class="detail-list">${r.pend.map((t) => `<li>○ ${proj(t)}${esc(t.title)}<span class="muted small" style="margin-left:auto">${fmtMin(t.est)}</span></li>`).join('')}</ul>` : '<p class="small muted">Nada pendiente. 🎉</p>'}
      </div>
      <div class="card">
        <div class="detail-grid" style="margin:0">
          <div><b>${r.habitsDone.length}/${r.habitsDue.length}</b><span>hábitos</span></div>
          ${r.h.water || r.h.sleep != null || r.h.mood ? `<div><b>${r.h.water || 0} 💧 · ${r.h.sleep != null ? r.h.sleep + ' h' : '—'} · ${r.h.mood ? moodEmoji[r.h.mood] : '—'}</b><span>agua · sueño · ánimo</span></div>` : ''}
        </div>
      </div>
      <div class="row-center">
        <button class="btn" id="rep-share">Compartir o enviar</button>
        <button class="btn ghost" id="rep-copy">Copiar texto</button>
      </div>
      <p class="small muted" style="text-align:center;margin-top:14px">Más adelante: envío automático a tu correo cada noche (requiere crear una cuenta).</p>`;
    $('#rep-copy').onclick = async () => { try { await navigator.clipboard.writeText(reportText(k)); toast('Reporte copiado'); } catch (e) { toast('No se pudo copiar'); } };
    $('#rep-share').onclick = async () => {
      const text = reportText(k);
      if (navigator.share) { try { await navigator.share({ title: 'Reporte del día', text }); } catch (e) {} }
      else location.href = `mailto:?subject=${encodeURIComponent('Reporte del día — ' + longDate(k))}&body=${encodeURIComponent(text)}`;
    };
  }

  // ---------- Ajustes y respaldo ----------
  const dlg = $('#settings');
  function renderProjectSettings() {
    $('#set-projects').innerHTML = state.projects.map((p) => `<li><i style="background:${p.color}"></i><span>${esc(p.name)}</span><button type="button" class="del" data-pid="${p.id}" aria-label="Borrar etiqueta">×</button></li>`).join('');
    $$('#set-projects .del').forEach((b) => b.onclick = () => {
      const p = projectOf(b.dataset.pid);
      if (!confirm(`¿Borrar la etiqueta "${p.name}"? Sus tareas quedan sin etiqueta.`)) return;
      state.projects = state.projects.filter((x) => x !== p);
      state.tasks.forEach((t) => { if (t.project === p.id) t.project = null; });
      if (state.lastProject === p.id) state.lastProject = null;
      if (state.filter === p.id) state.filter = 'all';
      save(); renderProjectSettings();
    });
  }
  $('#add-project').addEventListener('click', () => {
    const inp = $('#new-project'); const v = inp.value.trim(); if (!v) return;
    const used = state.projects.map((p) => p.color);
    const color = PROJECT_COLORS.find((c) => !used.includes(c)) || PROJECT_COLORS[state.projects.length % PROJECT_COLORS.length];
    state.projects.push({ id: 'p-' + uid(), name: v, color });
    inp.value = ''; save(); renderProjectSettings();
  });
  function meIni() { const n = (state.profile.name || (user && user.name) || '').trim(); return n ? n.split(/\s+/).slice(0, 2).map((w) => w[0].toUpperCase()).join('') : ''; }
  const PERSON = '<svg viewBox="0 0 24 24"><circle cx="12" cy="8.5" r="3.6"/><path d="M5 20c.8-3.6 3.6-5.6 7-5.6s6.2 2 7 5.6"/></svg>';
  function renderMe() {
    const ini = meIni(), b = $('#btn-me');
    if (b) b.innerHTML = ini ? `<span class="me-ini">${esc(ini)}</span>` : PERSON;
    const h = $('#pf-hero'); if (!h) return;
    const nm = (state.profile.name || (user && user.name) || '').trim(), occ = OCCUPATIONS[state.profile.occupation];
    h.innerHTML = `<span class="pf-av">${ini ? esc(ini) : PERSON}</span><div><b>${esc(nm || 'Tu perfil')}</b><span>${occ ? esc(occ.label) + ' · ' : ''}${user ? esc(user.email) : 'Sin cuenta · tus datos están solo en este teléfono'}</span></div>`;
  }
  // la burbuja abre la cinta con los títulos; cada uno abre su ventana
  PfPanel.init({
    btn: $('#btn-me'), root: $('#settings form'),
    header: () => { renderMe(); return `<div class="pfp-me">${$('#pf-hero').innerHTML}</div>`; },
    currentTab: () => null,
    showPage: (title) => { $('#pf-title').textContent = title; openSettings(); },
    leave: () => { if (dlg.open) dlg.close(); },
  });
  $('#edit-profile').addEventListener('click', () => { dlg.close(); openOnboarding(true); });
  function openSettings() {
    const s = state.settings;
    renderAccount(); renderMe(); applySupport();
    $('#set-focus').value = s.focusMin; $('#set-break').value = s.breakMin; $('#set-water').value = s.waterGoal;
    $('#set-wstart').value = s.workStart; $('#set-wend').value = s.workEnd;
    $('#set-theme').value = s.theme || 'auto';
    $('#set-collab').checked = s.collabToday !== false;
    renderProjectSettings();
    if (!dlg.open) dlg.showModal();
  }
  dlg.addEventListener('close', () => {
    if (window.PfPanel) PfPanel.left();
    const clamp = (v, lo, hi, d) => { v = parseInt(v, 10); return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d; };
    const s = state.settings, old = { ...s };
    s.focusMin = clamp($('#set-focus').value, 1, 120, s.focusMin);
    s.breakMin = clamp($('#set-break').value, 1, 60, s.breakMin);
    s.waterGoal = clamp($('#set-water').value, 1, 20, s.waterGoal);
    s.theme = $('#set-theme').value; applyTheme();
    s.collabToday = $('#set-collab').checked;
    if (/^\d\d:\d\d$/.test($('#set-wstart').value)) s.workStart = $('#set-wstart').value;
    if (/^\d\d:\d\d$/.test($('#set-wend').value)) s.workEnd = $('#set-wend').value;
    if ((old.focusMin !== s.focusMin || old.breakMin !== s.breakMin) && !timer().running) setMode(timer().mode);
    save(); renderAll();
  });
  $('#export-health').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify({ app: 'phi-tasks', kind: 'salud', exported: new Date().toISOString(), health: state.health }, null, 1)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `phi-salud-para-sigma-${dayKey()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });
  $('#export').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `delta-respaldo-${dayKey()}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  $('#import').addEventListener('change', async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      if (!data || !Array.isArray(data.habits) || !Array.isArray(data.tasks)) throw new Error('formato');
      if (!confirm('Esto reemplaza todos los datos actuales. ¿Continuar?')) return;
      state = migrate(Object.assign(defaults(), data, { v: data.v || 1 })); state.profile.onboarded = true; save(); renderAll(); if (dlg.open) dlg.close(); if ($('#onboard').classList.contains('on')) closeOnboarding(); toast('Respaldo importado: tus tareas están aquí');
    } catch (err) { alert('El archivo no es un respaldo válido.'); }
    e.target.value = '';
  });



  // Apoya el proyecto: opinión pública y aporte voluntario (el link de aporte vive en matinavea-lab.github.io/apoyo.json)
  let supportCfg = null;
  function applySupport(root = document) {
    const put = (j) => $$('[data-donate]', root).forEach((a) => { if (j && j.donateUrl) { a.href = j.donateUrl; a.classList.remove('hidden'); if (j.label) a.textContent = j.label; } });
    if (supportCfg) { put(supportCfg); return; }
    fetch('https://matinavea-lab.github.io/apoyo.json', { cache: 'no-cache' }).then((r) => r.json()).then((j) => { supportCfg = j; put(j); }).catch(() => {});
  }
  document.addEventListener('click', (e) => { if (e.target.closest('[data-go="settings"]')) setTimeout(() => applySupport(), 50); }, true);
  applySupport();

  // ---------- Bienvenida y perfil ----------
  const OCCUPATIONS = {
    estudiante: { label: 'Estudiante', ic: '🎓', tags: ['Ramos', 'Estudio', 'Trabajos', 'Personal'] },
    oficina: { label: 'Trabajo de oficina', ic: '💼', tags: ['Reuniones', 'Proyectos', 'Correos', 'Personal'] },
    docencia: { label: 'Docencia', ic: '🍎', tags: ['Clases', 'Preparación', 'Corrección', 'Personal'] },
    investigacion: { label: 'Investigación', ic: '🔬', tags: ['Investigación', 'Escritura', 'Lectura', 'Personal'] },
    independiente: { label: 'Independiente', ic: '🧰', tags: ['Clientes', 'Proyectos', 'Administración', 'Personal'] },
    salud: { label: 'Salud', ic: '🩺', tags: ['Turnos', 'Pacientes', 'Formación', 'Personal'] },
    otro: { label: 'Otro', ic: '✳︎', tags: ['Trabajo', 'Hogar', 'Personal'] },
  };
  const SUGGESTED_HABITS = [
    { name: 'Tomar agua al despertar', group: 'morning' },
    { name: 'Leer 20 minutos', group: 'evening' },
    { name: 'Hacer ejercicio', group: 'afternoon' },
    { name: 'Meditar 5 minutos', group: 'morning' },
    { name: 'Desconectarse antes de dormir', group: 'evening' },
  ];
  const DAY_LETTERS = [[1, 'L'], [2, 'M'], [3, 'X'], [4, 'J'], [5, 'V'], [6, 'S'], [0, 'D']];
  let ob = null; // borrador del asistente

  function openOnboarding(editing = false) {
    const st = state.settings;
    ob = {
      editing, step: 0,
      name: state.profile.name, occupation: state.profile.occupation,
      tags: state.projects.map((p) => p.name),
      workStart: st.workStart, workEnd: st.workEnd, workDays: [...st.workDays],
      waterGoal: st.waterGoal, focusMin: st.focusMin, breakMin: st.breakMin,
      habits: new Set(),
    };
    $('#onboard').classList.add('on');
    document.body.classList.add('noscroll');
    renderOnboarding();
  }
  function closeOnboarding() { $('#onboard').classList.remove('on'); document.body.classList.remove('noscroll'); }

  const STEPS = ['welcome', 'occupation', 'tags', 'schedule', 'goals', 'done'];
  function renderOnboarding() {
    const el = $('#onboard .ob-card');
    const step = STEPS[ob.step];
    let body = '';
    if (step === 'welcome') body = `
      <div class="ob-hero"><svg class="ob-fol" viewBox="0 0 400 130" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1"><path d="M0 22 C80 14 140 44 200 36 S320 8 400 20"/><path d="M0 46 C70 38 150 68 210 60 S330 30 400 44"/><path d="M0 70 C90 62 140 94 200 86 S310 56 400 68"/><path d="M0 94 C60 88 160 114 220 104 S340 80 400 92"/><path d="M0 118 C80 112 150 130 210 126 S320 104 400 114"/></g></svg><img src="icons/icon-192.png" alt=""></div>
      ${ob.editing ? '' : `<div class="ob-login"><div><b>¿Ya tienes cuenta?</b><span>Entra y recupera tus tareas y tu perfil sin responder nada.</span></div><button type="button" class="btn" id="ob-login">Iniciar sesión</button></div>`}
      <h2>${ob.editing ? 'Tu perfil' : 'Bienvenido a Deltask'}</h2>
      <p class="ob-sub">${ob.editing ? 'Ajusta la app a cómo trabajas.' : 'Organiza tus tareas, tu foco y tu salud en un solo lugar. Te haré unas preguntas rápidas para adaptarla a ti.'}</p>
      <label class="ob-label">¿Cómo te llamas?</label>
      <input id="ob-name" class="ob-input" placeholder="Tu nombre" maxlength="30" value="${esc(ob.name)}" autocomplete="given-name">
      ${ob.editing ? '' : `${OLD_HOME ? '' : '<button type="button" class="link-btn" id="ob-code" style="margin-top:14px;display:block">Tengo un código de traspaso</button>'}<button type="button" class="link-btn" id="ob-import" style="margin-top:10px;display:block">Importar un archivo de respaldo</button>`}`;
    if (step === 'occupation') body = `
      <h2>¿A qué te dedicas?</h2>
      <p class="ob-sub">Así te sugiero etiquetas para clasificar tus tareas.</p>
      <div class="ob-grid">${Object.entries(OCCUPATIONS).map(([k, o]) => `<button type="button" class="ob-opt ${ob.occupation === k ? 'on' : ''}" data-o="${k}"><span>${o.ic}</span>${o.label}</button>`).join('')}</div>`;
    if (step === 'tags') body = `
      <h2>Tus etiquetas</h2>
      <p class="ob-sub">Sirven para agrupar tareas y ver en el resumen cuánto tiempo le dedicas a cada área. Edítalas a tu gusto.</p>
      <div class="ob-tags">${ob.tags.map((t, i) => `<span class="ob-tag"><i style="background:${PROJECT_COLORS[i % PROJECT_COLORS.length]}"></i>${esc(t)}<button type="button" data-i="${i}" aria-label="Quitar">×</button></span>`).join('') || '<p class="ob-sub">Sin etiquetas. Puedes usar la app sin ellas.</p>'}</div>
      <div class="ob-add"><input id="ob-tag" class="ob-input" placeholder="Nueva etiqueta…" maxlength="24"><button type="button" id="ob-tag-add">+</button></div>`;
    if (step === 'schedule') body = `
      <h2>Tu horario de trabajo</h2>
      <p class="ob-sub">Lo uso para calcular a qué hora terminarías tus tareas y para registrar tus horas de jornada.</p>
      <label class="ob-label">Días de trabajo</label>
      <div class="ob-days">${DAY_LETTERS.map(([d, l]) => `<button type="button" class="ob-day ${ob.workDays.includes(d) ? 'on' : ''}" data-d="${d}">${l}</button>`).join('')}</div>
      <div class="ob-row"><label class="ob-label">Inicio<input type="time" id="ob-start" class="ob-input" value="${ob.workStart}"></label>
      <label class="ob-label">Término<input type="time" id="ob-end" class="ob-input" value="${ob.workEnd}"></label></div>`;
    if (step === 'goals') body = `
      <h2>Metas diarias</h2>
      <div class="ob-goal"><span>Vasos de agua</span><div class="stepper"><button type="button" data-s="water" data-v="-1">−</button><b>${ob.waterGoal}</b><button type="button" data-s="water" data-v="1">+</button></div></div>
      <div class="ob-goal"><span>Pomodoro</span><div class="ob-seg">${[[25, 5], [45, 10], [50, 10]].map(([f, b]) => `<button type="button" class="${ob.focusMin === f ? 'on' : ''}" data-f="${f}" data-b="${b}">${f}/${b}</button>`).join('')}</div></div>
      ${ob.editing ? '' : `<label class="ob-label" style="margin-top:18px">Hábitos para empezar <span class="muted">(opcional)</span></label>
      <div class="ob-habits">${SUGGESTED_HABITS.map((h, i) => `<button type="button" class="ob-habit ${ob.habits.has(i) ? 'on' : ''}" data-h="${i}"><span class="box">${ob.habits.has(i) ? '✓' : ''}</span>${h.name}</button>`).join('')}</div>`}`;
    if (step === 'done') body = `
      <div class="ob-big">✓</div>
      <h2>${ob.editing ? 'Cambios listos' : `¡Todo listo${ob.name ? ', ' + esc(ob.name) : ''}!`}</h2>
      <p class="ob-sub">${ob.tags.length} etiquetas · ${ob.workDays.length} días de trabajo, ${ob.workStart}–${ob.workEnd} · ${ob.waterGoal} vasos de agua.</p>
      ${ob.editing ? '' : '<p class="ob-sub small">Consejo: mantén presionada una tarea para cambiar su prioridad y deslízala a la izquierda para borrarla.</p>'}
      <p class="ob-sub small">Próximamente: crea tu cuenta y recibe un informe semanal en tu correo.</p>`;
    setTimeout(() => { const b = $('#ob-import'); if (b) b.onclick = () => $('#import').click(); }, 0);
    setTimeout(() => { const b = $('#ob-code'); if (b) b.onclick = openReceiveTransfer; }, 0);
    setTimeout(() => { const b = $('#ob-login'); if (b) b.onclick = () => authDialog('login'); }, 0);
    const last = ob.step === STEPS.length - 1;
    el.innerHTML = `
      <div class="ob-bars">${STEPS.map((_, i) => `<i class="${i <= ob.step ? 'on' : ''}"></i>`).join('')}</div>
      <div class="ob-top">${ob.step > 0 ? '<button type="button" class="ob-back" id="ob-back">‹ Atrás</button>' : '<span></span>'}<span></span>
        ${ob.editing && !last ? '<button type="button" class="ob-back" id="ob-close">Cerrar</button>' : '<span></span>'}</div>
      <div class="ob-body">${body}</div>
      <button type="button" class="btn ob-next" id="ob-next">${last ? (ob.editing ? 'Guardar' : 'Empezar') : step === 'welcome' && !ob.editing ? 'Comenzar' : 'Siguiente'}</button>`;
    // eventos
    const back = $('#ob-back', el); if (back) back.onclick = () => { readStep(); ob.step--; renderOnboarding(); };
    const cl = $('#ob-close', el); if (cl) cl.onclick = closeOnboarding;
    $('#ob-next', el).onclick = () => { if (!readStep(true)) return; if (last) finishOnboarding(); else { ob.step++; renderOnboarding(); } };
    $$('.ob-opt', el).forEach((b) => b.onclick = () => {
      const changed = ob.occupation !== b.dataset.o;
      ob.occupation = b.dataset.o;
      // al elegir ocupación por primera vez (o cambiarla sin etiquetas propias), sugerir etiquetas
      if (changed && (!ob.editing || !ob.tags.length)) {
        const used = state.projects.filter((p) => state.tasks.some((t) => t.project === p.id)).map((p) => p.name);
        ob.tags = [...new Set([...OCCUPATIONS[ob.occupation].tags, ...used])];
      }
      renderOnboarding();
    });
    $$('.ob-tag button', el).forEach((b) => b.onclick = () => { ob.tags.splice(Number(b.dataset.i), 1); renderOnboarding(); });
    const addTag = () => { const v = $('#ob-tag').value.trim(); if (v && !ob.tags.includes(v)) ob.tags.push(v); renderOnboarding(); setTimeout(() => $('#ob-tag') && $('#ob-tag').focus(), 0); };
    const ta = $('#ob-tag-add', el); if (ta) { ta.onclick = addTag; $('#ob-tag').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); addTag(); } }; }
    $$('.ob-day', el).forEach((b) => b.onclick = () => { readStep(); const d = Number(b.dataset.d); ob.workDays = ob.workDays.includes(d) ? ob.workDays.filter((x) => x !== d) : [...ob.workDays, d]; renderOnboarding(); });
    $$('[data-s=water]', el).forEach((b) => b.onclick = () => { ob.waterGoal = Math.min(20, Math.max(1, ob.waterGoal + Number(b.dataset.v))); renderOnboarding(); });
    $$('.ob-seg button', el).forEach((b) => b.onclick = () => { ob.focusMin = Number(b.dataset.f); ob.breakMin = Number(b.dataset.b); renderOnboarding(); });
    $$('.ob-habit', el).forEach((b) => b.onclick = () => { const i = Number(b.dataset.h); if (ob.habits.has(i)) ob.habits.delete(i); else ob.habits.add(i); renderOnboarding(); });
    const nameInput = $('#ob-name', el);
    if (nameInput) nameInput.onkeydown = (e) => { if (e.key === 'Enter') $('#ob-next', el).click(); };
  }
  // Lee los campos del paso actual; con validate=true avisa si falta algo
  function readStep(validate = false) {
    const step = STEPS[ob.step];
    if (step === 'welcome') ob.name = ($('#ob-name').value || '').trim();
    if (step === 'occupation' && validate && !ob.occupation) { toast('Elige una opción para continuar'); return false; }
    if (step === 'schedule') {
      const a = $('#ob-start').value, b = $('#ob-end').value;
      if (/^\d\d:\d\d$/.test(a)) ob.workStart = a;
      if (/^\d\d:\d\d$/.test(b)) ob.workEnd = b;
      if (validate && !ob.workDays.length) { toast('Elige al menos un día'); return false; }
    }
    return true;
  }
  function finishOnboarding() {
    // etiquetas: conservar las existentes por nombre (y sus tareas), crear las nuevas, quitar las eliminadas
    const kept = [];
    ob.tags.forEach((name, i) => {
      const prev = state.projects.find((p) => p.name.toLowerCase() === name.toLowerCase());
      kept.push(prev || { id: 'p-' + uid(), name, color: PROJECT_COLORS[i % PROJECT_COLORS.length] });
    });
    const keptIds = new Set(kept.map((p) => p.id));
    state.tasks.forEach((t) => { if (t.project && !keptIds.has(t.project)) t.project = null; });
    state.recurring.forEach((r) => { if (r.project && !keptIds.has(r.project)) r.project = null; });
    if (state.lastProject && !keptIds.has(state.lastProject)) state.lastProject = null;
    state.filter = 'all';
    state.projects = kept;
    state.profile = { name: ob.name, occupation: ob.occupation, onboarded: true };
    Object.assign(state.settings, { workStart: ob.workStart, workEnd: ob.workEnd, workDays: ob.workDays.sort(), waterGoal: ob.waterGoal, focusMin: ob.focusMin, breakMin: ob.breakMin });
    ob.habits.forEach((i) => { const h = SUGGESTED_HABITS[i]; if (!state.habits.some((x) => x.name === h.name)) state.habits.push({ id: uid(), name: h.name, group: h.group, done: {} }); });
    if (!timer().running) state.timer = null;
    save(); closeOnboarding(); renderAll(); renderMe();
    toast(ob.editing ? 'Perfil actualizado' : `¡Bienvenido${ob.name ? ', ' + ob.name : ''}! Agrega tu primera tarea`);
  }

  // =====================================================================
  // ---------- Goals: metas y desafíos, como un juego ----------
  // =====================================================================
  // Niveles con la secuencia del metamorfismo progrado: cada nivel, más presión y temperatura.
  const LEVELS = ['Arcilla', 'Lutita', 'Pizarra', 'Filita', 'Esquisto', 'Anfibolita', 'Gneis', 'Migmatita', 'Granulita'];
  const XP_PER_LEVEL = 150;
  const TITLE_SUG = ['Terminar el paper', 'Leer un libro', 'Correr 10 km', 'Ordenar la pieza', 'Aprender a cocinar 5 platos', 'Ahorrar para un viaje'];
  const PACT_SUG = {
    no: ['tomar Coca-Cola', 'ver series en la semana', 'usar redes sociales antes de las 12', 'comer dulces', 'pedir delivery'],
    si: ['levantarme a las 7', 'trabajar 30 minutos diarios en esto', 'caminar 20 minutos al día', 'acostarme antes de las 12'],
  };
  const DAY_OPTS = [7, 14, 21, 30, 60, 90];
  const daysBetween = (a, b) => Math.round((parseKey(b) - parseKey(a)) / 864e5);
  const addDaysKey = (k, n) => { const d = parseKey(k); d.setDate(d.getDate() + n); return dayKey(d); };
  const fmtDate = (k) => parseKey(k).toLocaleDateString('es-CL', { day: 'numeric', month: 'long' });

  function goalXp(g) {
    const steps = g.steps.filter((s) => s.done).length * 10;
    const pact = Object.values(g.checkins || {}).filter((v) => v === true).length * 5;
    const done = g.status === 'done' ? 50 + (g.doneOn && g.doneOn <= g.end ? 30 : 0) : 0;
    return steps + pact + done;
  }
  const totalXp = () => state.goals.reduce((s, g) => s + goalXp(g), 0);
  function levelInfo(xp) {
    const n = Math.min(LEVELS.length - 1, Math.floor(xp / XP_PER_LEVEL));
    const into = xp - n * XP_PER_LEVEL;
    return { n, name: LEVELS[n], next: LEVELS[n + 1] || null, into, need: XP_PER_LEVEL };
  }
  function pactStreak(g) {
    let s = 0, k = dayKey();
    if (g.checkins[k] === undefined) k = addDaysKey(k, -1); // hoy aún sin marcar no corta la racha
    while (g.checkins[k] === true) { s++; k = addDaysKey(k, -1); }
    return s;
  }
  const openGoalMenus = new Set();

  // ---------- Logros: se acumulan y se ven en tu perfil ----------
  function maxStreak(g) {
    const keys = Object.keys(g.checkins || {}).sort();
    let best = 0, cur = 0, prev = null;
    keys.forEach((k) => {
      if (g.checkins[k] === true) { cur = prev && addDaysKey(prev, 1) === k && cur ? cur + 1 : 1; best = Math.max(best, cur); }
      else cur = 0;
      prev = k;
    });
    return best;
  }
  const ACHIEVEMENTS = [
    { id: 'paso', name: 'Primer paso', desc: 'Completa un paso de una meta.', test: (G) => G.some((g) => g.steps.some((s) => s.done)) },
    { id: 'palabra', name: 'Palabra cumplida', desc: 'Cumple tu pacto un día.', test: (G) => G.some((g) => Object.values(g.checkins || {}).some((v) => v === true)) },
    { id: 'semana', name: 'Una semana firme', desc: 'Cumple tu pacto 7 días seguidos.', test: (G) => G.some((g) => maxStreak(g) >= 7) },
    { id: 'piedra', name: 'Constancia de piedra', desc: 'Cumple tu pacto 21 días seguidos.', test: (G) => G.some((g) => maxStreak(g) >= 21) },
    { id: 'meta1', name: 'Primera cumbre', desc: 'Logra tu primera meta.', test: (G) => G.some((g) => g.status === 'done') },
    { id: 'tiempo', name: 'Justo a tiempo', desc: 'Logra una meta dentro del plazo.', test: (G) => G.some((g) => g.status === 'done' && g.doneOn <= g.end) },
    { id: 'impecable', name: 'Impecable', desc: 'Logra una meta sin fallar el pacto (al menos 3 días registrados).', test: (G) => G.some((g) => { const v = Object.values(g.checkins || {}); return g.status === 'done' && v.length >= 3 && v.every((x) => x === true); }) },
    { id: 'fondista', name: 'Fondista', desc: 'Logra una meta de 30 días o más.', test: (G) => G.some((g) => g.status === 'done' && daysBetween(g.start, g.end) + 1 >= 30) },
    { id: 'cinco', name: 'Cordillera', desc: 'Logra 5 metas.', test: (G) => G.filter((g) => g.status === 'done').length >= 5 },
    { id: 'esquisto', name: 'Grado esquisto', desc: 'Llega al nivel Esquisto.', test: () => levelInfo(totalXp()).n >= 4 },
    { id: 'gneis', name: 'Grado gneis', desc: 'Llega al nivel Gneis.', test: () => levelInfo(totalXp()).n >= 6 },
    { id: 'granulita', name: 'Grado granulita', desc: 'Llega al nivel más alto.', test: () => levelInfo(totalXp()).n >= 8 },
  ];
  // revisa logros nuevos; los ya ganados no se pierden aunque borres una meta
  function checkAchievements() {
    state.achievements ||= {};
    const fresh = ACHIEVEMENTS.filter((a) => !state.achievements[a.id] && a.test(state.goals));
    fresh.forEach((a) => { state.achievements[a.id] = dayKey(); });
    if (fresh.length) { save(); setTimeout(() => toast(`¡Nuevo logro: ${fresh.map((a) => a.name).join(', ')}!`), 2400); }
    return fresh;
  }
  function openProfile() {
    const xp = totalXp(), L = levelInfo(xp), got = state.achievements || {};
    const done = state.goals.filter((g) => g.status === 'done').length;
    const best = Math.max(0, ...state.goals.map(maxStreak));
    const n = ACHIEVEMENTS.filter((a) => got[a.id]).length;
    $('#pf-body').innerHTML = `<div class="pf-head"><div class="pf-av">${esc((state.profile.name || '?').charAt(0).toUpperCase())}</div><div><h2>${esc(state.profile.name || 'Tu perfil')}</h2><span class="small muted">Nivel ${L.n + 1} · ${L.name} · ${xp} puntos</span></div></div>
      <div class="pf-stats"><div><b>${done}</b><span>metas logradas</span></div><div><b>${best}</b><span>mejor racha de pacto</span></div><div><b>${n}/${ACHIEVEMENTS.length}</b><span>logros</span></div></div>
      <h3 class="pf-sec">Logros</h3>
      <div class="ach-grid">${ACHIEVEMENTS.map((a) => `<div class="ach ${got[a.id] ? 'on' : ''}"><span class="ach-ic" aria-hidden="true">${got[a.id] ? '◆' : '◇'}</span><b>${esc(a.name)}</b><span>${got[a.id] ? `Ganado el ${fmtDate(got[a.id])}` : esc(a.desc)}</span></div>`).join('')}</div>
      <h3 class="pf-sec">Escala de niveles</h3>
      <ol class="lv-scale">${LEVELS.map((name, i) => `<li class="${i < L.n ? 'past' : i === L.n ? 'now' : ''}"><span>${name}</span><small>${i * XP_PER_LEVEL} pts</small></li>`).join('')}</ol>
      <p class="small muted" style="margin:14px 0 0">Más adelante podrás guardar tu perfil en una cuenta y compartir tus logros.</p>`;
    $('#profile-sheet').showModal();
  }
  document.addEventListener('click', (e) => { if (e.target.closest('[data-act="profile"]')) openProfile(); });

  // ---------- pantalla ----------
  function renderGoals() {
    if (!$('#tab-goals')) return;
    checkAchievements();
    const xp = totalXp(), L = levelInfo(xp);
    const done = state.goals.filter((g) => g.status === 'done');
    const best = Math.max(0, ...state.goals.filter((g) => g.status === 'active').map(pactStreak));
    renderMilestones();
    $('#level-card').innerHTML = `<div class="lv-top"><div><span class="small muted">Nivel ${L.n + 1} ${ib('nivel')}</span><h2>${L.name}</h2></div><div class="lv-xp"><b>${xp}</b><span class="small muted">puntos</span></div></div>
      <div class="lv-bar"><i style="width:${L.next ? L.into / L.need * 100 : 100}%"></i></div>
      <p class="small muted" style="margin:8px 0 0">${L.next ? `Te faltan ${L.need - L.into} puntos para subir a ${L.next}.` : 'Llegaste a granulita, el grado más alto. Ya fundiste la corteza inferior.'}</p>
      <div class="lv-stats"><span><b>${done.length}</b> ${done.length === 1 ? 'meta lograda' : 'metas logradas'}</span><span><b>${best}</b> ${best === 1 ? 'día' : 'días'} de pacto seguidos</span></div>
      <button class="btn ghost lv-profile" data-act="profile">Mi perfil y logros · ${ACHIEVEMENTS.filter((a) => (state.achievements || {})[a.id]).length}/${ACHIEVEMENTS.length}</button>`;
    const active = state.goals.filter((g) => g.status === 'active').sort((a, b) => a.end.localeCompare(b.end));
    $('#goals-active').innerHTML = active.length ? active.map(goalCard).join('') : `<div class="card goal-empty"><h3>Ponte un desafío</h3><p class="small muted">Elige una meta, un plazo y, si te atreves, un pacto: algo que harás o dejarás de hacer hasta lograrla. Cada paso suma puntos.</p></div>`;
    const finished = state.goals.filter((g) => g.status !== 'active').sort((a, b) => (b.doneOn || b.end).localeCompare(a.doneOn || a.end));
    $('#goals-done').innerHTML = finished.length ? `<div class="sec-title">Historial</div><div class="card goal-hist">${finished.map((g) => {
      const kept = Object.values(g.checkins || {}), pct = kept.length ? Math.round(kept.filter(Boolean).length / kept.length * 100) : null;
      const label = g.status === 'done' ? (g.doneOn <= g.end ? 'Lograda a tiempo' : `Lograda con ${daysBetween(g.end, g.doneOn)} días extra`) : 'Cerrada sin lograr';
      return `<div class="gh-row ${g.status}"><span class="gh-ic">${g.status === 'done' ? '★' : '·'}</span><div><b>${esc(g.title)}</b><span class="small muted">${label}${pct != null ? ` · pacto cumplido ${pct} %` : ''} · ${goalXp(g)} puntos</span></div></div>`;
    }).join('')}</div>` : '';
  }
  function goalCard(g) {
    const today = dayKey();
    const total = daysBetween(g.start, g.end) + 1, dayN = Math.min(total, daysBetween(g.start, today) + 1), left = daysBetween(today, g.end);
    const expired = left < 0;
    const stepsDone = g.steps.filter((s) => s.done).length;
    const prog = g.steps.length ? stepsDone / g.steps.length : Math.min(1, dayN / total);
    const ck = g.checkins[today];
    const streak = pactStreak(g);
    return `<div class="card goal ${expired ? 'expired' : ''}" data-goal="${g.id}">
      <div class="goal-head">
        <div class="goal-ring" style="--p:${prog}"><span>${Math.round(prog * 100)}%</span></div>
        <div class="goal-t"><h3>${esc(g.title)}</h3>
          <span class="small muted">${expired ? `Se acabó el plazo el ${fmtDate(g.end)}` : `Día ${dayN} de ${total} · ${left === 0 ? 'último día' : `quedan ${left} ${left === 1 ? 'día' : 'días'}`}`}</span></div>
        <button class="ghost-ic goal-menu" data-act="menu" aria-label="Opciones">⋯</button>
      </div>
      ${g.pact && g.pact.text ? `<div class="pact ${ck === true ? 'kept' : ck === false ? 'broken' : ''}">
        <div><span class="small muted">Tu pacto</span><b>${g.pact.type === 'no' ? 'No ' : ''}${esc(g.pact.text)}</b>${streak ? `<span class="small muted">${streak} ${streak === 1 ? 'día' : 'días'} seguidos</span>` : ''}</div>
        ${expired ? '' : ck === undefined ? `<div class="pact-q"><span class="small">¿Lo cumpliste hoy?</span><button class="btn small-btn" data-act="pact-yes">Sí</button><button class="btn ghost small-btn" data-act="pact-no">No</button></div>` : `<button class="pact-undo small" data-act="pact-undo">${ck ? 'Cumplido hoy ✓' : 'Hoy no se pudo'} · cambiar</button>`}
      </div>` : ''}
      ${g.steps.length ? `<ul class="goal-steps">${g.steps.map((s) => `<li class="${s.done ? 'done' : ''}"><button class="gs-check" data-act="step" data-s="${s.id}" aria-label="${s.done ? 'Marcar pendiente' : 'Marcar hecho'}">${s.done ? '✓' : ''}</button><span>${esc(s.title)}</span>${!s.done ? (s.taskId && state.tasks.some((t) => t.id === s.taskId && t.date === today) ? '<span class="small muted gs-today">en hoy</span>' : `<button class="gs-today-btn" data-act="today" data-s="${s.id}">Hacer hoy</button>`) : ''}</li>`).join('')}</ul>` : ''}
      ${g.reward ? `<p class="small muted goal-reward">Tu premio: ${esc(g.reward)}</p>` : ''}
      ${openGoalMenus.has(g.id) ? `<div class="goal-more"><button class="btn ghost" data-act="edit">Editar</button><button class="btn ghost" data-act="close">Cerrar sin lograr</button><button class="btn ghost danger-txt" data-act="delete">Borrar</button></div>` : ''}
      <div class="goal-actions">
        ${expired ? `<button class="btn ghost" data-act="extend">Darme 7 días más</button><button class="btn ghost" data-act="close">Cerrar meta</button>` : ''}
        <button class="btn" data-act="win">¡Lo logré!</button>
      </div>
    </div>`;
  }

  // ---------- acciones en las tarjetas ----------
  $('#goals-active').addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const g = state.goals.find((x) => x.id === b.closest('[data-goal]').dataset.goal); if (!g) return;
    const act = b.dataset.act, today = dayKey(), snap = snapshot();
    if (act === 'pact-yes') { g.checkins[today] = true; save(); renderGoals(); toast(`+5 puntos. ¡Pacto cumplido, vas ${pactStreak(g)} ${pactStreak(g) === 1 ? 'día' : 'días'}!`, snap); }
    else if (act === 'pact-no') { g.checkins[today] = false; save(); renderGoals(); toast('Mañana es otro día. La racha vuelve a empezar.', snap); }
    else if (act === 'pact-undo') { delete g.checkins[today]; save(); renderGoals(); }
    else if (act === 'step') {
      const s = g.steps.find((x) => x.id === b.dataset.s); s.done = !s.done; s.doneOn = s.done ? today : null;
      const t = s.taskId && state.tasks.find((x) => x.id === s.taskId);
      if (t && t.done !== s.done) { t.done = s.done; t.doneOn = s.doneOn; }
      save(); renderGoals(); renderTasks();
      if (s.done) toast(g.steps.every((x) => x.done) ? '¡Todos los pasos listos! Toca "¡Lo logré!" para cerrarla' : `+10 puntos. ${praise()}`, snap);
    }
    else if (act === 'today') {
      const s = g.steps.find((x) => x.id === b.dataset.s);
      const t = { id: uid(), title: s.title, date: today, est: 30, done: false, doneOn: null, order: Math.max(0, ...state.tasks.filter((x) => x.date === today).map((x) => x.order || 0)) + 1, subs: [], focusMin: 0, project: null, recurId: null, goalRef: { g: g.id, s: s.id } };
      state.tasks.push(t); s.taskId = t.id;
      save(); renderGoals(); renderTasks(); renderCal();
      toast(`"${s.title}" quedó en tus tareas de hoy`, snap);
    }
    else if (act === 'win') winGoal(g, snap);
    else if (act === 'extend') { g.end = addDaysKey(today, 7); g.extended = (g.extended || 0) + 1; save(); renderGoals(); toast('Tienes 7 días más. ¡A darlo todo!', snap); }
    else if (act === 'close') { g.status = 'closed'; g.doneOn = today; save(); renderGoals(); toast('Meta cerrada. Lo que avanzaste igual suma.', snap); }
    else if (act === 'menu') { if (openGoalMenus.has(g.id)) openGoalMenus.delete(g.id); else openGoalMenus.add(g.id); renderGoals(); }
    else if (act === 'edit') { openGoalMenus.delete(g.id); openGoalWizard(g); }
    else if (act === 'delete') { openGoalMenus.delete(g.id); state.goals = state.goals.filter((x) => x !== g); save(); renderGoals(); toast('Meta borrada', snap); }
  });
  function winGoal(g, snap) {
    const before = levelInfo(totalXp());
    g.status = 'done'; g.doneOn = dayKey();
    g.steps.forEach((s) => { if (!s.done) { s.done = true; s.doneOn = g.doneOn; } });
    save();
    const fresh = checkAchievements();
    renderGoals();
    const after = levelInfo(totalXp());
    $('#gp-title').textContent = '¡Meta lograda!';
    $('#gp-text').textContent = `${g.title}${g.reward ? `. Ahora sí: ${g.reward}.` : '.'}`;
    $('#gp-xp').textContent = `${goalXp(g)} puntos con esta meta${after.n > before.n ? ` · ¡Subiste a ${after.name}!` : ''}${fresh.length ? ` · Nuevo logro: ${fresh.map((a) => a.name).join(', ')}` : ''}`;
    $('#goal-party').hidden = false;
    $('#gp-ok').focus();
    void snap;
  }
  $('#gp-ok').addEventListener('click', () => { $('#goal-party').hidden = true; });

  // completar la tarea en Tasks también completa el paso de la meta
  function syncGoalStep(t) {
    if (!t.goalRef) return;
    const g = state.goals.find((x) => x.id === t.goalRef.g); if (!g) return;
    const s = g.steps.find((x) => x.id === t.goalRef.s); if (!s) return;
    s.done = t.done; s.doneOn = t.done ? dayKey() : null;
  }

  // ---------- asistente de nueva meta ----------
  let gw = null;
  function openGoalWizard(edit) {
    gw = edit
      ? { step: 0, edit, title: edit.title, days: daysBetween(edit.start, edit.end) + 1, steps: edit.steps.map((s) => ({ ...s })), pactType: (edit.pact && edit.pact.type) || 'no', pact: (edit.pact && edit.pact.text) || '', reward: edit.reward || '' }
      : { step: 0, edit: null, title: '', days: 30, steps: [], pactType: 'no', pact: '', reward: '' };
    $('#gw-title').value = gw.title; $('#gw-pact').value = gw.pact; $('#gw-reward').value = gw.reward; $('#gw-days-n').value = '';
    renderGw();
    $('#goal-wiz').showModal();
    setTimeout(() => $('#gw-title').focus(), 60);
  }
  function renderGw() {
    $$('.gw-step').forEach((el) => el.classList.toggle('on', +el.dataset.s === gw.step));
    $('#gw-dots').innerHTML = [0, 1, 2, 3, 4].map((i) => `<i class="${i <= gw.step ? 'on' : ''}"></i>`).join('');
    $('#gw-back').style.visibility = gw.step ? 'visible' : 'hidden';
    $('#gw-next').textContent = gw.step === 4 ? (gw.edit ? 'Guardar' : '¡Acepto el desafío!') : (gw.step >= 2 && gw.step <= 4 ? 'Siguiente' : 'Siguiente');
    $('#gw-title-sug').innerHTML = TITLE_SUG.map((t) => `<button type="button" data-v="${esc(t)}">${esc(t)}</button>`).join('');
    $('#gw-days').innerHTML = DAY_OPTS.map((d) => `<button type="button" data-d="${d}" class="${d === gw.days ? 'on' : ''}">${d} días</button>`).join('');
    const start = gw.edit ? gw.edit.start : dayKey();
    $('#gw-end').textContent = `Termina el ${fmtDate(addDaysKey(start, gw.days - 1))}.`;
    $('#gw-steps').innerHTML = gw.steps.map((s, i) => `<div class="gw-step-row"><span>${i + 1}.</span><span>${esc(s.title)}</span><button type="button" data-rm="${i}" aria-label="Quitar">×</button></div>`).join('');
    $$('#gw-pact-type button').forEach((b) => b.classList.toggle('on', b.dataset.t === gw.pactType));
    $('#gw-pact').placeholder = gw.pactType === 'no' ? 'Ej. tomar Coca-Cola' : 'Ej. levantarme a las 7';
    $('#gw-pact-sug').innerHTML = PACT_SUG[gw.pactType].map((t) => `<button type="button" data-v="${esc(t)}">${esc(t)}</button>`).join('');
    if (gw.step === 4) {
      const p = $('#gw-pact').value.trim();
      $('#gw-summary').innerHTML = `<b>${esc($('#gw-title').value.trim())}</b><span>En ${gw.days} días${gw.steps.length ? `, en ${gw.steps.length} pasos` : ''}.</span>${p ? `<span>Pacto: ${gw.pactType === 'no' ? 'no ' : ''}${esc(p)}.</span>` : ''}`;
    }
  }
  $('#goal-new').addEventListener('click', () => openGoalWizard(null));
  $('#gw-title-sug').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) { $('#gw-title').value = b.dataset.v; } });
  $('#gw-days').addEventListener('click', (e) => { const b = e.target.closest('[data-d]'); if (b) { gw.days = +b.dataset.d; $('#gw-days-n').value = ''; renderGw(); } });
  $('#gw-days-n').addEventListener('input', (e) => { const n = Math.max(1, Math.min(365, +e.target.value || 0)); if (n) { gw.days = n; renderGw(); } });
  function addGwStep() { const v = $('#gw-step-new').value.trim(); if (!v) return; gw.steps.push({ id: uid(), title: v, done: false, doneOn: null }); $('#gw-step-new').value = ''; renderGw(); $('#gw-step-new').focus(); }
  $('#gw-step-add').addEventListener('click', addGwStep);
  $('#gw-step-new').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addGwStep(); } });
  $('#gw-steps').addEventListener('click', (e) => { const b = e.target.closest('[data-rm]'); if (b) { gw.steps.splice(+b.dataset.rm, 1); renderGw(); } });
  $('#gw-pact-type').addEventListener('click', (e) => { const b = e.target.closest('[data-t]'); if (b) { gw.pactType = b.dataset.t; renderGw(); } });
  $('#gw-pact-sug').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) $('#gw-pact').value = b.dataset.v; });
  $('#goal-wiz').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id !== 'gw-step-new' && e.target.tagName === 'INPUT') { e.preventDefault(); $('#gw-next').click(); } });
  $('#gw-back').addEventListener('click', () => { if (gw.step > 0) { gw.step--; renderGw(); } });
  $('#gw-next').addEventListener('click', () => {
    if (gw.step === 0 && !$('#gw-title').value.trim()) { $('#gw-title').focus(); return; }
    if (gw.step < 4) { gw.step++; renderGw(); return; }
    const snap = snapshot();
    const pact = $('#gw-pact').value.trim();
    const data = { title: $('#gw-title').value.trim(), steps: gw.steps, pact: pact ? { type: gw.pactType, text: gw.pactType === 'no' ? pact.replace(/^no\s+/i, '') : pact } : null, reward: $('#gw-reward').value.trim() };
    if (gw.edit) {
      Object.assign(gw.edit, data, { end: addDaysKey(gw.edit.start, gw.days - 1) });
    } else {
      state.goals.push({ id: uid(), ...data, start: dayKey(), end: addDaysKey(dayKey(), gw.days - 1), checkins: {}, status: 'active', created: Date.now() });
    }
    save(); $('#goal-wiz').close(); showTab('goals'); renderGoals();
    toast(gw.edit ? 'Meta actualizada' : `¡Desafío aceptado! Tienes ${gw.days} días.`, snap);
  });


  // =====================================================================
  // ---------- Cuenta (la misma de Phinance y Sigma Fit) ----------
  // =====================================================================
  const CFG = window.DELTA_CONFIG || {};
  let api = null, user = null, vault = null, needsUnlock = false, syncing = false, syncTimer = null, pendingTip = '';
  function errText(e) {
    const m = String((e && e.message) || e || '');
    if (/Invalid login credentials/i.test(m)) return 'Correo o contraseña incorrectos';
    if (/already registered/i.test(m)) return 'Ese correo ya tiene cuenta: inicia sesión';
    if (/Password should be at least/i.test(m)) return 'La contraseña debe tener al menos 6 caracteres';
    if (/Email not confirmed/i.test(m)) return 'Confirma tu correo (revisa tu bandeja y spam) y vuelve a intentar';
    if (/valid email|invalid email/i.test(m)) return 'Revisa el correo, parece que no es válido';
    if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return 'Sin conexión; inténtalo de nuevo';
    return m || 'Algo salió mal';
  }
  function makeApi() {
    if (!(CFG.supabaseUrl && CFG.supabaseKey && window.supabase)) return null;
    const c = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseKey, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'delta-finance-auth' } });
    const chk = ({ data, error }) => { if (error) throw new Error(errText(error)); return data; };
    const toUser = (u) => u && { id: u.id, email: u.email, name: (u.user_metadata && u.user_metadata.name) || '' };
    return {
      async session() { const { data } = await c.auth.getSession(); return toUser(data.session && data.session.user); },
      async signUp(email, password, name) { const d = chk(await c.auth.signUp({ email, password, options: { data: { name }, emailRedirectTo: 'https://matinavea-lab.github.io/confirmado/' } })); return { user: d.session ? toUser(d.user) : null, needsConfirm: !d.session }; },
      async signIn(email, password) { return toUser(chk(await c.auth.signInWithPassword({ email, password })).user); },
      async signOut() { await c.auth.signOut(); },
      async resetPassword(email) { chk(await c.auth.resetPasswordForEmail(email, { redirectTo: 'https://matinavea-lab.github.io/delta-finance/' })); },
      async transferPut(id, body) { chk(await c.rpc('sigma_transfer_put', { tid: id, tbody: body })); },
      async transferGet(id) { return chk(await c.rpc('sigma_transfer_get', { tid: id })); },
      async getBackup() { return chk(await c.from('app_backups').select('data').eq('app', 'phi-tasks').maybeSingle()); },
      async putBackup(data) { chk(await c.from('app_backups').upsert({ user_id: user.id, app: 'phi-tasks', data, updated_at: new Date().toISOString() })); },
      async getOther() { const a = await c.from('app_backups').select('data').eq('app', 'sigma-fit').maybeSingle(); if (a.data) return a.data; const b = await c.from('backups').select('data').maybeSingle(); return b.data; },
      async savePush(sub) { chk(await c.from('push_subscriptions').upsert({ user_id: user.id, app: 'phi', ...sub }, { onConflict: 'endpoint' })); },
      async deletePush(endpoint) { await c.from('push_subscriptions').delete().eq('endpoint', endpoint); },
      async clearScheduled() { await c.from('scheduled_pushes').delete().eq('user_id', user.id).eq('app', 'phi').eq('tag', 'pomodoro'); },
      client: c,
      async schedule(row) { chk(await c.from('scheduled_pushes').insert({ user_id: user.id, app: 'phi', ...row })); },
    };
  }
  // cifrado: misma llave que Phinance y Sigma Fit
  const b64 = (buf) => { const a = new Uint8Array(buf); let x = ''; for (let i = 0; i < a.length; i += 0x8000) x += String.fromCharCode.apply(null, a.subarray(i, i + 0x8000)); return btoa(x); };
  const unb64 = (x) => Uint8Array.from(atob(x), (ch) => ch.charCodeAt(0));
  const vaultKey = () => `delta-finance-v1-llave-${user.id}`;
  async function kekFrom(password, salt) { const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']); return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 310000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); }
  async function loadVault() { let raw = null; try { raw = localStorage.getItem(vaultKey()); } catch (e) {} if (!raw) return null; const v = JSON.parse(raw); v.dek = await crypto.subtle.importKey('raw', unb64(v.dekRaw), 'AES-GCM', false, ['encrypt', 'decrypt']); return v; }
  async function storeVault(v) { localStorage.setItem(vaultKey(), JSON.stringify({ dekRaw: v.dekRaw, wrapped: v.wrapped, wiv: v.wiv, salt: v.salt })); vault = await loadVault(); needsUnlock = false; }
  async function unwrapFrom(password, d) { let raw; try { raw = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(d.wiv) }, await kekFrom(password, unb64(d.salt)), unb64(d.wrapped)); } catch (e) { throw new Error('Esa contraseña no abre tu respaldo'); } await storeVault({ dekRaw: b64(raw), wrapped: d.wrapped, wiv: d.wiv, salt: d.salt }); }
  async function unlockVault(password) {
    vault = await loadVault(); if (vault) return;
    const mine = await api.getBackup().catch(() => null);
    if (mine && mine.data && mine.data.enc) return unwrapFrom(password, mine.data);
    const other = await api.getOther().catch(() => null);
    if (other && other.enc) return unwrapFrom(password, other);
    const salt = crypto.getRandomValues(new Uint8Array(16)), wiv = crypto.getRandomValues(new Uint8Array(12)), raw = crypto.getRandomValues(new Uint8Array(32));
    const wrapped = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: wiv }, await kekFrom(password, salt), raw);
    await storeVault({ dekRaw: b64(raw), wrapped: b64(wrapped), wiv: b64(wiv), salt: b64(salt) });
  }
  async function seal(obj) { const iv = crypto.getRandomValues(new Uint8Array(12)); const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, vault.dek, new TextEncoder().encode(JSON.stringify(obj))); return { enc: 1, v: 1, salt: vault.salt, wiv: vault.wiv, wrapped: vault.wrapped, iv: b64(iv), ct: b64(ct) }; }
  async function unseal(d) { if (!d || !d.enc) return d; const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(d.iv) }, vault.dek, unb64(d.ct)); return JSON.parse(new TextDecoder().decode(pt)); }
  // sincronización: gana la versión editada más recientemente (el temporizador en curso queda en este teléfono)
  onSaved = () => { if (user && api) { clearTimeout(syncTimer); syncTimer = setTimeout(() => syncNow(), 2500); } };
  async function syncNow(loud) {
    if (!api || !user) return;
    if (syncing) { clearTimeout(syncTimer); syncTimer = setTimeout(() => syncNow(), 1500); return; }
    syncing = true;
    try {
      if (!vault) vault = await loadVault();
      if (!vault) { needsUnlock = true; return; }
      state.meta = state.meta || {};
      if (state.meta.owner && state.meta.owner !== user.id) { try { localStorage.setItem(`${KEY}-otra-cuenta-${Date.now()}`, JSON.stringify(state)); } catch (e) {} }
      const remote = await api.getBackup();
      if (remote && remote.data) {
        let data;
        try { data = await unseal(remote.data); } catch (e) { try { localStorage.removeItem(vaultKey()); } catch (er) {} vault = null; needsUnlock = true; return; }
        const rU = (data.meta && data.meta.updatedAt) || 0;
        if (!state.meta.lastSync || state.meta.owner !== user.id || rU > (state.meta.updatedAt || 0)) {
          const keepTimer = state.timer, keepTask = state.focusTask;
          state = migrate(Object.assign(defaults(), data));
          state.timer = keepTimer; state.focusTask = keepTask;
          renderAll();
        }
      }
      state.meta = { ...(state.meta || {}), owner: user.id, lastSync: Date.now() };
      save({ silent: true });
      const { timer: _t, ...rest } = state;
      await api.putBackup(await seal(rest));
    } catch (e) { if (loud) toast(errText(e)); }
    finally { syncing = false; }
  }
  // avisos push (pantalla bloqueada)
  const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const pushOn = () => !!(user && localStorage.getItem('phi-push') === user.id && 'Notification' in window && Notification.permission === 'granted');
  const urlB64 = (b) => { const pd = '='.repeat((4 - (b.length % 4)) % 4); const r = atob((b + pd).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(r, (ch) => ch.charCodeAt(0)); };
  async function enablePush(quiet) {
    if (!api || !user || !CFG.vapidPublicKey || !pushSupported()) { if (!quiet) toast('En iPhone, agrega Deltask a tu pantalla de inicio para recibir avisos'); return false; }
    if (Notification.permission !== 'granted') { if (quiet) return false; if ((await Notification.requestPermission()) !== 'granted') return false; }
    try {
      const reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64(CFG.vapidPublicKey) });
      const j = sub.toJSON(); await api.savePush({ endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth });
      localStorage.setItem('phi-push', user.id); return true;
    } catch (e) { if (!quiet) toast('No se pudieron activar los avisos'); return false; }
  }
  async function disablePush() { try { const reg = await navigator.serviceWorker.ready; const sub = await reg.pushManager.getSubscription(); if (sub) { await api.deletePush(sub.endpoint); await sub.unsubscribe(); } } catch (e) {} localStorage.removeItem('phi-push'); }
  // el servidor envía el aviso a la hora exacta aunque el teléfono esté bloqueado
  async function schedulePomodoroPush() {
    if (!api || !user || !pushOn()) return;
    try {
      await api.clearScheduled();
      const t = timer();
      if (t.running && t.endsAt > Date.now() + 5000) {
        const focus = t.mode === 'focus';
        pendingTip = BREAK_TIPS[Math.floor(Math.random() * BREAK_TIPS.length)];
        await api.schedule({ send_at: new Date(t.endsAt).toISOString(), title: focus ? '¡Pomodoro completo!' : 'Volvamos al foco', body: focus ? `Pomodoro completo. ${pendingTip}` : 'Descanso terminado. ¡A seguir con foco! 🎯', tag: 'pomodoro' });
      }
    } catch (e) {}
  }
  // formulario de cuenta
  function authDialog(mode = 'signup') {
    let d = $('#auth-dlg');
    if (!d) { d = document.createElement('dialog'); d.id = 'auth-dlg'; document.body.appendChild(d); }
    d.innerHTML = `<form class="settings" id="au-form"><h2>${mode === 'signup' ? 'Crear cuenta' : 'Iniciar sesión'}</h2>
      <p class="small muted">Es la misma cuenta de Phinance y Sigma Fit.</p>
      <div class="ob-seg" id="au-mode" style="margin:10px 0"><button type="button" data-m="signup" class="${mode === 'signup' ? 'on' : ''}">Crear cuenta</button><button type="button" data-m="login" class="${mode === 'login' ? 'on' : ''}">Ya tengo cuenta</button></div>
      ${mode === 'signup' ? `<label>Tu nombre <input id="au-name" value="${esc(state.profile.name || '')}" autocomplete="given-name"></label>` : ''}
      <label>Correo <input id="au-email" type="email" autocomplete="email"></label>
      <label>Contraseña <span class="pw-wrap"><input id="au-pass" type="password" autocomplete="${mode === 'signup' ? 'new-password' : 'current-password'}"><button type="button" class="pw-eye" id="au-eye" aria-label="Mostrar contraseña">👁</button></span></label>
      ${mode === 'signup' ? '<label class="au-check"><input type="checkbox" id="au-age"> Tengo 14 años o más</label>' : ''}
      <p class="small" id="au-msg" style="color:var(--danger,#E7A49C);min-height:18px"></p>
      <div class="row-end"><button type="button" class="btn ghost" id="au-cancel">Cancelar</button><button class="btn" id="au-go">${mode === 'signup' ? 'Crear cuenta' : 'Entrar'}</button></div>
      ${mode === 'login' ? '<button type="button" class="link-btn" id="au-forgot">Olvidé mi contraseña</button>' : ''}</form>`;
    if (!d.open) d.showModal();
    $('#au-mode', d).addEventListener('click', (e) => { const x = e.target.closest('[data-m]'); if (x) authDialog(x.dataset.m); });
    $('#au-eye', d).addEventListener('click', () => { const i = $('#au-pass', d); i.type = i.type === 'password' ? 'text' : 'password'; });
    $('#au-cancel', d).addEventListener('click', () => d.close());
    const fg = $('#au-forgot', d); if (fg) fg.addEventListener('click', async () => { const em = $('#au-email', d).value.trim(), m = $('#au-msg', d); if (!em) { m.textContent = 'Escribe tu correo arriba'; return; } try { await api.resetPassword(em); m.textContent = 'Te enviamos un correo para crear una contraseña nueva.'; } catch (err) { m.textContent = errText(err); } });
    $('#au-form', d).addEventListener('submit', async (e) => {
      e.preventDefault();
      const m = $('#au-msg', d), em = $('#au-email', d).value.trim(), pw = $('#au-pass', d).value;
      if (!em || !pw) { m.textContent = 'Escribe tu correo y contraseña'; return; }
      $('#au-go', d).disabled = true;
      try {
        if (mode === 'signup') {
          const nm = $('#au-name', d).value.trim();
          if (!nm) { m.textContent = 'Escribe tu nombre'; return; }
          if (!$('#au-age', d).checked) { m.textContent = 'Confirma la casilla para continuar'; return; }
          const r = await api.signUp(em, pw, nm);
          if (r.needsConfirm) { m.textContent = `Te enviamos un correo a ${em} para confirmar tu cuenta. Confírmalo y vuelve aquí a "Ya tengo cuenta".`; return; }
          await afterLogin(r.user, pw);
        } else await afterLogin(await api.signIn(em, pw), pw);
        d.close();
      } catch (err) { m.textContent = errText(err); }
      finally { const g = $('#au-go', d); if (g) g.disabled = false; }
    });
  }
  async function afterLogin(u, pw) {
    user = u;
    if (Collab) Collab.onLogin();
    try { await unlockVault(pw); } catch (err) { toast(errText(err)); needsUnlock = true; }
    await syncNow(true);
    renderAccount();
    if ($('#onboard').classList.contains('on') && !(ob && ob.editing)) {
      if (state.profile.onboarded) { closeOnboarding(); renderAll(); toast(`Hola de nuevo${state.profile.name ? ', ' + state.profile.name : ''}: tus tareas están aquí`); return; }
      // cuenta sin respaldo de Deltask: seguir con la bienvenida, con el nombre ya puesto
      if (!ob.name && u && u.name) { ob.name = u.name; renderOnboarding(); }
      toast('Sesión iniciada. Termina de configurar Deltask');
      return;
    }
    toast('Sesión iniciada: tus tareas quedan respaldadas');
  }
  function renderAccount() {
    try { renderMe(); } catch (e) {}
    const box = $('#account-box'); if (!box) return;
    if (!api) { box.innerHTML = ''; return; }
    if (!user) {
      box.innerHTML = `<p class="small muted">Respalda tus tareas cifradas, úsalas en otro teléfono y recibe el aviso del pomodoro con el teléfono bloqueado. Es la misma cuenta de Phinance y Sigma Fit.</p>
        <div class="row-center"><button type="button" class="btn" id="ac-signup">Crear cuenta</button><button type="button" class="btn ghost" id="ac-login">Iniciar sesión</button></div><hr>`;
      $('#ac-signup', box).addEventListener('click', () => authDialog('signup'));
      $('#ac-login', box).addEventListener('click', () => authDialog('login'));
      return;
    }
    box.innerHTML = `<p class="small muted">${esc(user.email)} · ${needsUnlock ? 'confirma tu contraseña para respaldar' : `respaldo cifrado ${state.meta && state.meta.lastSync ? 'al día' : 'pendiente'}`}</p>
      ${needsUnlock ? '<label>Contraseña <input id="ac-pass" type="password" autocomplete="current-password"></label><div class="row-center"><button type="button" class="btn" id="ac-unlock">Confirmar</button></div>' : ''}
      <label class="au-check"><span style="flex:1">Aviso del pomodoro con el teléfono bloqueado</span><button type="button" class="btn ghost" id="ac-push">${pushOn() ? 'Desactivar' : 'Activar'}</button></label>
      <div class="row-center"><button type="button" class="btn ghost" id="ac-sync">Sincronizar</button><button type="button" class="btn ghost" id="ac-out">Cerrar sesión</button></div><hr>`;
    const ub = $('#ac-unlock', box); if (ub) ub.addEventListener('click', async () => { const pw = $('#ac-pass', box).value; if (!pw) return; try { await api.signIn(user.email, pw); await unlockVault(pw); await syncNow(true); renderAccount(); toast('Respaldo protegido'); } catch (e) { toast(errText(e)); } });
    $('#ac-push', box).addEventListener('click', async () => { if (pushOn()) { await disablePush(); toast('Avisos desactivados'); } else if (await enablePush(false)) { toast('Listo: el aviso llegará aunque bloquees el teléfono'); schedulePomodoroPush(); } renderAccount(); });
    $('#ac-sync', box).addEventListener('click', async () => { await syncNow(true); renderAccount(); toast('Todo al día'); });
    $('#ac-out', box).addEventListener('click', async () => { if (!confirm('¿Cerrar sesión? Tus tareas quedan en este teléfono y en tu cuenta.')) return; await syncNow(); await disablePush(); try { localStorage.removeItem(vaultKey()); } catch (e) {} vault = null; try { await api.signOut(); } catch (e) {} user = null; if (Collab) Collab.onLogout(); renderAccount(); toast('Sesión cerrada'); });
  }
  document.addEventListener('click', (e) => { if (e.target.closest('[data-go="settings"]')) setTimeout(renderAccount, 30); }, true);
  (async () => {
    api = makeApi();
    if (window.CollabInit) Collab = window.CollabInit({ esc, toast, dayKey, state, showTab, authDialog, errText, cfg: CFG, user: () => user, client: () => api && api.client, selected: () => selected });
    if (!api) return;
    try { user = await api.session(); } catch (e) { user = null; }
    if (user && Collab) Collab.onLogin();
    if (user) { vault = await loadVault().catch(() => null); await syncNow(); enablePush(true);
      if (state.profile.onboarded && $('#onboard').classList.contains('on') && !(ob && ob.editing)) { closeOnboarding(); renderAll(); } }
  })();
  document.addEventListener('visibilitychange', () => { if (!document.hidden && user) syncNow(); });

  // ---------- Traspaso a la dirección nueva (deltask-app.github.io) ----------
  // Los datos viajan cifrados: el servidor guarda texto ilegible; la llave va solo en el código.
  const NEW_HOME = 'https://deltask-app.github.io/';
  const OLD_HOME = location.host === 'matinavea-lab.github.io';
  const T_KEYS = [KEY, 'delta-theme', 'phi-news-seen'];
  const b64u = (u8) => { let t = ''; for (let i = 0; i < u8.length; i += 0x8000) t += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const unb64u = (t) => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((t.length + 3) % 4)), (c) => c.charCodeAt(0));
  async function gz(txt, inflate) {
    const cs = inflate ? new DecompressionStream('gzip') : new CompressionStream('gzip');
    return new Uint8Array(await new Response(new Blob([txt]).stream().pipeThrough(cs)).arrayBuffer());
  }
  async function makeTransferCode() {
    if (!api) throw new Error('Sin conexión al servidor');
    const data = {}; T_KEYS.forEach((k) => { const v = localStorage.getItem(k); if (v != null) data[k] = v; });
    const raw = await gz(JSON.stringify(data));
    const key = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    const ck = await crypto.subtle.importKey('raw', key, 'AES-GCM', false, ['encrypt']);
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, ck, raw));
    const body = new Uint8Array(12 + ct.length); body.set(iv); body.set(ct, 12);
    const id = b64u(crypto.getRandomValues(new Uint8Array(12)));
    await api.transferPut(id, b64u(body));
    return `${id}.${b64u(key)}`;
  }
  async function useTransferCode(code) {
    const m = String(code || '').trim().match(/^([A-Za-z0-9_-]{16})\.([A-Za-z0-9_-]{22})$/);
    if (!m) throw new Error('Ese código no es válido: cópialo completo');
    if (!api) throw new Error('Sin conexión al servidor');
    const body = await api.transferGet(m[1]);
    if (!body) throw new Error('El código ya venció o no existe');
    const u = unb64u(body), ck = await crypto.subtle.importKey('raw', unb64u(m[2]), 'AES-GCM', false, ['decrypt']);
    let raw; try { raw = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, ck, u.slice(12))); } catch (e) { throw new Error('El código no coincide'); }
    const data = JSON.parse(new TextDecoder().decode(await gz(raw, true)));
    if (!data[KEY]) throw new Error('El código no trae datos');
    try { const cur = localStorage.getItem(KEY); if (cur) localStorage.setItem(`${KEY}-antes-del-traspaso-${Date.now()}`, cur); } catch (e) {}
    Object.entries(data).forEach(([k, v]) => localStorage.setItem(k, v));
  }
  function openReceiveTransfer() {
    openX(`<h2 style="margin:4px 0 6px">Traer mis datos</h2>
      <p class="small muted" style="margin:0 0 4px">Pega el código que te dio Deltask en su dirección antigua (botón "Copiar mi código de traspaso"). Si tenías cuenta no lo necesitas: solo inicia sesión.</p>
      <label class="x-lab">Código de traspaso<input id="tr-code" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Pega aquí el código"></label>
      <div class="x-acts"><button type="button" class="btn" id="tr-ok">Traer mis datos</button></div><p class="small" id="tr-err" style="color:var(--danger)"></p>`, (b) => {
      $('#tr-ok', b).onclick = async () => {
        const btn = $('#tr-ok', b); btn.disabled = true; btn.textContent = 'Trayendo…';
        try { await useTransferCode($('#tr-code', b).value); toast('¡Listo! Tus datos llegaron'); setTimeout(() => location.reload(), 700); }
        catch (e) { $('#tr-err', b).textContent = e.message || 'No se pudo traer'; btn.disabled = false; btn.textContent = 'Traer mis datos'; }
      };
    });
  }
  let movedShownAt = 0;
  // En la dirección antigua: aviso de cambio. Hasta CFG.moveBy se puede cerrar; después bloquea.
  function showMoved() {
    if (!((CFG.moved || CFG.moveBy) && (OLD_HOME || window.DELTASK_FORCE_MOVED))) return false;
    if (!state.profile.onboarded && !state.tasks.length) { location.replace(NEW_HOME); return true; }
    const end = CFG.moveBy ? new Date(CFG.moveBy) : null, soft = end && Date.now() < end.getTime();
    const left = soft ? Math.max(1, Math.round((parseKey(dayKey(end)) - parseKey(dayKey())) / 864e5)) : 0;
    const el = document.createElement('div'); el.className = 'moved';
    el.innerHTML = `<div class="moved-in"><img src="icons/icon-192.png" alt="" class="mv-logo"><h2>Deltask se cambió de dirección</h2>
      <p>Ahora vive en su propio link: <b>deltask-app.github.io</b>. Así sus avisos ya no se mezclan con los de otras apps.</p>
      ${soft ? `<p class="mv-warn">Este enlace antiguo dejará de funcionar el <b>${end.toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long' })}</b> (${left === 1 ? 'queda 1 día' : `quedan ${left} días`}).</p>` : '<p class="mv-warn">Este enlace antiguo ya no se usa.</p>'}
      <div class="mv-steps"><b>Cómo cambiarte</b>
        <ol>${user ? '' : '<li>Toca <b>"Copiar mi código de traspaso"</b> (abajo).</li>'}<li>Toca <b>"Abrir la nueva dirección"</b>.</li>
        <li><b>iPhone:</b> ábrela en Safari → Compartir → "Agregar a inicio". <b>Android:</b> en Chrome → menú ⋮ → "Instalar app".</li>
        <li>${user ? 'Toca "Iniciar sesión" con tu mismo correo: tus tareas aparecen solas.' : 'En la app nueva toca "Tengo un código de traspaso" y pega el código.'}</li>
        <li>Borra el ícono antiguo de tu pantalla de inicio.</li></ol></div>
      ${user ? '' : '<button type="button" class="btn block" id="mv-code">Copiar mi código de traspaso</button><p class="mv-out" id="mv-out"></p>'}
      <a class="btn ${user ? '' : 'ghost'} block" href="${NEW_HOME}" style="margin-top:10px">Abrir la nueva dirección</a>
      ${soft ? '<button type="button" class="btn ghost block" id="mv-stay" style="margin-top:8px">Seguir aquí por ahora</button>' : ''}
      <button type="button" class="link-btn" id="mv-backup" style="margin-top:12px">Descargar respaldo por si acaso</button></div>`;
    document.body.appendChild(el); document.body.classList.add('locked');
    const mc = $('#mv-code', el); if (mc) mc.onclick = async () => {
      mc.disabled = true; mc.textContent = 'Preparando…';
      try { const code = await makeTransferCode(); $('#mv-out', el).innerHTML = `<code>${esc(code)}</code>`; try { await navigator.clipboard.writeText(code); mc.textContent = 'Código copiado ✓'; } catch (e) { mc.textContent = 'Cópialo de abajo'; } }
      catch (e) { mc.disabled = false; mc.textContent = 'Reintentar'; toast(e.message || 'No se pudo crear el código'); }
    };
    movedShownAt = Date.now();
    const st = $('#mv-stay', el); if (st) st.onclick = () => { el.remove(); document.body.classList.remove('locked'); movedShownAt = Date.now(); };
    $('#mv-backup', el).onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 1)], { type: 'application/json' })); a.download = `deltask-respaldo-${dayKey()}.json`; a.click(); };
    return !soft;
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && OLD_HOME && !$('.moved') && Date.now() - movedShownAt > 20 * 60000) showMoved(); });

  // ---------- Inicio ----------
  // =================== NOVEDADES 2026-12-24 ===================
  // Hoja genérica para las ventanas nuevas
  const xs = $('#x-sheet');
  function openX(html, onOpen) {
    $('#x-body').innerHTML = `<div class="sheet-head x-head"><span></span><button type="button" class="btn ghost x-close">Cerrar</button></div>${html}`;
    $('.x-close', xs).onclick = () => xs.close();
    if (!xs.open) xs.showModal();
    if (onOpen) onOpen($('#x-body'));
  }
  xs.addEventListener('click', (e) => { if (e.target === xs) xs.close(); });
  const closeX = () => { if (xs.open) xs.close(); };

  // Botones (i) con explicaciones cortas
  const INFO = {
    dia: ['Tu día', 'Arriba ves cuántas tareas llevas hechas y cuánto tiempo estimado te queda. Mantén presionada una tarea para cambiar su orden y deslízala a la izquierda para borrarla. Al escribir una tarea puedes poner fecha, hora, etiqueta y duración en el mismo texto: "revisar capítulo 2 mañana 10:00 #tesis 45 min".'],
    agenda: ['Agenda del día', 'Las tareas con hora quedan fijas a esa hora. Las demás se acomodan, en el orden de tu lista, en los huecos libres desde ahora (o desde el inicio de tu jornada) según su tiempo estimado. Toca un bloque para ponerle o quitarle hora.'],
    semana: ['Esta semana', 'Foco: minutos de pomodoro. Jornada: tiempo entre que la iniciaste y la terminaste. Tareas: las que marcaste hechas. Hábitos: % de los hábitos programados que cumpliste. Cada flecha compara con la semana pasada hasta el mismo día.'],
    foco: ['Foco por etiqueta', 'Cuánto tiempo de pomodoro le dedicaste a cada etiqueta (tesis, docencia…) y a qué tareas, en la semana o el mes. Cuenta los pomodoros hechos con una tarea elegida.'],
    tendencia: ['Últimas 8 semanas', 'Horas de foco (pomodoro) y de jornada laboral por semana. La última barra es la semana actual.'],
    revision: ['Revisión semanal', 'Una vez por semana (ideal el domingo o el lunes) mira qué lograste, decide qué hacer con lo pendiente y deja lista la semana que viene. Toma unos 5 minutos.'],
    hitos: ['Hitos', 'Las entregas importantes con fecha: un capítulo, un congreso, una postulación. Asígnales tareas y verás su avance y cuántos días quedan.'],
    nivel: ['Nivel y puntos', 'Ganas puntos al lograr metas, completar sus pasos y cumplir tu pacto cada día. Los niveles siguen el metamorfismo: de arcilla a granulita.'],
  };
  const ib = (k) => `<button type="button" class="ib" data-ib="${k}" aria-label="Qué significa">i</button>`;
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ib]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const [t, d] = INFO[b.dataset.ib] || ['', ''];
    openX(`<h2 style="margin:4px 0 8px">${esc(t)}</h2><p class="muted" style="line-height:1.5">${esc(d)}</p>`);
  }, true);

  // ---------- Escribir rápido: fecha, hora, etiqueta y duración en el texto ----------
  const fold = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const WD = { domingo: 0, lunes: 1, martes: 2, miercoles: 3, jueves: 4, viernes: 5, sabado: 6 };
  const MON = { ene: 0, feb: 1, mar: 2, abr: 3, may: 4, jun: 5, jul: 6, ago: 7, sep: 8, set: 8, oct: 9, nov: 10, dic: 11 };
  const snapEst = (m) => EST_OPTIONS.reduce((b, x) => (Math.abs(x - m) < Math.abs(b - m) ? x : b), EST_OPTIONS[0]);
  function parseQuick(raw) {
    let s = ' ' + raw + ' ';
    const out = {};
    const cut = (re, fn) => { s = s.replace(re, (...a) => { const r = fn(...a); return r === false ? a[0] : ' '; }); };
    // etiqueta
    cut(/\s#([\wáéíóúñüÁÉÍÓÚÑÜ-]+)/g, (m, name) => {
      const f = fold(name), p = state.projects.find((x) => fold(x.name) === f) || state.projects.find((x) => fold(x.name).startsWith(f));
      out.project = p ? p.id : { name: name.charAt(0).toUpperCase() + name.slice(1) };
    });
    // hora
    cut(/\s(?:a\s+las\s+)?([01]?\d|2[0-3])[:.]([0-5]\d)\s*(?:h|hrs?)?(?=\s)/gi, (m, h, mi) => { out.time = `${z(+h)}:${mi}`; });
    if (!out.time) cut(/\sa\s+las?\s+([01]?\d|2[0-3])(?:\s*(?:h|hrs?|horas?))?(?=\s)/gi, (m, h) => { out.time = `${z(+h)}:00`; });
    if (!out.time) cut(/\s([1-9]|1[0-2])\s*(am|pm)(?=\s)/gi, (m, h, ap) => { out.time = `${z((+h % 12) + (fold(ap) === 'pm' ? 12 : 0))}:00`; });
    // duración
    cut(/\s(\d+(?:[.,]\d+)?)\s*(min|mins|minutos?|h|hr|hrs|horas?)(?=\s)/gi, (m, n, u) => { const v = parseFloat(n.replace(',', '.')); out.est = snapEst(/^h/i.test(u) ? v * 60 : v); });
    // fecha
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const setD = (d) => { out.date = dayKey(d); };
    cut(/\ssin\s+fecha(?=\s)/gi, () => { out.date = null; });
    cut(/\spasado\s+mañana(?=\s)/gi, () => setD(addDays(today, 2)));
    cut(/\s(?:para\s+)?mañana(?=\s)/gi, (m, i) => { if (/\s(la|en\s+la|por\s+la|de\s+la)\s*$/i.test(s.slice(0, i))) return false; setD(addDays(today, 1)); });
    cut(/\s(?:para\s+)?hoy(?=\s)/gi, () => setD(today));
    cut(/\sen\s+(\d{1,2}|una?|dos|tres)\s+(d[ií]as?|semanas?)(?=\s)/gi, (m, n, u) => { const k = { un: 1, una: 1, dos: 2, tres: 3 }[fold(n)] || +n; setD(addDays(today, /^s/i.test(u) ? k * 7 : k)); });
    cut(/\s(?:el\s+|este\s+|pr[oó]ximo\s+)?(lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)(?=\s)/gi, (m, w) => {
      const dw = WD[fold(w)]; let n = (dw - today.getDay() + 7) % 7; if (n === 0 || /pr[oó]ximo/i.test(m)) n = n || 7; setD(addDays(today, n));
    });
    cut(/\s(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2,4}))?(?=\s)/g, (m, d, mo, y) => {
      if (+mo < 1 || +mo > 12 || +d < 1 || +d > 31) return false;
      let yy = y ? (+y < 100 ? 2000 + +y : +y) : today.getFullYear(); let dt = new Date(yy, +mo - 1, +d); if (!y && dt < today) dt = new Date(yy + 1, +mo - 1, +d); setD(dt);
    });
    cut(/\s(?:el\s+)?(\d{1,2})\s+(?:de\s+)?(ene|feb|mar|abr|may|jun|jul|ago|sep|set|oct|nov|dic)[a-záéíóú]*\.?(?=\s)/gi, (m, d, mo) => {
      let dt = new Date(today.getFullYear(), MON[fold(mo).slice(0, 3)], +d); if (dt < today) dt.setFullYear(dt.getFullYear() + 1); setD(dt);
    });
    out.title = s.replace(/\s+/g, ' ').replace(/\s+([,.;])/g, '$1').trim().replace(/^[,.;:-]+|[,.;:-]+$/g, '').trim();
    return out;
  }
  const relDay = (k) => {
    if (k === null) return 'sin fecha';
    const t = dayKey(), tm = dayKey(addDays(new Date(), 1));
    return k === t ? 'hoy' : k === tm ? 'mañana' : parseKey(k).toLocaleDateString('es-CL', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '');
  };
  function quickPreview() {
    const v = $('#task-input').value, el = $('#qp');
    if (!v.trim()) { el.innerHTML = ''; return; }
    const p = parseQuick(v), bits = [];
    if ('date' in p) bits.push(`📅 ${relDay(p.date)}`);
    if (p.time) bits.push(`🕙 ${p.time}`);
    if (p.est) bits.push(`⏱ ${estLabel(p.est)}`);
    if (p.project) bits.push(`# ${esc(p.project.name || projectOf(p.project).name)}${p.project.name ? ' (nueva)' : ''}`);
    el.innerHTML = bits.length ? bits.map((b) => `<span>${b}</span>`).join('') : '';
  }
  $('#task-input').addEventListener('input', quickPreview);
  // dictado por voz
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const mic = $('#task-mic');
  if (!SR) mic.hidden = true;
  else mic.addEventListener('click', () => {
    if (mic.classList.contains('on')) { mic._r && mic._r.stop(); return; }
    const r = new SR(); mic._r = r; r.lang = 'es-CL'; r.interimResults = true; r.maxAlternatives = 1;
    const base = $('#task-input').value.trim();
    r.onresult = (e) => { const txt = [...e.results].map((x) => x[0].transcript).join(' '); $('#task-input').value = (base ? base + ' ' : '') + txt; quickPreview(); showOpts(); };
    r.onend = () => { mic.classList.remove('on'); $('#task-input').focus(); };
    r.onerror = (e) => { mic.classList.remove('on'); if (e.error === 'not-allowed') toast('Activa el micrófono para Deltask en los ajustes del navegador'); };
    mic.classList.add('on'); r.start();
  });
  function addQuickTask(v) {
    const p = parseQuick(v);
    if (p.project && p.project.name) { const np = { id: uid(), name: p.project.name, color: PROJECT_COLORS[state.projects.length % PROJECT_COLORS.length] }; state.projects.push(np); p.project = np.id; }
    const date = 'date' in p ? p.date : (selected === 'inbox' ? null : selected);
    const sameList = (date || null) === (selected === 'inbox' ? null : selected);
    const maxOrder = state.tasks.filter((t) => (t.date || null) === (date || null)).reduce((m, t) => Math.max(m, t.order), -1);
    const t = { id: uid(), title: p.title || v.trim(), date, time: p.time || null, est: p.est || Number($('#task-est').value), done: false, doneOn: null, order: maxOrder + 1, subs: [], focusMin: 0, project: p.project !== undefined ? p.project : state.lastProject, recurId: null };
    state.tasks.push(t);
    if (!sameList || p.time) toast(`Agendada: ${relDay(date)}${p.time ? ' a las ' + p.time : ''}`);
    return t;
  }

  // ---------- Agenda del día por horas ----------
  const hm = (d) => d.getHours() * 60 + d.getMinutes();
  function scheduleDay(k) {
    const pend = dayTasksSorted().filter((t) => !t.done);
    const fixed = pend.filter((t) => t.time).map((t) => { const s = atTime(k, t.time); return { t, s, e: new Date(s.getTime() + t.est * 60000), fixed: true }; }).sort((a, b) => a.s - b.s);
    const out = [...fixed];
    let cur = planStart();
    pend.filter((t) => !t.time).forEach((t) => {
      let s = new Date(cur), e = new Date(s.getTime() + t.est * 60000);
      for (const f of fixed) if (s < f.e && e > f.s) { s = new Date(f.e); e = new Date(s.getTime() + t.est * 60000); }
      out.push({ t, s, e, fixed: false }); cur = e;
    });
    return out.sort((a, b) => a.s - b.s);
  }
  function renderAgenda() {
    const box = $('#agenda');
    const k = selected, today = dayKey();
    if (!state.schedule || k === 'inbox' || k < today) { box.innerHTML = ''; box.hidden = true; return; }
    const items = scheduleDay(k);
    if (!items.length) { box.innerHTML = ''; box.hidden = true; return; }
    box.hidden = false;
    const ws = atTime(k, state.settings.workStart), we = atTime(k, state.settings.workEnd);
    const startH = Math.max(0, Math.min(ws.getHours(), ...items.map((x) => x.s.getHours()))), endH = Math.min(24, Math.max(we.getHours() + (we.getMinutes() ? 1 : 0), ...items.map((x) => x.e.getHours() + 1)));
    const PX = 1.15, top = (d) => (hm(d) - startH * 60) * PX;
    const now = new Date(), showNow = k === today && hm(now) >= startH * 60 && hm(now) <= endH * 60;
    box.innerHTML = `<div class="ag-head"><b>Agenda</b>${ib('agenda')}</div>
      <div class="ag-grid" style="height:${(endH - startH) * 60 * PX}px">
        ${Array.from({ length: endH - startH + 1 }, (_, i) => `<div class="ag-h" style="top:${i * 60 * PX}px"><span>${z(startH + i)}:00</span></div>`).join('')}
        <div class="ag-work" style="top:${top(ws)}px;height:${(we - ws) / 60000 * PX}px"></div>
        ${items.map((x) => { const p = projectOf(x.t.project), h = Math.max(18, (x.e - x.s) / 60000 * PX - 2); return `<button type="button" class="ag-b ${x.fixed ? 'fixed' : ''} ${h < 34 ? 'tiny' : ''}" data-ag="${x.t.id}" style="top:${top(x.s)}px;height:${h}px;--pc:${p ? p.color : 'var(--accent)'}"><b>${esc(x.t.title)}</b><span>${fmtClock(x.s)}–${fmtClock(x.e)}${x.fixed ? ' · fija' : ''}</span></button>`; }).join('')}
        ${showNow ? `<div class="ag-now" style="top:${top(now)}px"></div>` : ''}
      </div>`;
    $$('[data-ag]', box).forEach((b) => b.onclick = () => timeSheet(state.tasks.find((t) => t.id === b.dataset.ag)));
  }
  function timeSheet(t) {
    openX(`<h2 style="margin:4px 0 6px">${esc(t.title)}</h2>
      <p class="small muted">${t.time ? `Fija a las ${t.time}.` : 'Sin hora fija: se acomoda en el primer hueco libre.'}</p>
      <label class="x-lab">Hora<input type="time" id="x-time" value="${t.time || ''}" step="300"></label>
      <div class="x-acts">${t.time ? '<button type="button" class="btn ghost" id="x-notime">Quitar hora</button>' : ''}<button type="button" class="btn" id="x-ok">Guardar</button></div>`, (b) => {
      $('#x-ok', b).onclick = () => { const v = $('#x-time', b).value; t.time = /^\d\d:\d\d$/.test(v) ? v : null; save(); closeX(); renderTasks(); toast(t.time ? `${t.title}: a las ${t.time}` : 'Hora quitada'); };
      const n = $('#x-notime', b); if (n) n.onclick = () => { t.time = null; save(); closeX(); renderTasks(); toast('Hora quitada'); };
    });
  }

  // ---------- Posponer ----------
  function postponeSheet(t) {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const nextMon = addDays(today, ((8 - today.getDay()) % 7) || 7);
    const opts = [['Mañana', dayKey(addDays(today, 1))], ['Pasado mañana', dayKey(addDays(today, 2))], ['Próximo lunes', dayKey(nextMon)], ['En una semana', dayKey(addDays(today, 7))], ['Sin fecha', null]];
    openX(`<h2 style="margin:4px 0 4px">Más tarde</h2><p class="small muted" style="margin:0 0 12px">${esc(t.title)}</p>
      <div class="x-list">${opts.map(([l, k], i) => `<button type="button" class="x-opt" data-i="${i}"><b>${l}</b><span>${k ? relDay(k) : 'a la bandeja'}</span></button>`).join('')}</div>
      <label class="x-lab">Otro día<input type="date" id="x-date"></label>`, (b) => {
      const go = (k) => { const snap = snapshot(); t.date = k; save(); closeX(); renderTasks(); renderCal(); toast(k ? `Para ${relDay(k)}` : 'Movida a sin fecha', snap); };
      $$('.x-opt', b).forEach((x) => x.onclick = () => go(opts[+x.dataset.i][1]));
      $('#x-date', b).onchange = (e) => e.target.value && go(e.target.value);
    });
  }

  // ---------- Plantillas ----------
  function saveTemplate(t) {
    state.templates.push({ id: uid(), title: t.title, est: t.est, project: t.project, subs: t.subs.map((s) => s.title) });
    save(); toast(`Plantilla "${t.title}" guardada`);
  }
  function templatesSheet() {
    const L = state.templates;
    openX(`<h2 style="margin:4px 0 4px">Plantillas</h2>
      <p class="small muted" style="margin:0 0 12px">${L.length ? `Toca una para crearla ${selected === 'inbox' ? 'sin fecha' : relDay(selected) === 'hoy' ? 'hoy' : 'el ' + relDay(selected)} con todas sus subtareas.` : 'Aún no tienes plantillas. Abre una tarea con sus subtareas y toca "Guardar como plantilla".'}</p>
      <div class="x-list">${L.map((p) => { const pr = projectOf(p.project); return `<div class="x-tpl"><button type="button" class="x-opt" data-tp="${p.id}"><b>${esc(p.title)}</b><span>${p.subs.length} subtarea${p.subs.length === 1 ? '' : 's'} · ${estLabel(p.est)}${pr ? ' · ' + esc(pr.name) : ''}</span></button><button type="button" class="x-del" data-tpd="${p.id}" aria-label="Borrar plantilla">×</button></div>`; }).join('')}</div>`, (b) => {
      $$('[data-tp]', b).forEach((x) => x.onclick = () => {
        const p = L.find((q) => q.id === x.dataset.tp), date = selected === 'inbox' ? null : selected;
        const maxOrder = dayTasks().reduce((m, t) => Math.max(m, t.order), -1);
        state.tasks.push({ id: uid(), title: p.title, date, time: null, est: p.est, done: false, doneOn: null, order: maxOrder + 1, subs: p.subs.map((s) => ({ id: uid(), title: s, done: false })), focusMin: 0, project: p.project, recurId: null });
        save(); closeX(); renderTasks(); renderCal(); toast(`"${p.title}" agregada con ${p.subs.length} subtareas`);
      });
      $$('[data-tpd]', b).forEach((x) => x.onclick = () => { if (!confirm('¿Borrar esta plantilla?')) return; state.templates = L.filter((q) => q.id !== x.dataset.tpd); save(); templatesSheet(); });
    });
  }

  // ---------- Hitos (entregas importantes) ----------
  const msTasks = (m) => state.tasks.filter((t) => t.ms === m.id);
  const daysTo = (k) => Math.round((parseKey(k) - parseKey(dayKey())) / 86400000);
  function renderMilestones() {
    const box = $('#ms-box'); if (!box) return;
    const L = state.milestones.slice().sort((a, b) => (a.done - b.done) || a.date.localeCompare(b.date));
    box.innerHTML = `<div class="card ms-card"><div class="card-head"><h3>Hitos</h3>${ib('hitos')}</div>
      ${L.length ? `<div class="ms-line">${L.map((m) => {
        const ts = msTasks(m), dn = ts.filter((t) => t.done).length, d = daysTo(m.date), p = projectOf(m.project);
        const when = m.done ? 'cumplido' : d === 0 ? 'hoy' : d > 0 ? `en ${d} día${d === 1 ? '' : 's'}` : `hace ${-d} día${d === -1 ? '' : 's'}`;
        return `<button type="button" class="ms-row ${m.done ? 'done' : d < 0 ? 'late' : d <= 7 ? 'soon' : ''}" data-ms="${m.id}" style="--pc:${p ? p.color : 'var(--accent)'}">
          <span class="ms-dot"></span><div class="ms-b"><b>${esc(m.title)}</b><span>${parseKey(m.date).toLocaleDateString('es-CL', { day: 'numeric', month: 'short', year: 'numeric' }).replace(/\./g, '')} · ${when}${p ? ' · ' + esc(p.name) : ''}</span>
          ${ts.length ? `<i class="ms-bar"><i style="width:${Math.round(dn / ts.length * 100)}%"></i></i><span>${dn} de ${ts.length} tareas</span>` : ''}</div><span class="ms-days">${m.done ? '★' : d >= 0 ? d : '!'}</span></button>`;
      }).join('')}</div>` : '<p class="small muted" style="margin:0">Marca tus entregas con fecha (un capítulo, un congreso, una postulación) y asígnales tareas.</p>'}
      <button type="button" class="btn ghost ms-new" id="ms-new">Nuevo hito</button></div>`;
    $('#ms-new').onclick = () => msSheet(null);
    $$('[data-ms]', box).forEach((b) => b.onclick = () => msSheet(state.milestones.find((m) => m.id === b.dataset.ms)));
  }
  function msSheet(m) {
    const isNew = !m; m = m || { id: uid(), title: '', date: dayKey(addDays(new Date(), 30)), project: null, done: false };
    const ts = isNew ? [] : msTasks(m);
    openX(`<h2 style="margin:4px 0 10px">${isNew ? 'Nuevo hito' : esc(m.title)}</h2>
      <label class="x-lab">Nombre<input id="m-t" maxlength="80" value="${esc(m.title)}" placeholder="Ej. Entregar capítulo 3"></label>
      <div class="x-two"><label class="x-lab">Fecha<input type="date" id="m-d" value="${m.date}"></label>
      <label class="x-lab">Etiqueta<select id="m-p"><option value="">Sin etiqueta</option>${state.projects.map((p) => `<option value="${p.id}" ${p.id === m.project ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label></div>
      ${isNew ? '' : `<p class="small muted" style="margin:14px 0 6px">Tareas de este hito</p>
        <ul class="ms-tasks">${ts.map((t) => `<li class="${t.done ? 'done' : ''}"><span>${t.done ? '✓' : '○'}</span><b>${esc(t.title)}</b><small>${t.date ? relDay(t.date) : 'sin fecha'}</small><button type="button" class="x-del" data-unlink="${t.id}" aria-label="Quitar del hito">×</button></li>`).join('') || '<li class="muted small">Aún no tiene tareas.</li>'}</ul>
        <form id="m-add" class="x-addrow"><input placeholder="Nueva tarea para el hito (ej. revisar figuras viernes)" maxlength="120"><button type="submit" class="add-btn">+</button></form>
        <p class="small muted" style="margin:4px 0 0">También puedes asignar cualquier tarea a este hito desde su detalle.</p>`}
      <div class="x-acts">${isNew ? '' : `<button type="button" class="btn ghost" id="m-del">Borrar</button><button type="button" class="btn ghost" id="m-done">${m.done ? 'Reabrir' : 'Cumplido ★'}</button>`}<button type="button" class="btn" id="m-ok">Guardar</button></div>`, (b) => {
      const read = () => { m.title = $('#m-t', b).value.trim() || m.title || 'Hito'; m.date = $('#m-d', b).value || m.date; m.project = $('#m-p', b).value || null; };
      $('#m-ok', b).onclick = () => { read(); if (!m.title) return; if (isNew) state.milestones.push(m); save(); closeX(); renderMilestones(); renderTasks(); toast(isNew ? 'Hito creado' : 'Hito guardado'); };
      const dl = $('#m-del', b); if (dl) dl.onclick = () => { if (!confirm('¿Borrar este hito? Sus tareas se mantienen.')) return; state.milestones = state.milestones.filter((x) => x !== m); state.tasks.forEach((t) => { if (t.ms === m.id) t.ms = null; }); save(); closeX(); renderMilestones(); renderTasks(); };
      const dn = $('#m-done', b); if (dn) dn.onclick = () => { read(); m.done = !m.done; save(); closeX(); renderMilestones(); toast(m.done ? `¡${m.title} cumplido! ★` : 'Hito reabierto'); };
      $$('[data-unlink]', b).forEach((x) => x.onclick = () => { const t = state.tasks.find((q) => q.id === x.dataset.unlink); if (t) t.ms = null; save(); msSheet(m); });
      const f = $('#m-add', b); if (f) f.onsubmit = (e) => { e.preventDefault(); const v = $('input', f).value.trim(); if (!v) return; const p = parseQuick(v); const t = addQuickTask(v); if (!('date' in p)) t.date = null; t.ms = m.id; if (!p.project && m.project) t.project = m.project; save(); renderTasks(); renderCal(); msSheet(m); };
    });
  }

  // ---------- Foco por etiqueta y por tarea ----------
  let focusPer = 'week';
  function focusIn(keys) {
    const set = new Set(keys), log = (state.focusLog || []).filter((x) => set.has(x.d));
    const byP = {}, byT = {};
    log.forEach((x) => { const t = state.tasks.find((q) => q.id === x.task); const pid = t ? t.project : x.p || null; byP[pid || ''] = (byP[pid || ''] || 0) + x.m; if (x.task) byT[x.task] = (byT[x.task] || 0) + x.m; });
    const total = keys.reduce((s, k) => s + (state.focus[k] || 0), 0), logged = log.reduce((s, x) => s + x.m, 0);
    if (total > logged) byP['?'] = total - logged;
    return { byP, byT, total };
  }
  function periodKeys(per) {
    const today = new Date();
    if (per === 'week') { const m = mondayOf(today); return Array.from({ length: 7 }, (_, i) => dayKey(addDays(m, i))); }
    const n = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
    return Array.from({ length: n }, (_, i) => dayKey(new Date(today.getFullYear(), today.getMonth(), i + 1)));
  }
  function renderFocusTags() {
    const box = $('#focus-tags'); if (!box) return;
    const r = focusIn(periodKeys(focusPer)), rows = Object.entries(r.byP).sort((a, b) => b[1] - a[1]), max = Math.max(1, ...rows.map((x) => x[1]));
    const tops = Object.entries(r.byT).sort((a, b) => b[1] - a[1]).slice(0, 4);
    const withReal = state.tasks.filter((t) => t.done && t.focusMin), factor = withReal.length >= 3 ? withReal.reduce((s, t) => s + t.focusMin, 0) / withReal.reduce((s, t) => s + t.est, 0) : null;
    box.innerHTML = `<div class="card-head"><h3>Tu foco</h3>${ib('foco')}</div>
      <div class="seg sm" id="fp-seg"><button data-p="week" class="${focusPer === 'week' ? 'on' : ''}">Semana</button><button data-p="month" class="${focusPer === 'month' ? 'on' : ''}">Mes</button></div>
      <div class="big-n">${fmtMin(r.total)}<span>de foco ${focusPer === 'week' ? 'esta semana' : 'este mes'}</span></div>
      ${rows.length ? rows.map(([pid, m]) => { const p = pid === '?' ? { name: 'Sin tarea', color: 'var(--faint)' } : projectOf(pid) || { name: 'Sin etiqueta', color: 'var(--faint)' }; return `<div class="pbar"><span><i style="background:${p.color}"></i>${esc(p.name)}</span><div><i style="width:${(m / max) * 100}%;background:${p.color}"></i></div><b>${fmtMin(m)}</b></div>`; }).join('') : '<p class="small muted" style="margin:6px 0 0">Haz un pomodoro con una tarea elegida para ver aquí a qué le dedicas tu tiempo.</p>'}
      ${tops.length ? `<p class="small muted" style="margin:12px 0 4px">Tareas con más foco</p>${tops.map(([id, m]) => { const t = state.tasks.find((q) => q.id === id); return t ? `<div class="ft-row"><span>${esc(t.title)}</span><b>${fmtMin(m)}</b></div>` : ''; }).join('')}` : ''}
      ${factor != null ? `<p class="small muted" style="margin:12px 0 0">${factor > 1.05 ? `Tus tareas te toman <b>${factor.toFixed(1).replace('.', ',')}×</b> lo que estimas.` : factor < 0.95 ? `Terminas en <b>${Math.round(factor * 100)}%</b> del tiempo estimado.` : 'Tus estimaciones de tiempo son muy precisas.'}</p>` : ''}`;
    $$('#fp-seg button', box).forEach((b) => b.onclick = () => { focusPer = b.dataset.p; renderFocusTags(); });
  }

  // ---------- Revisión semanal ----------
  const weekId = (d = new Date()) => dayKey(mondayOf(d));
  function reviewCard() {
    const box = $('#review-card'); if (!box) return;
    const d = new Date().getDay(), done = (state.reviews || {})[weekId()], due = !done && (d === 0 || d === 1 || d === 6);
    box.className = 'card review-card' + (due ? ' due' : '');
    box.innerHTML = `<div class="card-head"><h3>Revisión semanal</h3>${ib('revision')}</div>
      <p class="small muted" style="margin:0 0 10px">${done ? `Hecha el ${new Date(done).toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric' })}. Puedes repetirla cuando quieras.` : due ? 'Es buen momento: mira tu semana y ordena lo pendiente.' : 'Repasa lo que lograste y planifica lo que viene.'}</p>
      <button type="button" class="btn ${due ? '' : 'ghost'}" id="rev-go">${done ? 'Revisar otra vez' : 'Hacer la revisión'}</button>`;
    $('#rev-go').onclick = openReview;
    const tb = $('#review-banner');
    if (tb) { tb.hidden = !(due && selected === dayKey()); tb.onclick = openReview; }
  }
  function openReview() {
    const today = dayKey(), mon = mondayOf(new Date());
    const cur = weekStats(mon);
    const doneW = state.tasks.filter((t) => t.done && t.doneOn && t.doneOn >= dayKey(mon) && t.doneOn <= today);
    const pend = state.tasks.filter((t) => !t.done && (!t.date || t.date <= dayKey(addDays(mon, 6)))).sort((a, b) => (a.date || '9').localeCompare(b.date || '9'));
    const nextMon = dayKey(addDays(mon, 7)), tomorrow = dayKey(addDays(new Date(), 1));
    const nextW = state.tasks.filter((t) => !t.done && t.date && t.date >= nextMon && t.date <= dayKey(addDays(mon, 13)));
    const msSoon = state.milestones.filter((m) => !m.done && daysTo(m.date) >= 0 && daysTo(m.date) <= 21);
    openX(`<h2 style="margin:4px 0 4px">Revisión semanal</h2><p class="small muted" style="margin:0 0 12px">Semana del ${mon.toLocaleDateString('es-CL', { day: 'numeric', month: 'long' })}</p>
      <div class="rv-grid"><div><b>${doneW.length}</b><span>tareas hechas</span></div><div><b>${fmtMin(cur.focus)}</b><span>de foco</span></div><div><b>${cur.habitPct == null ? '—' : cur.habitPct + '%'}</b><span>hábitos</span></div></div>
      ${doneW.length ? `<p class="small muted" style="margin:12px 0 4px">Lo que lograste</p><ul class="rv-done">${doneW.slice(0, 8).map((t) => `<li>✓ ${esc(t.title)}</li>`).join('')}${doneW.length > 8 ? `<li class="muted">y ${doneW.length - 8} más</li>` : ''}</ul>` : ''}
      <p class="small muted" style="margin:14px 0 6px">${pend.length ? `Pendientes (${pend.length}): decide qué hacer con cada una` : 'No te queda nada pendiente. ¡Bien!'}</p>
      <div class="rv-list" id="rv-list">${pend.map((t) => `<div class="rv-row" data-rv="${t.id}"><div><b>${esc(t.title)}</b><span>${t.date ? (t.date < today ? 'atrasada · ' : '') + relDay(t.date) : 'sin fecha'}</span></div>
        <div class="rv-acts"><button type="button" data-a="tom">Mañana</button><button type="button" data-a="mon">Lunes</button><button type="button" data-a="none">Sin fecha</button><button type="button" data-a="done">✓</button><button type="button" data-a="del">✕</button></div></div>`).join('')}</div>
      <p class="small muted" style="margin:14px 0 4px">Semana que viene</p>
      <p class="small" style="margin:0">${nextW.length ? `${nextW.length} tarea${nextW.length === 1 ? '' : 's'} ya agendada${nextW.length === 1 ? '' : 's'}` : 'Aún no tienes tareas agendadas'}${msSoon.length ? ` · hitos cerca: ${msSoon.map((m) => `<b>${esc(m.title)}</b> (${relDay(m.date)})`).join(', ')}` : ''}.</p>
      <div class="x-acts"><button type="button" class="btn" id="rv-ok">Terminar revisión</button></div>`, (b) => {
      $$('.rv-row', b).forEach((row) => $$('button', row).forEach((x) => x.onclick = () => {
        const t = state.tasks.find((q) => q.id === row.dataset.rv), a = x.dataset.a; if (!t) return;
        if (a === 'tom') t.date = tomorrow; else if (a === 'mon') t.date = nextMon; else if (a === 'none') t.date = null;
        else if (a === 'done') { t.done = true; t.doneOn = today; } else if (a === 'del') state.tasks = state.tasks.filter((q) => q !== t);
        save(); row.classList.add('gone'); row.querySelector('span').textContent = { tom: '→ mañana', mon: '→ lunes', none: '→ sin fecha', done: 'hecha ✓', del: 'borrada' }[a];
        $$('button', row).forEach((y) => y.disabled = true);
      }));
      $('#rv-ok', b).onclick = () => { state.reviews = state.reviews || {}; state.reviews[weekId()] = Date.now(); save(); closeX(); renderAll(); toast('Revisión lista. ¡Buena semana! ✨'); };
    });
  }

  // ---------- Informe mensual ----------
  function monthData(y, m) {
    const n = new Date(y, m + 1, 0).getDate(), keys = Array.from({ length: n }, (_, i) => dayKey(new Date(y, m, i + 1))), set = new Set(keys), today = dayKey();
    const done = state.tasks.filter((t) => t.done && t.doneOn && set.has(t.doneOn));
    let work = 0, hdue = 0, hdone = 0;
    keys.forEach((k) => { if (k > today) return; const w = state.workdays[k]; if (w) work += ((w.end || (k === today ? Date.now() : w.start)) - w.start) / 60000; state.habits.forEach((h) => { if (freqOf(h).type !== 'weekly' && scheduledOn(h, k)) { hdue++; if (habitDone(h, k)) hdone++; } }); });
    const f = focusIn(keys), best = keys.filter((k) => k <= today).map((k) => ({ k, n: done.filter((t) => t.doneOn === k).length + (state.focus[k] || 0) / 50 })).sort((a, b) => b.n - a.n)[0];
    return { keys, done, focus: f.total, f, work, habitPct: hdue ? Math.round(hdone / hdue * 100) : null, best: best && best.n ? best.k : null,
      ms: state.milestones.filter((x) => x.done && set.has(x.date)), goals: state.goals.filter((g) => g.status === 'done' && g.doneOn && set.has(g.doneOn)) };
  }
  function openMonthReport(y, m) {
    const d = monthData(y, m), pd = monthData(m ? y : y - 1, m ? m - 1 : 11), name = new Date(y, m, 1).toLocaleDateString('es-CL', { month: 'long', year: 'numeric' });
    const delta = (a, b) => (!b ? '' : `<small class="${a >= b ? 'up' : 'down'}">${a >= b ? '↑' : '↓'} ${Math.abs(Math.round((a - b) / b * 100))}%</small>`);
    const rows = Object.entries(d.f.byP).filter(([k]) => k !== '?').sort((a, b) => b[1] - a[1]), max = Math.max(1, ...rows.map((x) => x[1]));
    openX(`<h2 style="margin:4px 0 2px">Informe de ${name}</h2><p class="small muted" style="margin:0 0 12px">Comparado con el mes anterior</p>
      <div class="rv-grid"><div><b>${d.done.length}</b><span>tareas ${delta(d.done.length, pd.done.length)}</span></div><div><b>${fmtMin(d.focus)}</b><span>foco ${delta(d.focus, pd.focus)}</span></div><div><b>${d.habitPct == null ? '—' : d.habitPct + '%'}</b><span>hábitos</span></div></div>
      <div class="rv-grid two"><div><b>${fmtMin(d.work)}</b><span>de jornada ${delta(d.work, pd.work)}</span></div><div><b>${d.best ? parseKey(d.best).toLocaleDateString('es-CL', { weekday: 'short', day: 'numeric' }).replace('.', '') : '—'}</b><span>tu mejor día</span></div></div>
      ${rows.length ? `<p class="small muted" style="margin:14px 0 6px">Foco por etiqueta</p>${rows.map(([pid, mm]) => { const p = projectOf(pid) || { name: 'Sin etiqueta', color: 'var(--faint)' }; return `<div class="pbar"><span><i style="background:${p.color}"></i>${esc(p.name)}</span><div><i style="width:${mm / max * 100}%;background:${p.color}"></i></div><b>${fmtMin(mm)}</b></div>`; }).join('')}` : ''}
      ${d.ms.length || d.goals.length ? `<p class="small muted" style="margin:14px 0 6px">Logros</p><ul class="rv-done">${d.ms.map((x) => `<li>★ Hito: ${esc(x.title)}</li>`).join('')}${d.goals.map((g) => `<li>★ Meta: ${esc(g.title)}</li>`).join('')}</ul>` : ''}
      <div class="x-acts"><button type="button" class="btn ghost" id="mr-prev">‹ ${new Date(m ? y : y - 1, m ? m - 1 : 11, 1).toLocaleDateString('es-CL', { month: 'short' }).replace('.', '')}</button><button type="button" class="btn" id="mr-ok">Listo</button></div>`, (b) => {
      $('#mr-ok', b).onclick = closeX;
      $('#mr-prev', b).onclick = () => openMonthReport(m ? y : y - 1, m ? m - 1 : 11);
    });
  }
  function maybeMonthReport() {
    if (OLD_HOME && (CFG.moved || CFG.moveBy)) return;
    const now = new Date(), py = now.getMonth() ? now.getFullYear() : now.getFullYear() - 1, pm = now.getMonth() ? now.getMonth() - 1 : 11, id = `${py}-${z(pm + 1)}`;
    if (state.reportSeen === id) return;
    const d = monthData(py, pm);
    if (!state.reportSeen) { state.reportSeen = id; save({ silent: true }); return; }   // primera vez: no saltar con un mes vacío
    state.reportSeen = id; save({ silent: true });
    if (d.done.length || d.focus) setTimeout(() => openMonthReport(py, pm), 1400);
  }

  $('#tpl-open').addEventListener('click', templatesSheet);
  $('#month-rep').addEventListener('click', () => openMonthReport(sumCursor.getFullYear(), sumCursor.getMonth()));
  function renderAll() {
    renderCal(); renderTasks(); renderHabits(); renderFocus(); renderHealth(); renderGoals(); reviewCard();
    if ($('#tab-summary').classList.contains('active')) renderSummary();
    if ($('#tab-report').classList.contains('active')) renderReport();
  }
  applyTheme();
  ensureRecurring([dayKey()]);
  renderAll();
  showTab('tasks');
  maybeMonthReport();
  renderMe();
  const movedNow = (CFG.moved || CFG.moveBy) && OLD_HOME;
  if (!showMoved()) {
    if (!state.profile.onboarded) openOnboarding(false);
    if (window.showNews && !movedNow) showNews({ isNew: !state.profile.onboarded });
  }
  $('#see-news').addEventListener('click', () => { const d = $('#see-news').closest('dialog'); if (d && d.open) d.close(); setTimeout(() => window.showNews && showNews({ all: true }), 80); });

  let lastDay = dayKey();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    renderTimer();
    if (dayKey() !== lastDay) { if (selected === lastDay) selected = dayKey(); lastDay = dayKey(); ensureRecurring([dayKey()]); renderAll(); }
    else renderWorkday();
  });

  if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
})();
