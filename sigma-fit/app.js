// Sigma Fit — entrenamiento y alimentación (PWA). Datos guardados en este teléfono (localStorage).
(() => {
  'use strict';
  const KEY = 'sigma-fit-v1';
  const D = window.SIGMA_DATA;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36));
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const num = (v) => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isFinite(n) ? n : 0; };
  const fmt = (n, d = 0) => Number(n || 0).toLocaleString('es-CL', { maximumFractionDigits: d, minimumFractionDigits: 0 });
  const kg = (n) => `${fmt(n, 1)} kg`;

  // ---------- Fechas ----------
  const pad = (n) => String(n).padStart(2, '0');
  const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const mondayOf = (d) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
  const fmtDay = (k, o = { weekday: 'long', day: 'numeric', month: 'long' }) => parseKey(k).toLocaleDateString('es-CL', o);
  const shortDay = (k) => parseKey(k).toLocaleDateString('es-CL', { day: 'numeric', month: 'short' });
  const mins = (ms) => { const m = Math.round(ms / 60000); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${pad(m % 60)} min`; };
  const clock = (s) => `${Math.floor(s / 60)}:${pad(Math.floor(s % 60))}`;
  const clockL = (s) => (s >= 3600 ? `${Math.floor(s / 3600)} h ${pad(Math.floor((s % 3600) / 60))} min` : clock(s));

  // ---------- Estado ----------
  // Las actualizaciones solo agregan campos: lo que ya registraste nunca se borra.
  const DATA_VERSION = 1;
  const defaults = () => ({
    v: DATA_VERSION,
    profile: { name: '', sex: 'm', age: 30, height: 170, weight: 70, activity: 1.55, goal: 'musculo', days: 3, place: 'gym', level: 'nuevo', foodMode: 'simple', rest: 90, onboarded: false },
    custom: { kcal: 0, p: 0, c: 0, f: 0 },
    routines: [], plan: [], sessions: [], active: null,
    body: [], foodLog: [], water: {}, customFoods: [], customEx: [],
    goals: { weight: null, weeks: 0, weeksStart: '' }, achievements: {}, activities: [], wellness: {}, savedRecipes: [],
    exNotes: {}, deleted: {}, meta: { updatedAt: 0, lastSync: 0, owner: null },
  });
  function migrate(p) {
    const d = defaults();
    const out = { ...d, ...p, profile: { ...d.profile, ...(p.profile || {}) }, custom: { ...d.custom, ...(p.custom || {}) }, goals: { ...d.goals, ...(p.goals || {}) }, meta: { ...d.meta, ...(p.meta || {}) } };
    out.v = DATA_VERSION;
    return out;
  }
  function load() {
    let raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) {}
    if (!raw) return defaults();
    try {
      const p = JSON.parse(raw);
      if (!p || typeof p !== 'object') throw new Error('formato');
      if ((p.v || 1) < DATA_VERSION) { try { localStorage.setItem(`${KEY}-respaldo-v${p.v || 1}`, raw); } catch (e) {} }
      return migrate(p);
    } catch (e) {
      try { localStorage.setItem(`${KEY}-ilegible-${Date.now()}`, raw); } catch (er) {}
      return defaults();
    }
  }
  let state = load();
  const P = () => state.profile;
  let onSaved = null;
  function save(opts = {}) {
    if (!opts.silent) state.meta.updatedAt = Date.now();
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { toast('No se pudo guardar: el teléfono no tiene espacio'); }
    if (!opts.silent && onSaved) onSaved();
  }
  const touch = (o) => { o.u = Date.now(); return o; };
  function remove(list, id) { const i = state[list].findIndex((x) => x.id === id); if (i > -1) state[list].splice(i, 1); state.deleted[id] = Date.now(); }

  // ---------- Utilidades de interfaz ----------
  let toastT = null;
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2400); }
  const sheet = $('#sheet');
  let sheetClose = null;
  function openSheet(html, mount) {
    $('#sheet-body').innerHTML = `<div class="grab"></div><button class="sheet-x" type="button" aria-label="Cerrar">×</button>${html}`;
    $('#sheet-body .sheet-x').addEventListener('click', closeSheet);
    if (!sheet.open) sheet.showModal();
    $('#sheet-body').scrollTop = 0;
    if (mount) mount($('#sheet-body'));
  }
  function closeSheet() { if (sheet.open) sheet.close(); }
  sheet.addEventListener('click', (e) => { if (e.target === sheet) closeSheet(); });
  sheet.addEventListener('close', () => { const f = sheetClose; sheetClose = null; if (f) f(); });
  const ICON = {
    check: '<svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
    note: '<svg viewBox="0 0 24 24"><rect x="5" y="4" width="12" height="16" rx="2"/><path d="M8 8h6M8 11.5h6M8 15h3"/><path d="M14.5 19.5l5.2-5.2a1.4 1.4 0 0 0-2-2l-5.2 5.2-.6 2.6z"/></svg>',
    dots: '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/></svg>',
    up: '<svg viewBox="0 0 24 24"><path d="m6 15 6-6 6 6"/></svg>',
    down: '<svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    trash: '<svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
    bowl: '<svg viewBox="0 0 24 24"><path d="M3 11h18a9 9 0 0 1-18 0zM8 8c0-2 2-2 2-4M13 8c0-2 2-2 2-4"/></svg>',
    plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  };

  // ---------- Metas de alimentación ----------
  const ACTIVITY = [[1.2, 'Sedentaria', 'Trabajo sentado, casi sin caminar'], [1.375, 'Ligera', 'Caminas algo o entrenas 1–2 días'], [1.55, 'Moderada', 'Entrenas 3–4 días'], [1.725, 'Alta', 'Entrenas 5–6 días o trabajo físico']];
  function autoTargets() {
    const p = P();
    const bmr = 10 * p.weight + 6.25 * p.height - 5 * p.age + (p.sex === 'f' ? -161 : 5);
    const tdee = bmr * p.activity;
    const adj = { musculo: 1.1, grasa: 0.85, mantener: 1, rendimiento: 1.05 }[p.goal] || 1;
    const floor = p.sex === 'f' ? 1300 : 1600; // nunca bajar de un mínimo razonable
    const kcal = Math.round(Math.max(tdee * adj, floor, bmr) / 10) * 10;
    const pk = { musculo: 1.8, grasa: 2, mantener: 1.6, rendimiento: 1.7 }[p.goal] || 1.6;
    const pr = Math.round(p.weight * pk);
    const fa = Math.round(Math.max(p.weight * 0.8, (kcal * 0.25) / 9));
    const ca = Math.max(0, Math.round((kcal - pr * 4 - fa * 9) / 4));
    return { kcal, p: pr, c: ca, f: fa, bmr: Math.round(bmr), tdee: Math.round(tdee) };
  }
  function targets() {
    const a = autoTargets(), c = state.custom;
    return { kcal: c.kcal || a.kcal, p: c.p || a.p, c: c.c || a.c, f: c.f || a.f, auto: a };
  }
  function portionTargets() {
    const t = targets(), g = P().goal;
    return {
      prot: clamp(Math.round(t.p / 30), 3, 7), carb: clamp(Math.round(t.c / 30), 3, 9),
      verd: g === 'grasa' ? 5 : 4, fruta: g === 'rendimiento' ? 3 : 2, lacteo: g === 'musculo' ? 3 : 2,
      grasa: clamp(Math.round(t.f / 22), 2, 4), extra: 1,
    };
  }

  // ---------- Alimentos ----------
  const allFoods = () => D.FOODS.concat(state.customFoods);
  const foodById = (id) => allFoods().find((f) => f.id === id);
  function foodMacros(f, g) {
    const k = g / 100;
    return { kcal: f.kcal * k, p: f.p * k, c: f.c * k, f: f.f * k, por: { [f.group]: f.per * (g / f.portion) } };
  }
  function recipeMacros(r, mult = 1) {
    const out = { kcal: 0, p: 0, c: 0, f: 0, por: {} };
    r.ing.forEach(([id, g]) => {
      const f = foodById(id); if (!f) return;
      const m = foodMacros(f, g * mult);
      out.kcal += m.kcal; out.p += m.p; out.c += m.c; out.f += m.f;
      Object.entries(m.por).forEach(([k, v]) => { out.por[k] = (out.por[k] || 0) + v; });
    });
    return out;
  }
  const dayFood = (k) => state.foodLog.filter((e) => e.date === k);
  function dayTotals(k) {
    const t = { kcal: 0, p: 0, c: 0, f: 0, por: {} };
    dayFood(k).forEach((e) => {
      t.kcal += e.kcal || 0; t.p += e.p || 0; t.c += e.c || 0; t.f += e.f || 0;
      Object.entries(e.por || {}).forEach(([g, v]) => { t.por[g] = (t.por[g] || 0) + v; });
    });
    return t;
  }
  function mealNow(d = new Date()) {
    const h = d.getHours() + d.getMinutes() / 60;
    if (h < 10.5) return 'desayuno'; if (h < 15.5) return 'almuerzo'; if (h < 17.5) return 'colacion'; if (h < 20.5) return 'once'; return 'cena';
  }
  const mealName = (id) => (D.MEALS.find((m) => m[0] === id) || [id, id])[1];
  const groupName = (id) => (D.GROUPS.find((g) => g[0] === id) || [id, id])[1];
  function addFoodEntry(e) { state.foodLog.push(touch({ id: uid(), ...e })); save(); checkAchievements(); }

  // Sugerencias de comida según lo que te falta hoy
  function suggestions(k = dayKey(), meal = mealNow(), n = 3) {
    const t = targets(), tot = dayTotals(k), simple = P().foodMode === 'simple';
    const pt = portionTargets();
    const remK = t.kcal - tot.kcal, remP = t.p - tot.p;
    const mealsLeft = { desayuno: 4, almuerzo: 3, colacion: 2.5, once: 2, cena: 1 }[meal] || 2;
    const share = Math.max(250, remK / mealsLeft);
    const missing = {};
    Object.entries(pt).forEach(([g, v]) => { if (g !== 'extra') missing[g] = Math.max(0, v - (tot.por[g] || 0)); });
    const pool = D.RECIPES.filter((r) => r.meals.includes(meal));
    const scored = (pool.length >= 3 ? pool : D.RECIPES).map((r) => {
      const m = recipeMacros(r);
      let score, why;
      if (simple) {
        let cover = 0; const got = [];
        Object.entries(m.por).forEach(([g, v]) => { if (missing[g] > 0) { cover += Math.min(v, missing[g]); got.push(groupName(g).toLowerCase()); } });
        score = cover - (m.por.extra || 0);
        why = got.length ? `Suma ${got.slice(0, 3).join(', ')} que te faltan hoy` : 'Equilibrada para este momento del día';
      } else {
        score = -Math.abs(m.kcal - share) / share + Math.min(1, m.p / Math.max(remP, 20)) * 1.2;
        why = remP > 15 ? `Aporta ${fmt(m.p)} g de proteína; te faltan ${fmt(remP)} g` : `${fmt(m.kcal)} kcal, cerca de lo que te queda para ${mealName(meal).toLowerCase()}`;
      }
      if (r.tags.includes(P().goal)) score += 0.3;
      return { r, m, score, why };
    });
    scored.sort((a, b) => b.score - a.score);
    return { list: scored.slice(0, n), done: !simple ? remK < 150 : Object.values(missing).every((v) => v <= 0.25) };
  }

  // ---------- Ejercicios ----------
  const allEx = () => D.EX.concat(state.customEx);
  const exById = (id) => allEx().find((e) => e.id === id) || { id, name: 'Ejercicio', muscle: 'core', type: 'peso', equip: '' };
  const muscleName = (id) => (D.MUSCLES.find((m) => m[0] === id) || [id, id])[1];
  const topReps = (reps) => { const m = String(reps || '').match(/(\d+)\s*$/); return m ? +m[1] : 10; };
  const lowReps = (reps) => { const m = String(reps || '').match(/^(\d+)/); return m ? +m[1] : 8; };
  const e1rm = (w, r) => (w > 0 && r > 0 ? w * (1 + Math.min(r, 15) / 30) : 0);
  const doneSets = (it) => (it.sets || []).filter((s) => s.done && s.t !== 'c');
  // tipo de serie: σ trabajo (por defecto) · C calentamiento · D dropset · F al fallo
  const SET_T = [['', 'σ', 'Serie de trabajo'], ['c', 'C', 'Calentamiento'], ['d', 'D', 'Dropset'], ['f', 'F', 'Al fallo']];
  function itemBest(it) {
    const ex = exById(it.ex), ds = doneSets(it);
    if (!ds.length) return 0;
    if (ex.type === 'peso') return Math.max(...ds.map((s) => e1rm(s.w, s.r)));
    return Math.max(...ds.map((s) => s.r || 0));
  }
  function itemVolume(it) { return doneSets(it).reduce((a, s) => a + (s.w || 0) * (exById(it.ex).type === 'tiempo' ? 0 : s.r || 0), 0); }
  const sessionVolume = (s) => s.items.reduce((a, it) => a + itemVolume(it), 0);
  const sessionSets = (s) => s.items.reduce((a, it) => a + doneSets(it).length, 0);
  const finished = () => state.sessions.filter((s) => s.end).sort((a, b) => a.start - b.start);
  function lastFor(exId, before = Infinity) {
    const ss = finished().filter((s) => s.start < before);
    for (let i = ss.length - 1; i >= 0; i--) {
      const it = ss[i].items.find((x) => x.ex === exId && doneSets(x).length);
      if (it) return { session: ss[i], sets: doneSets(it) };
    }
    return null;
  }
  function bestBefore(exId, before) {
    let b = 0;
    finished().filter((s) => s.start < before).forEach((s) => s.items.forEach((it) => { if (it.ex === exId) b = Math.max(b, itemBest(it)); }));
    return b;
  }
  function setLabel(ex, s) {
    if (ex.type === 'tiempo') return `${fmt(s.r)} min`;
    if (ex.type === 'corporal') return s.w ? `+${fmt(s.w, 1)} × ${fmt(s.r)}` : `${fmt(s.r)} reps`;
    return `${fmt(s.w, 1)} × ${fmt(s.r)}`;
  }
  // Sobrecarga progresiva: qué intentar hoy según la sesión anterior
  function overloadHint(item) {
    const ex = exById(item.ex), last = lastFor(item.ex);
    if (!last) return '';
    const top = topReps(item.reps), low = lowReps(item.reps);
    if (ex.type === 'tiempo') return `Última vez: ${fmt(last.sets.reduce((a, s) => a + (s.r || 0), 0))} min en total`;
    const allTop = last.sets.length >= (item.sets || 1) && last.sets.every((s) => (s.r || 0) >= top);
    if (ex.type === 'corporal') return allTop ? `Llegaste a ${top} en todas: suma 1–2 repeticiones o agrega peso` : `Busca 1 repetición más que la última vez`;
    const w = Math.max(...last.sets.map((s) => s.w || 0));
    const step = ex.equip === 'mancuernas' ? 2 : 2.5;
    if (allTop) return `Lograste ${top} en todas: prueba con ${kg(w + step)}`;
    if (last.sets.some((s) => (s.r || 0) < low)) return `Mantén ${kg(w)} hasta llegar a ${low} reps en todas`;
    return `Repite ${kg(w)} y busca más repeticiones`;
  }

  // Rutinas desde plantilla, ajustadas al objetivo y nivel
  function suggestTemplate() {
    const p = P();
    if (p.place === 'casa') return 'casa';
    if (p.days <= 2) return 'full';
    if (p.days === 3) return p.level === 'nuevo' ? 'full' : 'ppl';
    if (p.days === 4) return 'torso-pierna';
    return 'ppl';
  }
  function buildFromTemplate(tplId) {
    const tpl = D.TEMPLATES.find((t) => t.id === tplId);
    const sch = D.SCHEMES[P().goal] || D.SCHEMES.mantener;
    const ids = [];
    tpl.routines.forEach(([name, items]) => {
      const r = touch({ id: uid(), name, items: items.map(([ex, role]) => {
        let [sets, reps, rest] = sch[role];
        if (P().level === 'nuevo' && role === 'c') sets = Math.max(3, sets - 1);
        if (exById(ex).type === 'tiempo') reps = '10';
        if (ex === 'plancha') reps = '30-45';
        return { ex, sets, reps, rest };
      }) });
      state.routines.push(r); ids.push(r.id);
    });
    if (P().goal === 'grasa' && tpl.place === 'gym') {
      state.routines.filter((r) => ids.includes(r.id)).forEach((r) => r.items.push({ ex: 'caminadora', sets: 1, reps: '15', rest: 0 }));
    }
    state.plan = ids;
    save();
    return ids;
  }
  function nextRoutine() {
    const plan = state.plan.map((id) => state.routines.find((r) => r.id === id)).filter(Boolean);
    const list = plan.length ? plan : state.routines;
    if (!list.length) return null;
    const ss = finished();
    for (let i = ss.length - 1; i >= 0; i--) {
      const idx = list.findIndex((r) => r.id === ss[i].routine);
      if (idx > -1) return list[(idx + 1) % list.length];
    }
    return list[0];
  }

  // ---------- Navegación ----------
  const TITLES = { home: 'Hoy', train: 'Entreno', food: 'Comida', progress: 'Progreso', community: 'Comunidad', settings: 'Perfil' };
  let tab = 'home';
  function go(t) {
    if (t !== 'settings' && window.PfPanel) PfPanel.left();
    tab = t;
    $$('.tab').forEach((s) => s.classList.toggle('active', s.id === `tab-${t}`));
    $$('#tabbar button').forEach((b) => b.classList.toggle('on', b.dataset.tab === t));
    $('#title').textContent = TITLES[t];
    $('#btn-settings').classList.toggle('on', t === 'settings');
    render(); renderMe();
    window.scrollTo(0, 0);
  }
  $('#tabbar').addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b) go(b.dataset.tab); });
  // la burbuja abre la cinta con los títulos; cada uno abre su ventana
  PfPanel.init({
    btn: $('#btn-settings'), root: $('#tab-settings'),
    prepare: () => { if (!$('#tab-settings .pf-page')) renderSettings(); },
    header: () => { const ph = P().photo, nm = (P().name || (profile && profile.display_name) || (user && user.name) || '').trim(); return `<div class="pfp-me"><span class="pf-av ${ph ? 'has-img' : ''}" ${ph ? `style="background-image:url('${ph}')"` : ''}>${ph ? '' : esc(meIni() || '·')}</span><div><b>${esc(nm || 'Tu perfil')}</b><span>${user ? esc(user.email) : 'Sin cuenta · tus datos están solo en este teléfono'}</span></div></div>`; },
    currentTab: () => tab,
    showPage: (title) => { if (tab !== 'settings') go('settings'); else renderSettings(); $('#title').textContent = title; $('#btn-settings').classList.add('on'); },
    leave: (prev) => go(prev && prev !== 'settings' ? prev : 'home'),
  });
  function render() {
    ({ home: renderHome, train: renderTrain, food: renderFood, progress: renderProgress, community: renderCommunity, settings: renderSettings })[tab]();
  }

  // ---------- Piezas visuales ----------
  function ring(val, max, label, unit) {
    const r = 48, c = 2 * Math.PI * r, frac = max ? Math.min(1, val / max) : 0;
    return `<div class="ring"><svg viewBox="0 0 112 112"><circle class="bgc" cx="56" cy="56" r="${r}"/><circle class="fg ${val > max * 1.08 ? 'over' : ''}" cx="56" cy="56" r="${r}" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - frac)}"/></svg>
      <div class="mid"><b class="num">${fmt(Math.max(0, max - val))}</b><span>${val > max ? `${unit} sobre la meta` : `${unit} ${label}`}</span></div></div>`;
  }
  function mbar(name, val, max, color) {
    return `<div class="mbar"><div class="top-l"><span>${name}</span><span class="num">${fmt(val)} / ${fmt(max)} g</span></div><div class="bar"><i style="width:${max ? Math.min(100, (val / max) * 100) : 0}%;background:${color}"></i></div></div>`;
  }
  function dots(have, need, extra) {
    const n = Math.max(need, Math.ceil(have));
    let h = '';
    for (let i = 0; i < n; i++) {
      const v = have - i;
      const cls = i >= need ? (v > 0 ? 'on over' : '') : v >= 0.75 ? 'on' : v >= 0.25 ? 'half' : '';
      h += `<i class="${cls}"></i>`;
    }
    return `<div class="dots" aria-label="${fmt(have, 1)} de ${need}${extra ? ' máximo' : ''}">${h}</div>`;
  }
  function foodSummary(k, compact) {
    const tot = dayTotals(k);
    if (P().foodMode === 'macros') {
      const t = targets();
      return `<div class="ring-row">${ring(tot.kcal, t.kcal, 'por comer', 'kcal')}<div class="macros">
        ${mbar('Proteína', tot.p, t.p, 'var(--p)')}${mbar('Carbohidratos', tot.c, t.c, 'var(--c)')}${mbar('Grasas', tot.f, t.f, 'var(--f)')}</div></div>`;
    }
    const pt = portionTargets();
    return `<div class="portions">${D.GROUPS.filter(([g]) => !compact || g !== 'extra').map(([g, name, ex]) => `<div class="prow"><div class="nm">${name}<small>${g === 'extra' ? `máximo ${pt.extra} al día` : ex}</small></div><div style="display:flex;gap:8px;align-items:center">${dots(tot.por[g] || 0, pt[g], g === 'extra')}${compact ? '' : `<button class="plus" data-quick="${g}" aria-label="Sumar una porción de ${name}">+</button>`}</div></div>`).join('')}</div>`;
  }
  function waterRow(k) {
    const w = state.water[k] || 0;
    return `<div class="water"><div><b>Agua</b> <span class="muted small">${w} de 8 vasos</span><div class="glasses" style="margin-top:6px">${Array.from({ length: Math.max(8, w) }, (_, i) => `<i class="${i < w ? 'on' : ''}"></i>`).join('')}</div></div>
      <div style="display:flex;gap:6px"><button class="plus" data-water="-1" aria-label="Quitar un vaso">−</button><button class="plus" data-water="1" aria-label="Sumar un vaso">+</button></div></div>`;
  }
  function bindWater(root, k, after) {
    $$('[data-water]', root).forEach((b) => b.addEventListener('click', () => { state.water[k] = Math.max(0, (state.water[k] || 0) + Number(b.dataset.water)); state.meta.waterU = Date.now(); save(); after(); }));
  }
  function bindQuick(root, k, after) {
    $$('[data-quick]', root).forEach((b) => b.addEventListener('click', () => {
      const g = b.dataset.quick, meal = k === dayKey() ? mealNow() : 'almuerzo';
      addFoodEntry({ date: k, meal, name: `Porción de ${groupName(g).toLowerCase()}`, kcal: 0, p: 0, c: 0, f: 0, por: { [g]: 1 }, quick: g });
      toast(`+1 ${groupName(g).toLowerCase()} en ${mealName(meal).toLowerCase()}`); after();
    }));
  }
  function sugCard(s) {
    return `<button class="sug" data-recipe="${s.r.id}"><span class="glyph">${ICON.bowl}</span><span class="grow"><b>${esc(s.r.name)}</b><span>${fmt(s.m.kcal)} kcal · ${fmt(s.m.p)} g proteína · ${s.r.min} min</span><span class="why">${esc(s.why)}</span></span></button>`;
  }

  // =====================================================================
  // ---------- Hoy ----------
  // =====================================================================
  function weekDots() {
    const mon = mondayOf(new Date()), today = dayKey();
    const trained = new Set(finished().map((s) => s.date).concat(actDates()));
    return `<div class="week">${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d, i) => { const k = dayKey(addDays(mon, i)); return `<div><i class="${trained.has(k) ? 'done' : ''} ${k === today ? 'today' : ''}">${trained.has(k) ? ICON.check : ''}</i>${d}</div>`; }).join('')}</div>`;
  }
  // botón (i): la explicación vive aquí y no en la pantalla
  const INFO = {
    semana: ['Entrenamiento semanal', 'Cuenta los días distintos en que entrenaste esta semana (de lunes a domingo), en el gym o haciendo un deporte. La meta son los días por semana que elegiste en tu perfil.'],
    rutinas: ['Mis rutinas', 'Toca "Empezar" en la rutina que quieras hacer. La que tiene el botón destacado es la siguiente de tu plan semanal, que va rotando entre tus rutinas.'],
    comida: ['Alimentación', 'El resumen de lo que llevas hoy frente a tu meta. Si usas macros: calorías por comer y gramos de proteína, carbohidratos y grasas. Si usas porciones: cada punto es una porción. El modo se cambia en tu perfil.'],
    calendario: ['Calendario del mes', 'Cada día con entrenamiento aparece marcado: verde para gym, borde para deporte. El número de arriba compara tus días activos con lo que corresponde a tu meta semanal en este mes.'],
    dias: ['Días activos', 'Días del mes en que entrenaste en el gym o hiciste un deporte, frente a los que te propusiste (tu meta semanal llevada al mes).'],
    sesiones: ['Sesiones', 'Entrenamientos de gym terminados en el mes. La flecha compara con el mes anterior completo.'],
    volumen: ['Volumen', 'Todo el peso que moviste: kilos × repeticiones de cada serie, sumado. Sirve para ver si estás entrenando más o menos que el mes anterior; no mide fuerza por sí solo.'],
    records: ['Récords', 'Veces que superaste tu mejor marca estimada (1RM) en un ejercicio durante el mes.'],
    rutinas: ['Mis rutinas', 'Elige una rutina y mira cómo cambia cada vez que la haces: Series (cuántas series terminaste), Kilos (volumen: peso × repeticiones de todas las series de trabajo) o Duración (cuánto te tomó la rutina, de principio a fin).'],
    avance: ['Tu avance', 'Ejercicios: tu fuerza estimada (1RM, el máximo que podrías levantar una vez) en cada sesión, calculada con tu mejor serie. Peso corporal: tu tendencia; lo ideal es pesarte una vez por semana a la misma hora.'],
    logros: ['Logros', 'Se desbloquean solos al cumplir hitos: sesiones, semanas seguidas cumpliendo tu meta, récords, deportes y más.'],
  };
  const ib = (k) => `<button class="ib" data-info="${k}" aria-label="Qué es ${INFO[k][0]}">i</button>`;
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-info]'); if (!b) return; e.stopPropagation(); const [t, d] = INFO[b.dataset.info]; openSheet(`<div class="sheet-head"><h2>${esc(t)}</h2></div><p class="info-p">${esc(d)}</p><button class="btn block" data-close-sheet style="margin-top:14px">Entendido</button>`, (r) => { $('[data-close-sheet]', r).addEventListener('click', closeSheet); }); });
  // filas compactas de rutina: en Hoy para empezar, en Entreno para gestionar
  function routineRows(mode) {
    const nr = nextRoutine();
    return state.routines.map((r) => `<div class="rrow ${nr && nr.id === r.id ? 'is-next' : ''}">
      <div class="grow" ${mode === 'manage' ? `data-rmenu="${r.id}" role="button" tabindex="0"` : ''}><b>${esc(r.name)}</b><span>${r.items.length} ejercicios${state.plan.includes(r.id) ? '' : mode === 'manage' ? ' · fuera del plan' : ''}</span></div>
      ${mode === 'manage' ? `<button class="ic-btn" data-rmenu="${r.id}" aria-label="Opciones de ${esc(r.name)}">${ICON.dots}</button>` : ''}
      <button class="btn sm ${nr && nr.id === r.id ? 'primary' : ''}" data-rstart="${r.id}">Empezar</button></div>`).join('');
  }
  // Hoy: tus rutinas en tarjetas de dos columnas
  function routineCards() {
    const nr = nextRoutine();
    return state.routines.map((r) => {
      const mus = [...new Set(r.items.map((it) => exById(it.ex).muscle).filter((m) => m && m !== 'cardio'))].slice(0, 3).map(muscleName).join(' · ');
      return `<div class="rcard ${nr && nr.id === r.id ? 'is-next' : ''}"><b>${esc(r.name)}</b><span>${r.items.length} ${r.items.length === 1 ? 'ejercicio' : 'ejercicios'}</span>${mus ? `<small>${esc(mus)}</small>` : ''}
        <button class="btn sm ${nr && nr.id === r.id ? 'primary' : ''}" data-rstart="${r.id}">Empezar</button></div>`;
    }).join('');
  }
  function bindRoutineRows(root) {
    $$('[data-rstart]', root).forEach((b) => b.addEventListener('click', () => (state.active ? showSession() : startSession(state.routines.find((r) => r.id === b.dataset.rstart)))));
    $$('[data-rmenu]', root).forEach((b) => b.addEventListener('click', () => routineMenu(b.dataset.rmenu)));
  }
  function renderHome() {
    const k = dayKey(), p = P();
    const mon = dayKey(mondayOf(new Date()));
    const weekCount = new Set(finished().map((s) => s.date).concat(actDates()).filter((d) => d >= mon)).size;
    const trainedToday = finished().some((s) => s.date === k) || actDates().includes(k);
    const first = (p.name || '').trim().split(/\s+/)[0];
    $('#tab-home').innerHTML = `
      <div class="greet"><h1>¡Hola${first ? `, ${esc(first)}` : ''}!</h1><p>${cap(fmtDay(k))}</p></div>
      ${state.active ? `<button class="active-banner" id="h-resume"><span class="pulse"></span><span><b>${esc(state.active.name)} en curso</b>Toca para volver a tu sesión</span></button>` : ''}
      <div class="card weekc">${ib('semana')}<span class="tile-l">Entrenamiento semanal</span><b class="big-n num">${weekCount}<small>/${p.days}</small></b>${weekDots()}
        ${weekCount >= p.days ? '<p class="wk-msg">¡Cumpliste tu meta de la semana! 💪</p>' : trainedToday ? '<p class="wk-msg">Hoy ya entrenaste. ¡Bien hecho!</p>' : ''}</div>
      <div class="sec"><h3>Mis rutinas ${ib('rutinas')}</h3>${state.routines.length ? '<button class="link" data-goto="train">Gestionar</button>' : ''}</div>
      ${state.routines.length ? `<div class="rgrid">${routineCards()}</div><button class="link free" id="h-free">o haz un entreno libre</button>`
        : '<div class="card"><p class="empty" style="padding:4px 0 12px">Todavía no tienes rutinas. Elige una plantilla o deja que Sigma te sugiera una según tu objetivo.</p><button class="btn primary block" id="h-plan">Crear mi rutina</button></div>'}
      <div class="sec"><h3>Alimentación ${ib('comida')}</h3></div>
      <div class="card" id="h-food">${foodSummary(k, true)}<div style="margin-top:14px">${waterRow(k)}</div>
        <button class="btn food block" id="h-addfood" style="margin-top:14px">+ Agregar comida</button></div>`;
    const rs = $('#h-resume'); if (rs) rs.addEventListener('click', showSession);
    const pl = $('#h-plan'); if (pl) pl.addEventListener('click', () => openNewRoutine());
    const fr = $('#h-free'); if (fr) fr.addEventListener('click', () => (state.active ? showSession() : startSession(null)));
    $$('[data-goto]', $('#tab-home')).forEach((b) => b.addEventListener('click', () => go(b.dataset.goto)));
    $('#h-addfood').addEventListener('click', () => openAddFood(mealNow(), k));
    bindRoutineRows($('#tab-home'));
    bindWater($('#tab-home'), k, renderHome);
  }

  // =====================================================================
  // ---------- Entreno ----------
  // =====================================================================
  let histFilter = 'all', xpQ = '', xpG = '';
  // sugerir un ejercicio que falta: queda guardado y le llega un aviso al administrador
  function openSuggest() {
    openSheet(`<div class="sheet-head"><h2>Sugerir un ejercicio</h2></div>
      <label class="field"><span>Nombre del ejercicio</span><input id="sg-name" maxlength="80" placeholder="Ej.: remo Gironda"></label>
      <label class="field"><span>Zona</span><select id="sg-mus" class="select">${D.MUSCLES.map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}</select></label>
      <label class="field"><span>Comentario (opcional)</span><textarea id="sg-note" maxlength="300" placeholder="Máquina que usas, cómo se hace…"></textarea></label>
      <button class="btn primary block" id="sg-ok">Enviar sugerencia</button>`, (b) => {
      $('#sg-ok', b).addEventListener('click', async () => {
        const name = $('#sg-name', b).value.trim(); if (name.length < 3) { toast('Escribe el nombre del ejercicio'); return; }
        const btn = $('#sg-ok', b); btn.disabled = true;
        try { if (!api || !api.suggestExercise) throw new Error('Sin conexión'); await api.suggestExercise(name, $('#sg-mus', b).value, $('#sg-note', b).value.trim()); closeSheet(); toast('¡Gracias! Recibimos tu sugerencia'); }
        catch (e) { btn.disabled = false; toast(errText(e)); }
      });
    });
  }
  function renderTrain() {
    const ss = finished().map((x) => ({ t: 'gym', d: x.date, at: x.start, x }));
    const as = state.activities.map((x) => ({ t: 'act', d: x.date, at: x.start || 0, x }));
    const all = ss.concat(as).filter((h) => histFilter === 'all' || h.t === histFilter).sort((a, b) => b.d.localeCompare(a.d) || b.at - a.at);
    $('#tab-train').innerHTML = `
      ${state.active ? `<button class="active-banner" id="t-resume"><span class="pulse"></span><span><b>${esc(state.active.name)} en curso</b>Toca para volver a tu sesión</span></button>` : ''}
      <div class="big-acts"><button class="bigact" id="t-new"><b>+ Nueva rutina</b><span>Crear, plantilla o sugerida</span></button><button class="bigact" id="t-act"><b>+ Registrar actividad</b><span>Deporte, GPS o reloj</span></button></div>
      <div class="sec"><h3>Mis rutinas</h3><button class="link" id="t-free">Entreno libre</button></div>
      ${state.routines.length ? `<div class="card list rlist">${routineRows('manage')}</div><p class="note">Toca una rutina para editarla, duplicarla o sacarla del plan semanal.</p>` : '<p class="empty">Todavía no tienes rutinas. Toca "+ Nueva rutina" para crear la primera.</p>'}
      <div class="sec"><h3>Historial</h3><span class="small muted">${ss.length + as.length} registros</span></div>
      <div class="seg" id="t-hf">${[['all', 'Todo'], ['gym', 'Gym'], ['act', 'Deportes']].map(([v, n]) => `<button data-v="${v}" class="${histFilter === v ? 'on' : ''}">${n}</button>`).join('')}</div>
      <div class="card list" style="margin-top:10px">${all.length ? all.slice(0, 30).map((h) => h.t === 'act' ? activityRow(h.x) : swipeRow('sessions', h.x.id, `<div class="list-row tap" data-sess="${h.x.id}"><span class="act-thumb emo">🏋️</span><div class="grow"><b>${esc(h.x.name)}${(h.x.prs || []).length ? `<span class="pr-badge">${h.x.prs.length} récord${h.x.prs.length > 1 ? 's' : ''}</span>` : ''}</b><span>${fmtDay(h.x.date, { weekday: 'short', day: 'numeric', month: 'short' })} · ${mins(h.x.end - h.x.start)} · ${sessionSets(h.x)} series</span></div><div class="end num">${fmt(sessionVolume(h.x))} kg</div></div>`)).join('') : '<p class="empty">Tus entrenamientos y deportes terminados aparecerán aquí.</p>'}</div>
      ${all.length ? '<p class="note">Toca un registro para ver el detalle, o deslízalo hacia la izquierda para eliminarlo.</p>' : ''}
      <div class="sec"><h3>Explorar ejercicios</h3><span class="small muted">${D.EX.length} ejercicios</span></div>
      <input class="search" id="xp-q" placeholder="Buscar ejercicio" value="${esc(xpQ)}" autocomplete="off">
      <div class="chips xp-chips" id="xp-g">${[['', 'Todos']].concat(D.MUSCLES).map(([v, n]) => `<button data-v="${v}" class="chip ${xpG === v ? 'on' : ''}">${n}</button>`).join('')}</div>
      <div class="card list" id="xp-list" style="margin-top:10px"></div>
      <div class="xp-miss"><b>¿Falta algún ejercicio?</b><span>Cuéntanos cuál y lo agregamos.</span><button class="btn sm" id="xp-suggest">Sugerir un ejercicio</button></div>`;
    const rs = $('#t-resume'); if (rs) rs.addEventListener('click', showSession);
    $('#t-new').addEventListener('click', openNewRoutine);
    $('#t-act').addEventListener('click', openNewActivity);
    $('#t-free').addEventListener('click', () => (state.active ? showSession() : startSession(null)));
    const xpRender = () => {
      const q = xpQ.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const items = D.EX.filter((e) => (!xpG || e.muscle === xpG) && (!q || e.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(q)));
      $('#xp-list').innerHTML = items.length ? items.map((e) => `<div class="list-row tap" data-exinfo="${e.id}">${thumbHtml(e.id)}<div class="grow"><b>${esc(e.name)}</b><span>${muscleName(e.muscle)} · ${esc(e.equip)}</span></div></div>`).join('') : '<p class="empty">No encontramos ese ejercicio. Sugiérelo abajo y lo agregamos.</p>';
    };
    xpRender();
    $('#xp-q').addEventListener('input', (e) => { xpQ = e.target.value; xpRender(); });
    $('#xp-g').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (!b) return; xpG = b.dataset.v; $$('#xp-g button').forEach((x) => x.classList.toggle('on', x === b)); xpRender(); });
    $('#xp-suggest').addEventListener('click', openSuggest);
    $('#t-hf').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (!b) return; histFilter = b.dataset.v; renderTrain(); });
    bindRoutineRows($('#tab-train'));
    $$('[data-act]', $('#tab-train')).forEach((x) => x.addEventListener('click', () => openActivity(x.dataset.act)));
    $$('[data-sess]').forEach((b) => b.addEventListener('click', () => openSessionDetail(b.dataset.sess)));
  }
  function openNewRoutine() {
    openSheet(`<div class="sheet-head"><h2>Nueva rutina</h2></div><div class="opt-list">
      <button class="opt" id="nr-sug"><b>Sugerida para ti</b><span>Sigma arma un plan según tu objetivo, días y nivel</span></button>
      <button class="opt" id="nr-tpl"><b>Desde una plantilla</b><span>Full body, torso-pierna, empuje-tirón-pierna…</span></button>
      <button class="opt" id="nr-own"><b>Crear la mía</b><span>Eliges cada ejercicio, series y repeticiones</span></button></div>`, (b) => {
      $('#nr-sug', b).addEventListener('click', () => suggestPlan());
      $('#nr-tpl', b).addEventListener('click', () => openPlanPicker());
      $('#nr-own', b).addEventListener('click', () => { closeSheet(); editRoutine(null); });
    });
  }
  function openNewActivity() {
    openSheet(`<div class="sheet-head"><h2>Registrar actividad</h2></div><div class="opt-list">
      <button class="opt" id="na-add"><b>Anotar un deporte</b><span>Fútbol, tenis, trote, bici… con su duración</span></button>
      <button class="opt" id="na-gps"><b>Salir con GPS</b><span>Registra tu ruta en vivo mientras trotas, caminas o pedaleas</span></button>
      <button class="opt" id="na-imp"><b>Importar del reloj</b><span>Archivo GPX o TCX de Apple Watch, Garmin o Strava</span></button></div>`, (b) => {
      $('#na-add', b).addEventListener('click', () => { closeSheet(); openActivityForm(); });
      $('#na-gps', b).addEventListener('click', () => { closeSheet(); startTracking(); });
      $('#na-imp', b).addEventListener('click', openImportHelp);
    });
  }
  function suggestPlan() {
    const id = suggestTemplate(), tpl = D.TEMPLATES.find((t) => t.id === id), g = D.GOALS.find((x) => x[0] === P().goal);
    const sch = D.SCHEMES[P().goal];
    openSheet(`<div class="sheet-head"><h2>Tu plan sugerido</h2></div>
      <p class="muted small">Según tu objetivo (${esc(g[1].toLowerCase())}), ${P().days} días por semana${P().place === 'casa' ? ' en casa' : ' en el gym'} y nivel ${esc(P().level)}.</p>
      <div class="card flat"><h3>${esc(tpl.name)}</h3><p class="muted small" style="margin-top:4px">${esc(tpl.desc)}</p>
      <p class="small" style="margin-top:10px">Ejercicios principales: <b>${sch.c[0]} series de ${sch.c[1]}</b>, descanso ${sch.c[2]} s.<br>Accesorios: <b>${sch.a[0]} series de ${sch.a[1]}</b>, descanso ${sch.a[2]} s.</p>
      ${tpl.routines.map(([n, its]) => `<p class="small" style="margin-top:8px"><b>${esc(n)}:</b> <span class="muted">${its.map(([e]) => esc(exById(e).name)).join(', ')}</span></p>`).join('')}</div>
      ${P().goal === 'grasa' && tpl.place === 'gym' ? '<p class="note">Se agregan 15 minutos de caminadora al final de cada rutina.</p>' : ''}
      <button class="btn primary block" id="sp-ok" style="margin-top:12px">Usar este plan</button>
      <button class="btn block" id="sp-other" style="margin-top:8px">Ver otras plantillas</button>`, (b) => {
      $('#sp-ok', b).addEventListener('click', () => { buildFromTemplate(id); closeSheet(); toast('Plan creado: ya puedes empezar'); render(); });
      $('#sp-other', b).addEventListener('click', () => openPlanPicker());
    });
  }
  function openPlanPicker() {
    openSheet(`<div class="sheet-head"><h2>Plantillas</h2></div><p class="muted small">Las series y repeticiones se ajustan a tu objetivo. Después puedes editar todo.</p>
      ${D.TEMPLATES.map((t) => `<button class="card tpl" data-tpl="${t.id}"><h3>${esc(t.name)}</h3><p>${esc(t.desc)}</p><span class="tag">${t.routines.length} rutinas · ${t.days.join(' o ')} días${t.id === suggestTemplate() ? ' · recomendada para ti' : ''}</span></button>`).join('')}
      <button class="btn block" id="pp-own">Crear mi propia rutina</button>`, (b) => {
      $$('[data-tpl]', b).forEach((x) => x.addEventListener('click', () => {
        if (state.plan.length && !confirm('Tus rutinas actuales se mantienen; el plan nuevo pasa a ser el que sigue la pantalla Hoy. ¿Continuar?')) return;
        buildFromTemplate(x.dataset.tpl); closeSheet(); toast('Rutinas creadas'); go('train');
      }));
      $('#pp-own', b).addEventListener('click', () => editRoutine(null));
    });
  }
  function routineMenu(id) {
    const r = state.routines.find((x) => x.id === id);
    openSheet(`<div class="sheet-head"><h2>${esc(r.name)}</h2></div><div class="opt-list">
      <button class="opt" id="rm-edit"><b>Editar</b><span>Ejercicios, series, repeticiones y descanso</span></button>
      <button class="opt" id="rm-dup"><b>Duplicar</b><span>Crea una copia para variarla</span></button>
      <button class="opt" id="rm-plan"><b>${state.plan.includes(id) ? 'Quitar del plan semanal' : 'Agregar al plan semanal'}</b><span>El plan decide qué rutina toca en Hoy</span></button>
      <button class="opt" id="rm-del"><b style="color:var(--danger)">Eliminar</b><span>Tu historial de sesiones se conserva</span></button></div>`, (b) => {
      $('#rm-edit', b).addEventListener('click', () => editRoutine(id));
      $('#rm-dup', b).addEventListener('click', () => { const c = touch({ ...JSON.parse(JSON.stringify(r)), id: uid(), name: `${r.name} (copia)` }); state.routines.push(c); save(); closeSheet(); renderTrain(); });
      $('#rm-plan', b).addEventListener('click', () => { state.plan = state.plan.includes(id) ? state.plan.filter((x) => x !== id) : state.plan.concat(id); save(); closeSheet(); render(); });
      $('#rm-del', b).addEventListener('click', () => { if (!confirm(`¿Eliminar "${r.name}"?`)) return; remove('routines', id); state.plan = state.plan.filter((x) => x !== id); save(); closeSheet(); renderTrain(); });
    });
  }

  // Editor de rutinas
  let draft = null;
  function editRoutine(id) {
    const r = id && state.routines.find((x) => x.id === id);
    draft = r ? JSON.parse(JSON.stringify(r)) : { id: null, name: '', items: [] };
    renderEditor();
  }
  function renderEditor() {
    openSheet(`<div class="sheet-head"><h2>${draft.id ? 'Editar rutina' : 'Nueva rutina'}</h2></div>
      <label class="field"><span>Nombre</span><input id="re-name" value="${esc(draft.name)}" placeholder="Ej: Pecho y espalda" maxlength="40"></label>
      <div id="re-items">${draft.items.map((it, i) => { const ex = exById(it.ex); return `<div class="card flat" style="padding:12px;margin:8px 0"><div class="r-head" style="display:flex;align-items:center;gap:8px"><span data-exinfo="${it.ex}">${thumbHtml(it.ex, 'ex-thumb sm')}</span><b style="flex:1;font-size:15px">${esc(ex.name)}</b>
        <button class="ic-btn" data-mv="${i}:-1" aria-label="Subir" ${i === 0 ? 'disabled' : ''}>${ICON.up}</button><button class="ic-btn" data-mv="${i}:1" aria-label="Bajar" ${i === draft.items.length - 1 ? 'disabled' : ''}>${ICON.down}</button><button class="ic-btn" data-rm="${i}" aria-label="Quitar">${ICON.x}</button></div>
        <div class="three" style="margin-top:6px"><label class="field" style="margin:0"><span>Series</span><input inputmode="numeric" data-f="sets" data-i="${i}" value="${it.sets}"></label>
        <label class="field" style="margin:0"><span>${ex.type === 'tiempo' ? 'Minutos' : 'Reps'}</span><input data-f="reps" data-i="${i}" value="${esc(it.reps)}"></label>
        <label class="field" style="margin:0"><span>Descanso (s)</span><input inputmode="numeric" data-f="rest" data-i="${i}" value="${it.rest}"></label></div></div>`; }).join('') || '<p class="empty">Agrega ejercicios para armar tu rutina.</p>'}</div>
      <button class="btn block" id="re-add" style="margin-top:6px">+ Agregar ejercicio</button>
      <p class="small" id="re-msg" style="color:var(--danger);min-height:18px;margin:8px 2px 0"></p>
      <button class="btn primary block" id="re-save">Guardar rutina</button>`, (b) => {
      $('#re-name', b).addEventListener('input', (e) => { draft.name = e.target.value; });
      $$('[data-f]', b).forEach((x) => x.addEventListener('input', () => { const it = draft.items[+x.dataset.i]; it[x.dataset.f] = x.dataset.f === 'reps' ? x.value.trim() : Math.max(0, parseInt(x.value, 10) || 0); }));
      $$('[data-mv]', b).forEach((x) => x.addEventListener('click', () => { const [i, d] = x.dataset.mv.split(':').map(Number); const a = draft.items; [a[i], a[i + d]] = [a[i + d], a[i]]; renderEditor(); }));
      $$('[data-rm]', b).forEach((x) => x.addEventListener('click', () => { draft.items.splice(+x.dataset.rm, 1); renderEditor(); }));
      $('#re-add', b).addEventListener('click', () => pickExercise((exId) => { const sch = (D.SCHEMES[P().goal] || D.SCHEMES.mantener).a; draft.items.push({ ex: exId, sets: sch[0], reps: exById(exId).type === 'tiempo' ? '10' : sch[1], rest: sch[2] }); renderEditor(); }, renderEditor));
      $('#re-save', b).addEventListener('click', () => {
        if (!draft.name.trim()) { $('#re-msg').textContent = 'Ponle un nombre a la rutina'; $('#re-name').focus(); return; }
        if (!draft.items.length) { $('#re-msg').textContent = 'Agrega al menos un ejercicio'; return; }
        draft.items.forEach((it) => { it.sets = Math.max(1, it.sets || 1); it.reps = it.reps || '10'; });
        draft.name = draft.name.trim();
        if (draft.id) { const i = state.routines.findIndex((x) => x.id === draft.id); state.routines[i] = touch(draft); }
        else { draft.id = uid(); state.routines.push(touch(draft)); if (!state.plan.length || state.plan.length === state.routines.length - 1) state.plan.push(draft.id); }
        save(); closeSheet(); toast('Rutina guardada'); render();
      });
    });
  }
  // Selector de ejercicios (biblioteca + propios)
  function pickExercise(onPick, onBack) {
    let q = '', mus = '';
    openSheet(`<div class="sheet-head">${onBack ? `<button class="ic-btn" id="px-back" aria-label="Volver">‹</button>` : ''}<h2>Elegir ejercicio</h2></div>
      <input class="search" id="px-q" type="search" placeholder="Buscar ejercicio" autocomplete="off">
      <div class="chips" id="px-m"><button class="chip on" data-m="">Todos</button>${D.MUSCLES.map(([id, n]) => `<button class="chip" data-m="${id}">${n}</button>`).join('')}</div>
      <div id="px-list"></div>`, (b) => {
      const list = () => {
        const nq = q.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
        const items = allEx().filter((e) => (!mus || e.muscle === mus) && (!nq || e.name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').includes(nq)));
        $('#px-list', b).innerHTML = items.map((e) => `<div class="list-row tap" data-ex="${e.id}"><span data-exinfo="${e.id}">${thumbHtml(e.id)}</span><div class="grow"><b>${esc(e.name)}</b><span>${muscleName(e.muscle)} · ${esc(e.equip || 'propio')}</span></div><span class="end">${ICON.plus}</span></div>`).join('')
          + (q.trim() ? `<button class="btn block" id="px-new" style="margin-top:10px">Crear "${esc(q.trim())}"</button>` : '');
        $$('[data-ex]', b).forEach((x) => x.addEventListener('click', () => onPick(x.dataset.ex)));
        const nb = $('#px-new', b); if (nb) nb.addEventListener('click', () => createExercise(q.trim(), mus, onPick));
      };
      $('#px-q', b).addEventListener('input', (e) => { q = e.target.value; list(); });
      $('#px-m', b).addEventListener('click', (e) => { const c = e.target.closest('[data-m]'); if (!c) return; mus = c.dataset.m; $$('#px-m .chip', b).forEach((x) => x.classList.toggle('on', x === c)); list(); });
      const bk = $('#px-back', b); if (bk) bk.addEventListener('click', onBack);
      list();
    });
  }
  function createExercise(name, mus, onPick) {
    openSheet(`<div class="sheet-head"><h2>Ejercicio nuevo</h2></div>
      <label class="field"><span>Nombre</span><input id="ce-n" value="${esc(name)}" maxlength="50"></label>
      <label class="field"><span>Grupo muscular</span><select id="ce-m">${D.MUSCLES.map(([id, n]) => `<option value="${id}" ${id === mus ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <label class="field"><span>Cómo se registra</span><select id="ce-t"><option value="peso">Peso y repeticiones</option><option value="corporal">Repeticiones (peso corporal)</option><option value="tiempo">Minutos</option></select></label>
      <button class="btn primary block" id="ce-ok">Crear y agregar</button>`, (b) => {
      $('#ce-ok', b).addEventListener('click', () => {
        const n = $('#ce-n', b).value.trim(); if (!n) { $('#ce-n', b).focus(); return; }
        const ex = touch({ id: `c-${uid()}`, name: n, muscle: $('#ce-m', b).value, equip: 'propio', type: $('#ce-t', b).value });
        state.customEx.push(ex); save(); onPick(ex.id);
      });
    });
  }

  // ---------- Sesión en curso ----------
  let clockT = null, restT = null, restEnd = 0, restTotal = 0;
  function startSession(routine) {
    if (state.active) { showSession(); return; }
    const items = routine ? routine.items.map((it) => ({ ex: it.ex, reps: it.reps, rest: it.rest, sets: Array.from({ length: it.sets || 3 }, () => ({ w: '', r: '', done: false })) })) : [];
    state.active = { id: uid(), routine: routine ? routine.id : null, name: routine ? routine.name : 'Entreno libre', date: dayKey(), start: Date.now(), items };
    save(); showSession();
    if (!routine) setTimeout(() => addExerciseToSession(), 200);
  }
  function showSession() {
    $('#session').classList.remove('hidden'); document.body.classList.add('locked');
    renderSession();
    clearInterval(clockT);
    clockT = setInterval(() => { if (state.active) $('#ses-clock').textContent = clockL((Date.now() - state.active.start) / 1000); }, 1000);
  }
  function hideSession() { $('#session').classList.add('hidden'); document.body.classList.remove('locked'); clearInterval(clockT); render(); }
  $('#ses-min').addEventListener('click', hideSession);
  function prevText(item) {
    const ex = exById(item.ex), last = lastFor(item.ex);
    return last ? `Última vez (${shortDay(last.session.date)}): ${last.sets.map((s) => setLabel(ex, s)).join(', ')}` : 'Primera vez con este ejercicio';
  }
  // nota de un ejercicio (por ejemplo, otra máquina u otro gimnasio); queda para las próximas veces
  const exNote = (id) => { const n = state.exNotes && state.exNotes[id]; return n && n.t ? n.t : ''; };
  function openExNote(id, after) {
    const ex = exById(id), n = (state.exNotes || {})[id];
    openSheet(`<div class="sheet-head"><h2>Nota · ${esc(ex.name)}</h2></div>
      <p class="small muted">Queda guardada para este ejercicio y la verás cada vez que lo hagas.</p>
      <label class="field"><span>Nota</span><textarea id="xn-t" rows="4" maxlength="400" placeholder="Ej: en el gym nuevo uso la máquina del fondo, asiento en 4">${esc(n && n.t || '')}</textarea></label>
      ${n && n.t ? `<p class="small muted">Última edición: ${fmtDay(dayKey(new Date(n.u)), { day: 'numeric', month: 'short', year: 'numeric' })}</p>` : ''}
      <div class="row-btns" style="margin-top:10px">${n && n.t ? '<button class="btn danger" id="xn-del">Borrar nota</button>' : ''}<button class="btn primary" id="xn-ok">Guardar</button></div>`, (b) => {
      const put = (t) => { state.exNotes = state.exNotes || {}; state.exNotes[id] = { t, u: Date.now() }; save(); closeSheet(); if (after) after(); };
      $('#xn-ok', b).addEventListener('click', () => { const t = $('#xn-t', b).value.trim(); put(t); toast(t ? 'Nota guardada' : 'Nota borrada'); });
      const d = $('#xn-del', b); if (d) d.addEventListener('click', () => { put(''); toast('Nota borrada'); });
      setTimeout(() => $('#xn-t', b).focus(), 250);
    });
  }
  function renderSession() {
    const a = state.active; if (!a) return;
    $('#ses-name').textContent = a.name;
    $('#ses-clock').textContent = clockL((Date.now() - a.start) / 1000);
    const curI = a.items.findIndex((x) => x.sets.some((y) => !y.done));
    $('#ses-body').innerHTML = a.items.map((it, i) => {
      const ex = exById(it.ex), last = lastFor(it.ex), hint = overloadHint(it), note = exNote(it.ex);
      const cols = ex.type === 'tiempo' ? ['', 'Min'] : ex.type === 'corporal' ? ['+kg', 'Reps'] : ['kg', 'Reps'];
      const nDone = it.sets.filter((x) => x.done).length;
      let wn = 0;
      return `<div class="ex-card ${nDone === it.sets.length && nDone ? 'all-done' : ''} ${i === curI ? 'current' : ''}" data-item="${i}"><div class="ex-head"><span data-exinfo="${it.ex}">${thumbHtml(it.ex)}</span><div class="grow"><b>${esc(ex.name)}</b><span class="ex-meta">${[it.reps ? `${esc(it.reps)} ${ex.type === 'tiempo' ? 'min' : 'reps'}` : '', it.rest ? `${it.rest} s` : '', `${nDone}/${it.sets.length}`].filter(Boolean).join(' · ')}</span>
        ${hint ? `<span class="hint">${esc(hint)}</span>` : ''}${note ? `<span class="ex-note">${esc(note)}</span>` : ''}</div><button class="ic-btn note-btn ${note ? 'has' : ''}" data-exnote="${i}" aria-label="${note ? 'Ver o editar la nota' : 'Agregar una nota'} de ${esc(ex.name)}">${ICON.note}</button><button class="ic-btn" data-exmenu="${i}" aria-label="Opciones">${ICON.dots}</button></div>
        <table class="sets"><thead><tr><th>Serie</th><th>Anterior</th>${cols[0] ? `<th>${cols[0]}</th>` : ''}<th>${cols[1]}</th><th></th></tr></thead><tbody>
        ${it.sets.map((s, j) => { const pv = last && last.sets[j]; const st = SET_T.find((x) => x[0] === (s.t || '')) || SET_T[0]; const lbl = st[0] === '' ? `σ<small>${++wn}</small>` : st[1]; return `<tr class="${s.done ? 'done' : ''}"><td class="n"><button class="stype t-${st[0] || 'w'}" data-stype="${i}:${j}" aria-label="${st[2]} · toca para cambiar el tipo">${lbl}</button></td><td class="prev">${pv ? esc(setLabel(ex, pv)) : '—'}</td>
          ${cols[0] ? `<td><input inputmode="decimal" data-w="${i}:${j}" value="${s.w === '' ? '' : s.w}" placeholder="${pv && pv.w ? fmt(pv.w, 1) : ex.type === 'corporal' ? '0' : ''}" aria-label="Peso serie ${j + 1}"></td>` : ''}
          <td><input inputmode="numeric" data-r="${i}:${j}" value="${s.r === '' ? '' : s.r}" placeholder="${pv ? fmt(pv.r) : lowReps(it.reps)}" aria-label="Repeticiones serie ${j + 1}"></td>
          <td><button class="chk" data-done="${i}:${j}" aria-label="Serie ${j + 1} lista">${ICON.check}</button></td></tr>`; }).join('')}
        </tbody></table>
        <div class="ex-actions"><button class="chip" data-addset="${i}">+ Serie</button>${it.sets.length > 1 ? `<button class="chip" data-delset="${i}">− Serie</button>` : ''}</div></div>`;
    }).join('') + `<button class="btn block" id="ses-addex" style="margin-top:6px">+ Agregar ejercicio</button>
      <button class="btn block danger" id="ses-cancel" style="margin-top:8px">Descartar entrenamiento</button>`;
    const body = $('#ses-body');
    sesProgress();
    $$('[data-stype]', body).forEach((b) => b.addEventListener('click', () => {
      const [i, j] = b.dataset.stype.split(':').map(Number), st = a.items[i].sets[j];
      const k = SET_T.findIndex((x) => x[0] === (st.t || ''));
      st.t = SET_T[(k + 1) % SET_T.length][0] || undefined; save(); renderSession();
      toast(SET_T[(k + 1) % SET_T.length][2]);
    }));
    $$('[data-w],[data-r]', body).forEach((inp) => inp.addEventListener('input', () => {
      const [i, j] = (inp.dataset.w || inp.dataset.r).split(':').map(Number);
      const s = a.items[i].sets[j];
      if (inp.dataset.w) s.w = inp.value === '' ? '' : num(inp.value); else s.r = inp.value === '' ? '' : num(inp.value);
      save();
    }));
    $$('[data-done]', body).forEach((b) => b.addEventListener('click', () => {
      const [i, j] = b.dataset.done.split(':').map(Number);
      const it = a.items[i], s = it.sets[j], tr = b.closest('tr');
      if (!s.done) {
        const wi = $('[data-w]', tr), ri = $('[data-r]', tr);
        if (s.r === '' && ri.placeholder) s.r = num(ri.placeholder);
        if (wi && s.w === '' && wi.placeholder) s.w = num(wi.placeholder);
        if (!(s.r > 0)) { toast('Anota las repeticiones'); ri.focus(); return; }
        if (wi) wi.value = s.w === '' ? '' : s.w; ri.value = s.r;
        s.done = true; tr.classList.add('done');
        if (it.rest) startRest(it.rest);
      } else { s.done = false; tr.classList.remove('done'); }
      save(); sesProgress();
      const card = b.closest('.ex-card'), nd = it.sets.filter((x) => x.done).length;
      card.classList.toggle('all-done', nd === it.sets.length);
      const ci = a.items.findIndex((x) => x.sets.some((y) => !y.done));
      $$('.ex-card', body).forEach((c) => c.classList.toggle('current', +c.dataset.item === ci));
      const meta = $('.ex-meta', card); if (meta) meta.textContent = meta.textContent.replace(/\d+\/\d+$/, `${nd}/${it.sets.length}`);
    }));
    $$('[data-addset]', body).forEach((b) => b.addEventListener('click', () => { const it = a.items[+b.dataset.addset]; const l = it.sets[it.sets.length - 1] || {}; it.sets.push({ w: l.w ?? '', r: '', done: false }); save(); renderSession(); }));
    $$('[data-delset]', body).forEach((b) => b.addEventListener('click', () => { a.items[+b.dataset.delset].sets.pop(); save(); renderSession(); }));
    $$('[data-exnote]', body).forEach((b) => b.addEventListener('click', () => openExNote(a.items[+b.dataset.exnote].ex, renderSession)));
    $$('[data-exmenu]', body).forEach((b) => b.addEventListener('click', () => {
      const i = +b.dataset.exmenu;
      openSheet(`<div class="sheet-head"><h2>${esc(exById(a.items[i].ex).name)}</h2></div><div class="opt-list">
        ${i > 0 ? '<button class="opt" id="em-up"><b>Mover arriba</b></button>' : ''}
        <button class="opt" id="em-swap"><b>Cambiar por otro ejercicio</b><span>Por ejemplo, si la máquina está ocupada</span></button>
        <button class="opt" id="em-del"><b style="color:var(--danger)">Quitar de esta sesión</b></button></div>`, (sb) => {
        const up = $('#em-up', sb); if (up) up.addEventListener('click', () => { [a.items[i - 1], a.items[i]] = [a.items[i], a.items[i - 1]]; save(); closeSheet(); renderSession(); });
        $('#em-swap', sb).addEventListener('click', () => pickExercise((id) => { a.items[i].ex = id; a.items[i].sets.forEach((s) => { s.w = ''; }); save(); closeSheet(); renderSession(); }));
        $('#em-del', sb).addEventListener('click', () => { a.items.splice(i, 1); save(); closeSheet(); renderSession(); });
      });
    }));
    $('#ses-addex').addEventListener('click', addExerciseToSession);
    $('#ses-cancel').addEventListener('click', () => {
      if (!confirm('¿Descartar este entrenamiento? No se guardará nada de esta sesión.')) return;
      state.active = null; save(); stopRest(); hideSession(); toast('Entrenamiento descartado');
    });
  }
  function addExerciseToSession() {
    pickExercise((id) => {
      const sch = (D.SCHEMES[P().goal] || D.SCHEMES.mantener).a, ex = exById(id);
      state.active.items.push({ ex: id, reps: ex.type === 'tiempo' ? '10' : sch[1], rest: ex.type === 'tiempo' ? 0 : P().rest || sch[2], sets: Array.from({ length: ex.type === 'tiempo' ? 1 : 3 }, () => ({ w: '', r: '', done: false })) });
      save(); closeSheet(); renderSession();
      setTimeout(() => { const c = $$('.ex-card').pop(); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 60);
    });
  }
  // avance de la rutina: series hechas / series planificadas
  function sesProgress() {
    const a = state.active; if (!a) return;
    const all = a.items.reduce((n, it) => n + it.sets.length, 0), done = a.items.reduce((n, it) => n + it.sets.filter((x) => x.done).length, 0);
    const pct = all ? Math.round((done / all) * 100) : 0;
    $('#ses-pfill').style.width = pct + '%'; $('#ses-pct').textContent = pct + '%';
    $('#ses-prog').classList.toggle('full', pct === 100);
  }
  let audioCtx = null;
  function beep() {
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      [0, 0.22, 0.44].forEach((t, k) => { const o = audioCtx.createOscillator(), g = audioCtx.createGain(); o.frequency.value = k === 2 ? 1175 : 880; o.connect(g); g.connect(audioCtx.destination);
        const t0 = audioCtx.currentTime + t; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.25, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.18); o.start(t0); o.stop(t0 + 0.2); });
    } catch (e) {}
  }
  function restDone() {
    const a = state.active;
    const next = a && a.items.map((it) => ({ it, j: it.sets.findIndex((x) => !x.done) })).find((x) => x.j >= 0);
    let el = $('#rest-done');
    if (!el) { el = document.createElement('div'); el.id = 'rest-done'; el.className = 'rest-done'; el.setAttribute('role', 'alert'); $('#session').appendChild(el); }
    el.innerHTML = `<div><span class="rd-big">¡Vamos!</span><b>Se acabó el descanso</b>${next ? `<span>Sigue: ${esc(exById(next.it.ex).name)} · serie ${next.j + 1}</span>` : ''}<button class="btn primary" id="rd-ok">A la serie</button></div>`;
    el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    if (navigator.vibrate) navigator.vibrate([300, 120, 300, 120, 500]);
    beep();
    const close = () => { el.classList.remove('show'); clearTimeout(el._t); };
    $('#rd-ok', el).addEventListener('click', () => { close(); const row = next && $(`[data-done="${a.items.indexOf(next.it)}:${next.j}"]`); if (row) row.scrollIntoView({ behavior: 'smooth', block: 'center' }); });
    el.addEventListener('click', (e) => { if (e.target === el) close(); });
    clearTimeout(el._t); el._t = setTimeout(close, 8000);
  }
  function startRest(sec) {
    try { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); if (audioCtx.state === 'suspended') audioCtx.resume(); } catch (e) {}
    restTotal = sec; restEnd = Date.now() + sec * 1000;
    $('#rest').classList.remove('hidden');
    clearInterval(restT); tickRest(); restT = setInterval(tickRest, 250);
  }
  function tickRest() {
    const left = Math.max(0, (restEnd - Date.now()) / 1000);
    $('#rest-left').textContent = clock(Math.ceil(left));
    $('#rest-fill').style.width = `${restTotal ? (left / restTotal) * 100 : 0}%`;
    if (left <= 0) { stopRest(); restDone(); }
  }
  function stopRest() { clearInterval(restT); $('#rest').classList.add('hidden'); }
  $('#rest').addEventListener('click', (e) => {
    const b = e.target.closest('[data-rest]'); if (!b) return;
    const d = Number(b.dataset.rest);
    if (!d) { stopRest(); return; }
    restEnd = Math.max(Date.now() + 1000, restEnd + d * 1000); restTotal = Math.max(restTotal + d, 1); tickRest();
    // respuesta visible: el botón y el reloj reaccionan, y aparece "+15 s" / "−15 s"
    b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump');
    const lt = $('#rest-left'); lt.classList.remove('flash-up', 'flash-down'); void lt.offsetWidth; lt.classList.add(d > 0 ? 'flash-up' : 'flash-down');
    const f = document.createElement('span'); f.className = 'rest-float ' + (d > 0 ? 'up' : 'down'); f.textContent = (d > 0 ? '+' : '−') + Math.abs(d) + ' s';
    lt.parentElement.appendChild(f); setTimeout(() => f.remove(), 900);
    if (navigator.vibrate) navigator.vibrate(25);
  });
  $('#ses-finish').addEventListener('click', finishSession);
  function finishSession() {
    const a = state.active; if (!a) return;
    a.items.forEach((it) => { it.sets = it.sets.filter((s) => s.done); });
    a.items = a.items.filter((it) => it.sets.length);
    if (!a.items.length) {
      if (confirm('No marcaste ninguna serie como lista. ¿Descartar la sesión?')) { state.active = null; save(); stopRest(); hideSession(); }
      else { renderSession(); }
      return;
    }
    a.end = Date.now();
    a.prs = [];
    a.items.forEach((it) => {
      const before = bestBefore(it.ex, a.start), now = itemBest(it);
      if (before > 0 && now > before * 1.001) a.prs.push({ ex: it.ex, before, now });
    });
    state.sessions.push(touch(a));
    state.active = null; save(); stopRest();
    const shareP = shareWorkout(a);
    checkAchievements();
    $('#session').classList.add('hidden'); document.body.classList.remove('locked'); clearInterval(clockT);
    go('train');
    const vol = sessionVolume(a);
    const prev = finished().filter((s) => s.routine && s.routine === a.routine && s.id !== a.id).pop();
    const dv = prev && sessionVolume(prev) ? ((vol - sessionVolume(prev)) / sessionVolume(prev)) * 100 : null;
    openSheet(`<div class="party"><div class="big">¡Sesión lista!</div><p class="muted">${esc(a.name)} · ${fmtDay(a.date)}</p></div>
      <div class="stat-grid"><div class="stat"><b class="num">${mins(a.end - a.start)}</b><span>duración</span></div><div class="stat"><b class="num">${sessionSets(a)}</b><span>series</span></div><div class="stat"><b class="num">${fmt(vol)}</b><span>kg de volumen</span>${dv !== null ? `<div class="delta ${dv >= 0 ? 'up' : 'down'}">${dv >= 0 ? '+' : ''}${fmt(dv)}% vs la anterior</div>` : ''}</div></div>
      ${a.prs.length ? `<div class="card flat"><h3>Récords nuevos</h3>${a.prs.map((p) => { const ex = exById(p.ex); return `<div class="list-row"><div class="grow"><b>${esc(ex.name)}</b><span>${ex.type === 'peso' ? `1RM estimado ${kg(p.before)} → ${kg(p.now)}` : `${fmt(p.before)} → ${fmt(p.now)} reps`}</span></div><span class="pr-badge">Récord</span></div>`; }).join('')}</div>` : '<p class="note" style="text-align:center">Cada sesión registrada hace más precisa tu evolución.</p>'}
      ${canShare() ? '<p class="small muted share-note" id="fs-share"></p>' : ''}
      <button class="btn primary block" id="fs-ok" style="margin-top:12px">Listo</button>`, (b) => {
      $('#fs-ok', b).addEventListener('click', closeSheet);
      const n = $('#fs-share', b); if (n) shareControl(n, a, shareP);
    });
  }
  // publica el entrenamiento terminado para quienes te siguen (se puede apagar en el perfil)
  const canShare = () => !!(api && user && profile);
  // botón para compartir o dejar de compartir una sesión, que siempre permite cambiar de opinión
  function shareControl(n, s, pending) {
    const paint = () => {
      n.innerHTML = s.postId ? 'Compartido con quienes te siguen · <button class="link" data-sh="off">No compartir</button>'
        : `${s.unshared ? 'No se compartió · ' : ''}<button class="link" data-sh="on">Compartir en Comunidad</button>`;
      const btn = $('[data-sh]', n); if (!btn) return;
      btn.addEventListener('click', async () => {
        btn.disabled = true;
        try {
          if (btn.dataset.sh === 'off') { await api.deletePost(s.postId); s.postId = null; s.unshared = true; comm.loaded = false; }
          else { const id = await shareWorkout(s, true); if (!id) { toast('No se pudo compartir ahora'); btn.disabled = false; return; } s.postId = id; s.unshared = false; }
          touch(s); save(); paint();
        } catch (e) { toast(errText(e)); btn.disabled = false; }
      });
    };
    if (pending) { n.textContent = 'Compartiendo con quienes te siguen…'; pending.then((id) => { if (id) { s.postId = id; touch(s); save(); } else s.unshared = true; paint(); }); }
    else paint();
  }
  function shareWorkout(a, force) {
    if (!canShare() || (!force && P().shareWorkouts === false)) return null;
    const items = a.items.map((it) => { const ex = exById(it.ex); return { ex: it.ex, name: ex.name, muscle: ex.muscle, type: ex.type, rest: it.rest, reps: it.reps, done: it.sets.map((x) => ({ w: num(x.w) || 0, r: num(x.r) || 0 })) }; });
    const routine = { kind: 'entreno', date: a.date, min: Math.round((a.end - a.start) / 60000), sets: sessionSets(a), vol: Math.round(sessionVolume(a)), prs: (a.prs || []).length, items };
    return api.publish({ title: a.name.slice(0, 60), body: '', routine }).then((r) => { comm.loaded = false; return r && r.id; }).catch(() => null);
  }
  function openSessionDetail(id) {
    const s = state.sessions.find((x) => x.id === id);
    openSheet(`<div class="sheet-head"><h2>${esc(s.name)}</h2></div><p class="muted small">${fmtDay(s.date)} · ${mins(s.end - s.start)} · ${fmt(sessionVolume(s))} kg de volumen</p>
      ${s.items.map((it) => { const ex = exById(it.ex), pr = (s.prs || []).some((p) => p.ex === it.ex); return `<div class="card flat" style="padding:12px"><b>${esc(ex.name)}</b>${pr ? '<span class="pr-badge">Récord</span>' : ''}<p class="small muted" style="margin-top:4px">${it.sets.map((x) => esc(setLabel(ex, x))).join(' · ')}</p></div>`; }).join('')}
      ${canShare() ? '<div class="card flat share-row"><p class="small muted share-note" id="sd-share"></p></div>' : ''}
      <button class="btn block danger" id="sd-del" style="margin-top:10px">Eliminar sesión</button>`, (b) => {
      const sh = $('#sd-share', b); if (sh) shareControl(sh, s, null);
      $('#sd-del', b).addEventListener('click', () => { if (!confirm('¿Eliminar esta sesión del historial?')) return; remove('sessions', id); save(); closeSheet(); render(); });
    });
  }

  // =====================================================================
  // ---------- Comida ----------
  // =====================================================================
  let foodDay = dayKey();
  function renderFood() {
    const k = foodDay, today = dayKey(), entries = dayFood(k), simple = P().foodMode === 'simple';
    const sg = k === today ? suggestions(k) : null;
    $('#tab-food').innerHTML = `
      <div class="datenav"><button class="ghost-ic" id="fd-prev" aria-label="Día anterior">‹</button><span>${k === today ? 'Hoy' : fmtDay(k, { weekday: 'long', day: 'numeric', month: 'short' })}</span><button class="ghost-ic" id="fd-next" aria-label="Día siguiente" ${k >= today ? 'disabled' : ''}>›</button></div>
      <div class="card">${foodSummary(k, false)}${simple ? '<p class="note">Toca + para sumar una porción rápida, o registra lo que comiste abajo para mayor detalle.</p>' : ''}<div style="margin-top:14px">${waterRow(k)}</div></div>
      ${D.MEALS.map(([m, name]) => { const es = entries.filter((e) => e.meal === m); const kc = es.reduce((a, e) => a + (e.kcal || 0), 0); return `<div class="card meal"><h3>${name}<span>${es.length ? (simple ? `${es.length} registro${es.length > 1 ? 's' : ''}` : `${fmt(kc)} kcal`) : ''}</span></h3>
        ${es.map((e) => `<div class="list-row"><div class="grow"><b>${esc(e.name)}</b><span>${e.quick ? '1 porción' : simple ? Object.entries(e.por || {}).map(([g, v]) => `${fmt(v, 1)} ${groupName(g).toLowerCase()}`).join(' · ') : `${fmt(e.p)} P · ${fmt(e.c)} C · ${fmt(e.f)} G`}</span></div><div class="end num">${e.quick ? '' : `${fmt(e.kcal)} kcal`}</div><button class="ic-btn" data-fdel="${e.id}" aria-label="Quitar ${esc(e.name)}">${ICON.x}</button></div>`).join('')}
        <button class="link add" data-addmeal="${m}">+ Agregar a ${name.toLowerCase()}</button></div>`; }).join('')}
      <div class="sec"><h3>Ideas para comer</h3><button class="link" id="fd-recipes">Ver recetas</button></div>
      ${sg && !sg.done && sg.list[0] ? sugCard(sg.list[0]) : `<p class="empty">${sg && sg.done ? 'Ya cubriste lo que necesitabas hoy. ¡Bien!' : 'Más de 30 recetas con sus macros, listas para agregar.'}</p>`}`;
    $('#fd-prev').addEventListener('click', () => { foodDay = dayKey(addDays(parseKey(foodDay), -1)); renderFood(); });
    $('#fd-next').addEventListener('click', () => { if (foodDay < today) { foodDay = dayKey(addDays(parseKey(foodDay), 1)); renderFood(); } });
    const rb = $('#fd-recipes'); if (rb) rb.addEventListener('click', () => openRecipes());
    bindWater($('#tab-food'), k, renderFood);
    bindQuick($('#tab-food'), k, renderFood);
    $$('[data-recipe]', $('#tab-food')).forEach((b) => b.addEventListener('click', () => openRecipe(b.dataset.recipe)));
    $$('[data-addmeal]').forEach((b) => b.addEventListener('click', () => openAddFood(b.dataset.addmeal)));
    $$('[data-fdel]').forEach((b) => b.addEventListener('click', () => { remove('foodLog', b.dataset.fdel); save(); renderFood(); }));
  }
  function recentFoods() {
    const seen = new Set(), out = [];
    state.foodLog.slice().reverse().forEach((e) => { if (e.food && !seen.has(e.food)) { seen.add(e.food); const f = foodById(e.food); if (f) out.push(f); } });
    return out.slice(0, 8);
  }
  function openAddFood(meal, dateK = foodDay) {
    let q = '';
    const simple = P().foodMode === 'simple';
    openSheet(`<div class="sheet-head"><h2>Agregar a ${mealName(meal).toLowerCase()}</h2></div>
      ${simple ? `<p class="small muted">Registro rápido por porción</p><div class="quick-groups">${D.GROUPS.map(([g, n]) => `<button class="chip" data-qg="${g}">+ ${n}</button>`).join('')}</div>` : ''}
      <input class="search" id="af-q" type="search" placeholder="Buscar alimento (pan, pollo, palta…)" autocomplete="off" style="margin-top:12px">
      <div id="af-list"></div>
      <div class="row-btns"><button class="btn" id="af-recipe">Desde una receta</button><button class="btn" id="af-custom">Crear alimento</button></div>`, (b) => {
      const list = () => {
        const nq = q.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
        const items = nq ? allFoods().filter((f) => f.name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').includes(nq)).slice(0, 30) : recentFoods();
        $('#af-list', b).innerHTML = (!nq && items.length ? '<p class="small muted" style="margin:6px 2px">Recientes</p>' : '') + (items.map((f) => `<div class="list-row tap" data-food="${f.id}"><div class="grow"><b>${esc(f.name)}</b><span>${esc(f.portionName)} (${f.portion} g) · ${fmt(f.kcal * f.portion / 100)} kcal</span></div><span class="end">${ICON.plus}</span></div>`).join('') || (nq ? `<p class="empty">No está en la lista. Créalo con "Crear alimento".</p>` : '<p class="empty">Escribe para buscar entre más de 70 alimentos.</p>'));
        $$('[data-food]', b).forEach((x) => x.addEventListener('click', () => openAmount(foodById(x.dataset.food), meal, dateK)));
      };
      $('#af-q', b).addEventListener('input', (e) => { q = e.target.value; list(); });
      $$('[data-qg]', b).forEach((x) => x.addEventListener('click', () => { const g = x.dataset.qg; addFoodEntry({ date: dateK, meal, name: `Porción de ${groupName(g).toLowerCase()}`, kcal: 0, p: 0, c: 0, f: 0, por: { [g]: 1 }, quick: g }); toast(`+1 ${groupName(g).toLowerCase()}`); render(); }));
      $('#af-recipe', b).addEventListener('click', () => openRecipes(meal));
      $('#af-custom', b).addEventListener('click', () => createFood(meal, dateK));
      list();
    });
  }
  function openAmount(f, meal, dateK) {
    let unit = 'por', qty = 1;
    const grams = () => (unit === 'por' ? qty * f.portion : qty);
    openSheet(`<div class="sheet-head"><button class="ic-btn" id="am-back" aria-label="Volver">‹</button><h2>${esc(f.name)}</h2></div>
      <div class="seg" id="am-unit"><button data-u="por" class="on">${esc(f.portionName)}</button><button data-u="g">Gramos</button></div>
      <label class="field"><span id="am-lbl">Cantidad de porciones</span><input id="am-q" inputmode="decimal" value="1"></label>
      <div class="target-box" id="am-prev"></div>
      <button class="btn food block" id="am-ok">Agregar a ${mealName(meal).toLowerCase()}</button>`, (b) => {
      const prev = () => {
        const m = foodMacros(f, grams());
        $('#am-prev', b).innerHTML = `<b class="num">${fmt(m.kcal)} kcal</b> <span class="muted small">· ${fmt(grams())} g</span><div class="macro-line"><span>Proteína <b>${fmt(m.p, 1)} g</b></span><span>Carbos <b>${fmt(m.c, 1)} g</b></span><span>Grasas <b>${fmt(m.f, 1)} g</b></span></div><div class="macro-line" style="margin-top:4px"><span>${fmt(m.por[f.group], 1)} porción de ${groupName(f.group).toLowerCase()}</span></div>`;
      };
      $('#am-unit', b).addEventListener('click', (e) => {
        const x = e.target.closest('[data-u]'); if (!x || x.dataset.u === unit) return;
        const g = grams(); unit = x.dataset.u; qty = unit === 'por' ? Math.round((g / f.portion) * 10) / 10 : Math.round(g);
        $('#am-q', b).value = fmt(qty, 1); $('#am-lbl', b).textContent = unit === 'por' ? 'Cantidad de porciones' : 'Gramos';
        $$('#am-unit button', b).forEach((y) => y.classList.toggle('on', y === x)); prev();
      });
      $('#am-q', b).addEventListener('input', (e) => { qty = num(e.target.value); prev(); });
      $('#am-back', b).addEventListener('click', () => openAddFood(meal, dateK));
      $('#am-ok', b).addEventListener('click', () => {
        if (!(qty > 0)) { $('#am-q', b).focus(); return; }
        const m = foodMacros(f, grams());
        addFoodEntry({ date: dateK, meal, name: f.name, food: f.id, g: Math.round(grams()), kcal: Math.round(m.kcal), p: Math.round(m.p * 10) / 10, c: Math.round(m.c * 10) / 10, f: Math.round(m.f * 10) / 10, por: m.por });
        closeSheet(); toast(`${f.name} agregado`); render();
      });
      prev();
    });
  }
  function createFood(meal, dateK) {
    openSheet(`<div class="sheet-head"><h2>Crear alimento</h2></div><p class="muted small">Copia los datos de la etiqueta nutricional, por una porción.</p>
      <label class="field"><span>Nombre</span><input id="cf-n" maxlength="50" placeholder="Ej: Yogur griego marca X"></label>
      <div class="two"><label class="field"><span>Porción (g)</span><input id="cf-g" inputmode="numeric" value="100"></label><label class="field"><span>Nombre de la porción</span><input id="cf-pn" value="1 porción"></label></div>
      <div class="two"><label class="field"><span>Calorías</span><input id="cf-k" inputmode="decimal"></label><label class="field"><span>Proteína (g)</span><input id="cf-p" inputmode="decimal"></label></div>
      <div class="two"><label class="field"><span>Carbohidratos (g)</span><input id="cf-c" inputmode="decimal"></label><label class="field"><span>Grasas (g)</span><input id="cf-f" inputmode="decimal"></label></div>
      <label class="field"><span>Grupo</span><select id="cf-gr">${D.GROUPS.map(([g, n]) => `<option value="${g}">${n}</option>`).join('')}</select></label>
      <button class="btn food block" id="cf-ok">Guardar y elegir cantidad</button>`, (b) => {
      $('#cf-ok', b).addEventListener('click', () => {
        const name = $('#cf-n', b).value.trim(), g = Math.max(1, num($('#cf-g', b).value));
        if (!name) { $('#cf-n', b).focus(); return; }
        const k = 100 / g;
        const f = touch({ id: `cf-${uid()}`, name, kcal: num($('#cf-k', b).value) * k, p: num($('#cf-p', b).value) * k, c: num($('#cf-c', b).value) * k, f: num($('#cf-f', b).value) * k, group: $('#cf-gr', b).value, portion: g, portionName: $('#cf-pn', b).value.trim() || '1 porción', per: 1 });
        state.customFoods.push(f); save(); openAmount(f, meal, dateK);
      });
    });
  }
  // Recetas
  function openRecipes(meal) {
    let filter = meal || '';
    openSheet(`<div class="sheet-head"><h2>Recetas</h2></div>
      <div class="chips" id="rc-f"><button class="chip ${!filter ? 'on' : ''}" data-f="">Todas</button>${(state.savedRecipes || []).length ? `<button class="chip" data-f="guardadas">Guardadas</button>` : ''}${D.MEALS.map(([m, n]) => `<button class="chip ${filter === m ? 'on' : ''}" data-f="${m}">${n}</button>`).join('')}</div>
      <div id="rc-list"></div>`, (b) => {
      const list = () => {
        if (filter === 'guardadas') {
          $('#rc-list', b).innerHTML = state.savedRecipes.slice().reverse().map((r) => `<button class="sug" data-saved="${r.id}"><span class="glyph">${ICON.bowl}</span><span class="grow"><b>${esc(r.title)}</b><span>${esc([r.min ? `${r.min} min` : '', r.kcal ? `${fmt(r.kcal)} kcal aprox.` : '', r.from].filter(Boolean).join(' · '))}</span></span></button>`).join('');
          $$('[data-saved]', b).forEach((x) => x.addEventListener('click', () => openSavedRecipe(x.dataset.saved)));
          return;
        }
        const items = D.RECIPES.filter((r) => !filter || r.meals.includes(filter)).map((r) => ({ r, m: recipeMacros(r) }))
          .sort((a, c) => (c.r.tags.includes(P().goal) ? 1 : 0) - (a.r.tags.includes(P().goal) ? 1 : 0));
        $('#rc-list', b).innerHTML = items.map(({ r, m }) => `<button class="sug" data-recipe="${r.id}"><span class="glyph">${ICON.bowl}</span><span class="grow"><b>${esc(r.name)}</b><span>${fmt(m.kcal)} kcal · ${fmt(m.p)} g proteína · ${r.min} min</span>${r.tags.includes(P().goal) ? '<span class="why">Buena para tu objetivo</span>' : ''}</span></button>`).join('');
        $$('[data-recipe]', b).forEach((x) => x.addEventListener('click', () => openRecipe(x.dataset.recipe, meal)));
      };
      $('#rc-f', b).addEventListener('click', (e) => { const c = e.target.closest('[data-f]'); if (!c) return; filter = c.dataset.f; $$('#rc-f .chip', b).forEach((x) => x.classList.toggle('on', x === c)); list(); });
      list();
    });
  }
  function openSavedRecipe(id) {
    const r = state.savedRecipes.find((x) => x.id === id); if (!r) return;
    viewRecipeSheet(r, { action: '<button class="btn danger block" id="sr-del" style="margin-top:14px">Quitar de mis recetas</button>', mount: (b) => $('#sr-del', b).addEventListener('click', () => { if (!confirm('¿Quitar esta receta?')) return; remove('savedRecipes', id); save(); closeSheet(); toast('Receta quitada'); }) });
  }
  function openRecipe(id, meal) {
    const r = D.RECIPES.find((x) => x.id === id);
    let mult = 1, target = meal || (r.meals.includes(mealNow()) ? mealNow() : r.meals[0]);
    const simple = P().foodMode === 'simple';
    const draw = (b) => {
      const m = recipeMacros(r, mult);
      $('#rp-ing', b).innerHTML = r.ing.map(([fid, g]) => { const f = foodById(fid); return `<div class="list-row"><div class="grow"><b>${esc(f.name)}</b></div><div class="end num">${fmt(g * mult)} g</div></div>`; }).join('');
      $('#rp-mac', b).innerHTML = `<b class="num">${fmt(m.kcal)} kcal</b><div class="macro-line"><span>Proteína <b>${fmt(m.p)} g</b></span><span>Carbos <b>${fmt(m.c)} g</b></span><span>Grasas <b>${fmt(m.f)} g</b></span></div>${simple ? `<div class="macro-line" style="margin-top:4px">${Object.entries(m.por).filter(([, v]) => v >= 0.25).map(([g, v]) => `<span>${fmt(v, 1)} ${groupName(g).toLowerCase()}</span>`).join('')}</div>` : ''}`;
    };
    openSheet(`<div class="sheet-head"><h2>${esc(r.name)}</h2></div><p class="muted small">${r.min} minutos · ${r.meals.map(mealName).join(', ')}</p>
      <div class="seg" id="rp-mult" style="margin-top:10px">${[0.5, 1, 1.5, 2].map((x) => `<button data-x="${x}" class="${x === 1 ? 'on' : ''}">${x === 0.5 ? '½' : x === 1.5 ? '1½' : x} porción${x > 1 ? 'es' : ''}</button>`).join('')}</div>
      <div class="target-box" id="rp-mac"></div>
      <h3>Ingredientes</h3><div id="rp-ing"></div>
      <h3 style="margin-top:14px">Preparación</h3><ol class="recipe-steps">${r.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
      <label class="field"><span>Registrar en</span><select id="rp-meal">${D.MEALS.map(([m, n]) => `<option value="${m}" ${m === target ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <button class="btn food block" id="rp-ok">Lo comí: registrar</button>`, (b) => {
      $('#rp-mult', b).addEventListener('click', (e) => { const x = e.target.closest('[data-x]'); if (!x) return; mult = Number(x.dataset.x); $$('#rp-mult button', b).forEach((y) => y.classList.toggle('on', y === x)); draw(b); });
      $('#rp-meal', b).addEventListener('change', (e) => { target = e.target.value; });
      $('#rp-ok', b).addEventListener('click', () => {
        const m = recipeMacros(r, mult);
        addFoodEntry({ date: tab === 'food' ? foodDay : dayKey(), meal: target, name: mult === 1 ? r.name : `${r.name} (×${fmt(mult, 1)})`, recipe: r.id, kcal: Math.round(m.kcal), p: Math.round(m.p), c: Math.round(m.c), f: Math.round(m.f), por: m.por });
        closeSheet(); toast('Comida registrada'); render();
      });
      draw(b);
    });
  }

  // =====================================================================
  // ---------- Progreso ----------
  // =====================================================================
  function lineChart(pts, unit) {
    if (pts.length < 2) return `<p class="empty">${pts.length ? 'Registra una vez más para ver la curva.' : 'Aún no hay datos.'}</p>`;
    const W = 340, H = 150, L = 34, R = 8, T = 10, B = 22;
    const ys = pts.map((p) => p.y), lo = Math.min(...ys), hi = Math.max(...ys), pad0 = (hi - lo) * 0.15 || Math.max(1, hi * 0.05);
    const y0 = lo - pad0, y1 = hi + pad0;
    const X = (i) => L + (i / (pts.length - 1)) * (W - L - R), Y = (v) => T + (1 - (v - y0) / (y1 - y0)) * (H - T - B);
    const path = pts.map((p, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(p.y).toFixed(1)}`).join('');
    const ticks = [y0 + (y1 - y0) * 0.1, (y0 + y1) / 2, y1 - (y1 - y0) * 0.1];
    const lbl = [0, Math.floor((pts.length - 1) / 2), pts.length - 1].filter((v, i, a) => a.indexOf(v) === i);
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Gráfico de ${unit}">
      ${ticks.map((t) => `<line class="grid" x1="${L}" x2="${W - R}" y1="${Y(t)}" y2="${Y(t)}"/><text x="${L - 6}" y="${Y(t) + 4}" text-anchor="end">${fmt(t, y1 - y0 < 10 ? 1 : 0)}</text>`).join('')}
      <path class="area" d="${path}L${X(pts.length - 1)},${H - B}L${X(0)},${H - B}Z"/><path class="line" d="${path}"/>
      ${pts.map((p, i) => `<circle class="pt" cx="${X(i)}" cy="${Y(p.y)}" r="${pts.length > 20 ? 0 : 3}"/>`).join('')}
      ${lbl.map((i) => `<text x="${X(i)}" y="${H - 6}" text-anchor="${i === 0 ? 'start' : i === pts.length - 1 ? 'end' : 'middle'}">${esc(pts[i].x)}</text>`).join('')}</svg>`;
  }
  function barChart(bars) {
    const W = 340, H = 140, L = 8, R = 8, T = 16, B = 22, max = Math.max(1, ...bars.map((b) => b.y));
    const bw = (W - L - R) / bars.length;
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Volumen por semana">${bars.map((b, i) => { const h = (b.y / max) * (H - T - B); return `<rect class="barr ${i === bars.length - 1 ? '' : 'dim'}" x="${L + i * bw + 4}" y="${H - B - h}" width="${bw - 8}" height="${Math.max(h, b.y ? 2 : 0)}" rx="5"/>${b.y ? `<text x="${L + i * bw + bw / 2}" y="${H - B - h - 4}" text-anchor="middle">${b.y >= 1000 ? fmt(b.y / 1000, 1) + 'k' : fmt(b.y)}</text>` : ''}<text x="${L + i * bw + bw / 2}" y="${H - 6}" text-anchor="middle">${esc(b.x)}</text>`; }).join('')}</svg>`;
  }
  function rangeStats(from, to) {
    const ss = finished().filter((s) => s.date >= from && s.date <= to);
    return { n: ss.length, vol: ss.reduce((a, s) => a + sessionVolume(s), 0), prs: ss.reduce((a, s) => a + (s.prs || []).length, 0), sets: ss.reduce((a, s) => a + sessionSets(s), 0) };
  }
  function strengthGains(from) {
    const out = [];
    const exIds = new Set(); finished().forEach((s) => s.items.forEach((it) => exIds.add(it.ex)));
    exIds.forEach((id) => {
      if (exById(id).type !== 'peso') return;
      let before = 0, now = 0;
      finished().forEach((s) => s.items.forEach((it) => { if (it.ex !== id) return; const b = itemBest(it); if (s.date < from) before = Math.max(before, b); else now = Math.max(now, b); }));
      if (before && now) out.push({ id, before, now, pct: ((now - before) / before) * 100 });
    });
    return out.sort((a, b) => b.pct - a.pct);
  }
  function muscleSetsWeek() {
    const mon = dayKey(mondayOf(new Date())), m = {};
    finished().filter((s) => s.date >= mon).forEach((s) => s.items.forEach((it) => { const mu = exById(it.ex).muscle; if (mu !== 'cardio') m[mu] = (m[mu] || 0) + doneSets(it).length; }));
    return m;
  }
  function evolutionText() {
    const today = new Date(), k = dayKey(today), from = dayKey(addDays(today, -27)), pFrom = dayKey(addDays(today, -55)), pTo = dayKey(addDays(today, -28));
    const cur = rangeStats(from, k), prev = rangeStats(pFrom, pTo), p = P();
    if (!finished().length && !state.body.length && !state.foodLog.length) return { lines: ['Aún no hay suficiente información. Registra tus entrenamientos, tu peso y tus comidas: aquí verás un resumen de tu evolución cada semana.'], cur, prev };
    const lines = [];
    const goalN = p.days * 4;
    lines.push(`En las últimas 4 semanas entrenaste <b>${cur.n} ${cur.n === 1 ? 'vez' : 'veces'}</b> de ${goalN} planificadas (${fmt(Math.min(100, (cur.n / goalN) * 100))}%).`);
    if (prev.vol > 0 && cur.vol > 0) { const d = ((cur.vol - prev.vol) / prev.vol) * 100; lines.push(`Tu volumen total ${d >= 0 ? 'subió' : 'bajó'} <b>${fmt(Math.abs(d))}%</b> respecto a las 4 semanas anteriores.`); }
    const g = strengthGains(from);
    if (g.length && g[0].pct > 0) lines.push(`Donde más avanzaste: <b>${esc(exById(g[0].id).name)}</b>, con +${fmt(g[0].pct)}% de fuerza estimada (${kg(g[0].before)} → ${kg(g[0].now)} de 1RM).`);
    if (cur.prs) lines.push(`Lograste <b>${cur.prs} récord${cur.prs > 1 ? 's' : ''}</b> personal${cur.prs > 1 ? 'es' : ''}.`);
    const bw = state.body.slice().sort((a, b) => a.date.localeCompare(b.date));
    const recent = bw.filter((x) => x.date >= from);
    if (recent.length >= 2) {
      const d = recent[recent.length - 1].weight - recent[0].weight;
      const good = (p.goal === 'musculo' && d >= 0) || (p.goal === 'grasa' && d <= 0) || ((p.goal === 'mantener' || p.goal === 'rendimiento') && Math.abs(d) <= 1);
      lines.push(`Tu peso ${Math.abs(d) < 0.2 ? 'se mantuvo estable' : `${d > 0 ? 'subió' : 'bajó'} <b>${kg(Math.abs(d))}</b>`}${good ? ', en línea con tu objetivo.' : '. Revisa tu alimentación si no es lo que buscas.'}`);
    }
    const last7 = Array.from({ length: 7 }, (_, i) => dayKey(addDays(today, -i))).filter((d) => dayFood(d).length);
    if (last7.length) {
      if (p.foodMode === 'macros') { const t = targets(); const ok = last7.filter((d) => dayTotals(d).p >= t.p * 0.9).length; lines.push(`Llegaste a tu meta de proteína <b>${ok} de ${last7.length}</b> días registrados esta semana.`); }
      else { const pt = portionTargets(); const avg = last7.reduce((a, d) => { const tot = dayTotals(d).por; const keys = Object.keys(pt).filter((x) => x !== 'extra'); return a + keys.reduce((s, x) => s + Math.min(1, (tot[x] || 0) / pt[x]), 0) / keys.length; }, 0) / last7.length; lines.push(`Completaste en promedio el <b>${fmt(avg * 100)}%</b> de tus porciones en los días registrados.`); }
    }
    // consejo
    const ms = muscleSetsWeek();
    const low = ['piernas', 'espalda', 'pecho'].filter((m) => (ms[m] || 0) < 6 && finished().some((s) => s.date >= dayKey(mondayOf(today))));
    if (cur.n < goalN * 0.6) lines.push('<b>Siguiente paso:</b> la constancia es lo que más rinde. Agenda tus días de entrenamiento como una reunión.');
    else if (low.length) lines.push(`<b>Siguiente paso:</b> esta semana ${low.map(muscleName).map((x) => x.toLowerCase()).join(' y ')} ${low.length > 1 ? 'llevan' : 'lleva'} pocas series; súmalas en tu próxima sesión.`);
    else if (g.length && g[0].pct <= 0) lines.push('<b>Siguiente paso:</b> tu fuerza está estancada. Prueba subir el peso cuando llegues al tope de repeticiones.');
    else lines.push('<b>Siguiente paso:</b> sigue así y sube el peso apenas completes todas las repeticiones.');
    return { lines, cur, prev };
  }
  // cuadritos de constancia: cada cuadro es un día; verde si entrenaste
  // ---------- meses ----------
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const monthOf = (k) => k.slice(0, 7);
  const monthRange = (m) => { const [y, mo] = m.split('-').map(Number); return [dayKey(new Date(y, mo - 1, 1)), dayKey(new Date(y, mo, 0))]; };
  const addMonth = (m, n) => { const [y, mo] = m.split('-').map(Number); return dayKey(new Date(y, mo - 1 + n, 1)).slice(0, 7); };
  const monthName = (m, year) => { const [y, mo] = m.split('-').map(Number); return MESES[mo - 1] + (year ? ` ${y}` : ''); };
  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  function muscleSets(from, to) {
    const m = {};
    finished().filter((s) => s.date >= from && s.date <= to).forEach((s) => s.items.forEach((it) => { const mu = exById(it.ex).muscle; if (mu !== 'cardio') m[mu] = (m[mu] || 0) + doneSets(it).length; }));
    return m;
  }
  // calendario del mes: días con gym, con deporte o con ambos
  function monthCalendar(m) {
    const [from, to] = monthRange(m), today = dayKey();
    const gym = new Set(finished().map((s) => s.date)), act = new Set(actDates());
    const first = parseKey(from), lead = (first.getDay() + 6) % 7, n = parseKey(to).getDate();
    let cells = '';
    for (let i = 0; i < lead; i++) cells += '<i class="pad"></i>';
    for (let d = 1; d <= n; d++) {
      const k = `${m}-${pad(d)}`, g = gym.has(k), a = act.has(k);
      cells += `<i class="${g ? 'gym' : ''} ${a ? 'act' : ''} ${k === today ? 'today' : ''} ${k > today ? 'fut' : ''}">${d}</i>`;
    }
    const done = new Set([...gym, ...act].filter((k) => k >= from && k <= to)).size;
    const goal = Math.round((P().days || 3) * n / 7);
    return { html: `<div class="mcal-w">${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((w) => `<span>${w}</span>`).join('')}</div><div class="mcal">${cells}</div>
      <div class="mcal-leg"><span><i class="gym"></i>Gym</span><span><i class="act"></i>Deporte</span><span><i class="gym act"></i>Ambos</span></div>`, done, goal };
  }
  function activityMonthCard(m) {
    const [from, to] = monthRange(m || monthOf(dayKey()));
    const acts = state.activities.filter((a) => a.date >= from && a.date <= to);
    if (!acts.length) return '';
    const by = {}; acts.forEach((a) => { by[a.sport] = (by[a.sport] || 0) + a.min; });
    const rows = Object.entries(by).sort((a, b) => b[1] - a[1]), mx = rows[0][1];
    const km = acts.reduce((s2, a) => s2 + (a.km || 0), 0), kc = acts.reduce((s2, a) => s2 + (a.kcal || 0), 0);
    return `<h3 class="rep-h">Deportes <span>${acts.length} actividades</span></h3><div class="card flat">
      <div class="stat-grid"><div class="stat"><b class="num">${fmtDur(acts.reduce((s2, a) => s2 + a.min, 0))}</b><span>en movimiento</span></div><div class="stat"><b class="num">${fmt(km, 1)}</b><span>km</span></div><div class="stat"><b class="num">${fmt(kc)}</b><span>kcal</span></div></div>
      ${rows.map(([id, mn]) => `<div class="muscle-row"><span>${sportById(id).ic} ${esc(sportById(id).name)}</span><div class="bar"><i style="width:${(mn / mx) * 100}%"></i></div><span class="num">${Math.round(mn)}'</span></div>`).join('')}</div>`;
  }
  // reporte del mes: lo que es "resultado" (volumen, series por músculo, deportes)
  function openMonthReport(m) {
    const [from, to] = monthRange(m), [pf, pt] = monthRange(addMonth(m, -1));
    const cur = rangeStats(from, to), prev = rangeStats(pf, pt), cal = monthCalendar(m);
    const weeks = []; let w = mondayOf(parseKey(from));
    while (dayKey(w) <= to) { const e = addDays(w, 6); weeks.push({ x: shortDay(dayKey(w)).replace('.', ''), y: Math.round(rangeStats(dayKey(w) < from ? from : dayKey(w), dayKey(e) > to ? to : dayKey(e)).vol) }); w = addDays(w, 7); }
    const nWeeks = Math.max(1, weeks.length), ms = muscleSets(from, to), rec = { musculo: [10, 20], grasa: [8, 16], mantener: [6, 12], rendimiento: [8, 16] }[P().goal] || [8, 16];
    const prs = finished().filter((s) => s.date >= from && s.date <= to).flatMap((s) => (s.prs || []).map((x) => ({ s, x })));
    const bw = state.body.filter((x) => x.date >= from && x.date <= to).sort((a, b) => a.date.localeCompare(b.date));
    const dl = (a, b) => (b > 0 ? `<div class="delta ${a >= b ? 'up' : 'down'}">${a >= b ? '+' : ''}${fmt(((a - b) / b) * 100)}%</div>` : '');
    openSheet(`<div class="sheet-head"><h2>Reporte de ${monthName(m, true)}</h2></div>
      <div class="stat-grid"><div class="stat"><b class="num">${cal.done}</b><span>días activos de ~${cal.goal}</span></div><div class="stat"><b class="num">${cur.n}</b><span>sesiones de gym</span>${dl(cur.n, prev.n)}</div><div class="stat"><b class="num">${cur.prs}</b><span>récords</span></div></div>
      ${bw.length >= 2 ? `<p class="small" style="margin-top:12px">Peso: <b class="num">${kg(bw[0].weight)} → ${kg(bw[bw.length - 1].weight)}</b> <span class="muted">(${bw[bw.length - 1].weight - bw[0].weight >= 0 ? '+' : '−'}${kg(Math.abs(bw[bw.length - 1].weight - bw[0].weight))})</span></p>` : ''}
      <h3 class="rep-h">Volumen por semana <span>kg × repeticiones · total ${cur.vol >= 1000 ? fmt(cur.vol / 1000, 1) + 'k' : fmt(cur.vol)} kg</span></h3><div class="card flat">${cur.vol ? barChart(weeks) : '<p class="empty">Sin sesiones de gym este mes.</p>'}</div>
      <h3 class="rep-h">Series por músculo <span>promedio por semana</span></h3><div class="card flat">${D.MUSCLES.filter(([mu]) => mu !== 'cardio').map(([mu, n]) => { const v = Math.round((ms[mu] || 0) / nWeeks); return `<div class="muscle-row"><span>${n}</span><div class="bar"><i class="${v < rec[0] ? 'low' : ''}" style="width:${Math.min(100, (v / rec[1]) * 100)}%"></i></div><span class="num">${v}</span></div>`; }).join('')}
        <p class="note">Para tu objetivo se recomiendan entre ${rec[0]} y ${rec[1]} series por músculo a la semana.</p></div>
      ${prs.length ? `<h3 class="rep-h">Récords del mes</h3><div class="card flat list">${prs.slice(-8).reverse().map(({ s, x }) => `<div class="list-row"><div class="grow"><b>${esc(exById(x.ex || x).name || '')}</b><span>${fmtDay(s.date, { day: 'numeric', month: 'short' })}</span></div></div>`).join('')}</div>` : ''}
      ${activityMonthCard(m)}`);
  }
  function maybeMonthReport() {
    const last = addMonth(monthOf(dayKey()), -1), seen = localStorage.getItem('sigma-report-seen');
    if (!seen) { localStorage.setItem('sigma-report-seen', last); return; }
    if (seen >= last) return;
    localStorage.setItem('sigma-report-seen', last);
    const [f, t] = monthRange(last);
    if (!finished().some((s) => s.date >= f && s.date <= t) && !state.activities.some((a) => a.date >= f && a.date <= t)) return;
    setTimeout(() => { if (!sheet.open && !document.querySelector('.news-ov, #news:not(.hidden)')) openMonthReport(last); }, 1600);
  }
  let progEx = '';
  let progMonth = '', progView = 'ex', progRt = '', progRtM = 'vol';
  // evolución de una rutina en cada vez que la hiciste: series, kilos (volumen) o duración
  function routineStatsHtml() {
    const done = finished().filter((s) => s.routine), ids = [];
    done.forEach((s) => { if (!ids.includes(s.routine)) ids.push(s.routine); });
    const nameOf = (id) => { const r = state.routines.find((x) => x.id === id); if (r) return r.name; const s = done.filter((x) => x.routine === id).pop(); return s ? s.name : 'Rutina'; };
    if (!ids.length) return '<p class="empty">Termina una rutina para ver cómo evoluciona cada vez que la haces.</p>';
    if (!ids.includes(progRt)) progRt = ids[ids.length - 1];
    const ss = done.filter((s) => s.routine === progRt).slice(-20);
    const M = { sets: ['Series', 'series hechas', (s) => sessionSets(s)], vol: ['Kilos', 'kg de volumen (peso × repeticiones)', (s) => Math.round(sessionVolume(s))], dur: ['Duración', 'minutos de la rutina', (s) => Math.round((s.end - s.start) / 60000)] };
    const m = M[progRtM], pts = ss.map((s) => ({ x: shortDay(s.date), y: m[2](s) })), last = pts[pts.length - 1], prev = pts[pts.length - 2];
    const lastTxt = !last ? '—' : progRtM === 'dur' ? fmtDur(last.y) : progRtM === 'vol' ? kg(last.y) : `${last.y} series`;
    const d = prev && prev.y ? ((last.y - prev.y) / prev.y) * 100 : null;
    return `<select class="select" id="pg-rt">${ids.map((id) => `<option value="${id}" ${id === progRt ? 'selected' : ''}>${esc(nameOf(id))}</option>`).join('')}</select>
      <div class="seg" id="pg-rtm" style="margin-top:10px">${Object.entries(M).map(([k, v]) => `<button data-m="${k}" class="${k === progRtM ? 'on' : ''}">${v[0]}</button>`).join('')}</div>
      <div class="pr-line" style="margin-top:10px"><span>Última vez</span><b class="num">${lastTxt}</b>${d !== null ? `<small class="${d >= 0 ? 'up' : 'down'}">${d >= 0 ? '+' : '−'}${fmt(Math.abs(d))}% vs la anterior</small>` : `<small>${ss.length} vez</small>`}</div>
      <p class="small muted" style="margin-top:8px">${cap(m[1])} en cada una de las ${ss.length} veces</p>${lineChart(pts, m[1])}`;
  }
  function renderProgress() {
    const m = progMonth || monthOf(dayKey()), pm = addMonth(m, -1), isNow = m === monthOf(dayKey());
    const cal = monthCalendar(m);
    const [from, to] = monthRange(m), [pf, pt0] = monthRange(pm);
    const dayN = parseKey(dayKey()).getDate(), pt = isNow ? (dayN < +pt0.slice(8) ? `${pm}-${pad(dayN)}` : pt0) : pt0;
    const cur = rangeStats(from, to), prev = rangeStats(pf, pt);
    const dl = (a, b) => { if (!(b > 0)) return '<div class="delta">—</div>'; const d = ((a - b) / b) * 100; return `<div class="delta ${d >= 0 ? 'up' : 'down'}">${d >= 0 ? '▲' : '▼'} ${fmt(Math.abs(d))}%</div>`; };
    // peso corporal
    const bw = state.body.slice().sort((a, b) => a.date.localeCompare(b.date));
    const lastW = bw.length ? bw[bw.length - 1].weight : P().weight;
    // ejercicios con historia
    const exIds = []; finished().forEach((s) => s.items.forEach((it) => { if (!exIds.includes(it.ex)) exIds.push(it.ex); }));
    if (!exIds.includes(progEx)) progEx = exIds[0] || '';
    const ex = progEx && exById(progEx);
    const series = progEx ? finished().filter((s) => s.items.some((it) => it.ex === progEx && doneSets(it).length)).map((s) => ({ x: shortDay(s.date), y: Math.round(itemBest(s.items.find((it) => it.ex === progEx)) * 10) / 10, s })) : [];
    const best = series.reduce((b, p) => (p.y > (b ? b.y : -1) ? p : b), null);
    const g = state.goals.weight;
    const exView = exIds.length ? `<select class="select" id="pg-ex">${exIds.map((id) => `<option value="${id}" ${id === progEx ? 'selected' : ''}>${esc(exById(id).name)}</option>`).join('')}</select>
        ${best ? `<div class="pr-line"><span>🏆 Tu récord</span><b class="num">${ex.type === 'peso' ? kg(best.y) : ex.type === 'tiempo' ? `${fmt(best.y)} min` : `${fmt(best.y)} reps`}</b><small>${fmtDay(best.s.date, { day: 'numeric', month: 'short' })}</small></div>` : ''}
        <p class="small muted" style="margin-top:8px">${ex.type === 'peso' ? 'Fuerza estimada (1RM) en cada sesión' : ex.type === 'tiempo' ? 'Minutos por sesión' : 'Máximo de repeticiones por sesión'}</p>
        ${lineChart(series.slice(-20), ex.name)}`
      : '<p class="empty">Termina tu primera sesión para ver cómo avanza cada ejercicio.</p>';
    const wView = `<div class="w-top"><b class="num" style="font-size:26px">${kg(lastW)}</b>${bw.length >= 2 ? ` <span class="small ${bw[bw.length - 1].weight - bw[0].weight > 0 ? 'up' : 'down'}">${bw[bw.length - 1].weight - bw[0].weight > 0 ? '+' : '−'}${kg(Math.abs(bw[bw.length - 1].weight - bw[0].weight))} desde ${shortDay(bw[0].date)}</span>` : ''}<button class="btn sm primary" id="pg-weigh">Registrar</button></div>
        ${g && g.target ? `<div class="goal" style="margin-top:10px"><div class="goal-top"><span>Meta: ${kg(g.target)}</span><button class="link" id="pg-goal">Editar</button></div><div class="bar"><i style="width:${g.start === g.target ? 100 : clamp(((g.start - lastW) / (g.start - g.target)) * 100, 0, 100)}%"></i></div><p class="small muted">${weightGoalReached() ? '¡Meta lograda! 🎯' : `Te faltan ${kg(Math.abs(g.target - lastW))}`}</p></div>` : '<button class="link" id="pg-goal" style="margin-top:8px">+ Ponerme una meta de peso</button>'}
        ${bw.length >= 2 ? lineChart(bw.slice(-30).map((x) => ({ x: shortDay(x.date), y: x.weight })), 'peso corporal') : '<p class="empty">Registra tu peso una vez por semana para ver la tendencia.</p>'}`;
    $('#tab-progress').innerHTML = `
      <div class="card">${ib('calendario')}
        <div class="mcal-h"><button class="ghost-ic" id="pg-prev" aria-label="Mes anterior">‹</button><div><b>${cap(monthName(m, !isNow))}</b><span>${cal.done} de ~${cal.goal} días entrenados</span></div><button class="ghost-ic" id="pg-next" aria-label="Mes siguiente" ${isNow ? 'disabled' : ''}>›</button></div>
        ${cal.html}</div>
      <div class="sec"><h3>${cap(monthName(m))} vs ${monthName(pm)}</h3>${isNow ? `<span class="small muted">al día ${dayN}</span>` : ''}<button class="link" id="pg-report">Ver reporte</button></div>
      <div class="tiles">
        <div class="tile">${ib('dias')}<span class="tile-l">Días activos</span><b class="big-n num">${cal.done}<small>/${cal.goal}</small></b><div class="bar"><i style="width:${Math.min(100, (cal.done / Math.max(1, cal.goal)) * 100)}%"></i></div></div>
        <div class="tile">${ib('sesiones')}<span class="tile-l">Sesiones</span><b class="big-n num">${cur.n}</b>${dl(cur.n, prev.n)}</div>
        <div class="tile">${ib('volumen')}<span class="tile-l">Volumen</span><b class="big-n num">${cur.vol >= 1000 ? fmt(cur.vol / 1000, 1) + '<small>k kg</small>' : fmt(cur.vol) + '<small> kg</small>'}</b>${dl(cur.vol, prev.vol)}</div>
        <div class="tile">${ib('records')}<span class="tile-l">Récords</span><b class="big-n num">${cur.prs}</b>${dl(cur.prs, prev.prs)}</div></div>
      <div class="sec"><h3>Tu avance</h3></div>
      <div class="card">${ib('avance')}<div class="seg" id="pg-view" style="margin-right:34px"><button data-v="ex" class="${progView === 'ex' ? 'on' : ''}">Ejercicios</button><button data-v="w" class="${progView === 'w' ? 'on' : ''}">Peso corporal</button></div>
        <div style="margin-top:12px">${progView === 'ex' ? exView : wView}</div></div>
      <div class="sec"><h3>Mis rutinas</h3></div>
      <div class="card">${ib('rutinas')}<div style="margin-right:34px">${routineStatsHtml()}</div></div>
      <div class="sec"><h3>Logros ${ib('logros')}</h3><span class="small muted">${Object.keys(state.achievements).length} de ${ACH.length}</span></div>
      <div class="card">${achievementsHtml()}</div>`;
    $('#pg-prev').addEventListener('click', () => { progMonth = addMonth(m, -1); renderProgress(); });
    $('#pg-next').addEventListener('click', () => { if (!isNow) { progMonth = addMonth(m, 1); renderProgress(); } });
    $('#pg-report').addEventListener('click', () => openMonthReport(m));
    $('#pg-view').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (!b) return; progView = b.dataset.v; renderProgress(); });
    const wb = $('#pg-weigh'); if (wb) wb.addEventListener('click', openWeigh);
    const gb = $('#pg-goal'); if (gb) gb.addEventListener('click', openGoals);
    const sel = $('#pg-ex'); if (sel) sel.addEventListener('change', () => { progEx = sel.value; renderProgress(); });
    const rs = $('#pg-rt'); if (rs) rs.addEventListener('change', () => { progRt = rs.value; renderProgress(); });
    const rm = $('#pg-rtm'); if (rm) rm.addEventListener('click', (e) => { const b = e.target.closest('[data-m]'); if (!b) return; progRtM = b.dataset.m; renderProgress(); });
  }
  function openWeigh() {
    const bw = state.body.slice().sort((a, b) => b.date.localeCompare(a.date));
    openSheet(`<div class="sheet-head"><h2>Peso corporal</h2></div>
      <div class="two"><label class="field"><span>Peso (kg)</span><input id="wg-w" inputmode="decimal" value="${fmt(bw.length ? bw[0].weight : P().weight, 1)}"></label><label class="field"><span>Fecha</span><input id="wg-d" type="date" value="${dayKey()}" max="${dayKey()}"></label></div>
      <p class="note">Pésate a la misma hora (idealmente en la mañana) para comparar mejor.</p>
      <button class="btn primary block" id="wg-ok" style="margin-top:10px">Guardar</button>
      ${bw.length ? `<div class="card list" style="margin-top:14px">${bw.slice(0, 10).map((x) => `<div class="list-row"><div class="grow"><b class="num">${kg(x.weight)}</b><span>${fmtDay(x.date, { day: 'numeric', month: 'short', year: 'numeric' })}</span></div><button class="ic-btn" data-wdel="${x.id}" aria-label="Eliminar">${ICON.x}</button></div>`).join('')}</div>` : ''}`, (b) => {
      $('#wg-ok', b).addEventListener('click', () => {
        const w = num($('#wg-w', b).value), d = $('#wg-d', b).value || dayKey();
        if (!(w > 20 && w < 400)) { toast('Revisa el peso'); return; }
        const ex = state.body.find((x) => x.date === d);
        if (ex) { ex.weight = w; touch(ex); } else state.body.push(touch({ id: uid(), date: d, weight: w }));
        if (d === dayKey() || d >= (state.body.map((x) => x.date).sort().pop() || '')) P().weight = w;
        save(); closeSheet(); toast('Peso registrado'); checkAchievements(); render();
      });
      $$('[data-wdel]', b).forEach((x) => x.addEventListener('click', () => { remove('body', x.dataset.wdel); save(); openWeigh(); render(); }));
    });
  }

  // =====================================================================
  // ---------- Ajustes ----------
  // =====================================================================
  function meIni() { const n = (P().name || (profile && profile.display_name) || (user && user.name) || '').trim(); return n ? n.split(/\s+/).slice(0, 2).map((w) => w[0].toUpperCase()).join('') : ''; }
  function renderMe() {
    const b = $('#btn-settings'); if (!b) return;
    const ph = P().photo, ini = meIni();
    b.classList.toggle('has-img', !!ph);
    b.style.backgroundImage = ph ? `url('${ph}')` : '';
    b.innerHTML = ph ? '' : ini ? `<span class="me-ini">${esc(ini)}</span>` : '<svg viewBox="0 0 24 24"><circle cx="12" cy="8.5" r="3.6"/><path d="M5 20c.8-3.6 3.6-5.6 7-5.6s6.2 2 7 5.6"/></svg>';
  }
  // foto de perfil: recortada al centro y comprimida (cabe en el respaldo y en la comunidad)
  function squarePhoto(file, size = 256) {
    return new Promise((ok, fail) => {
      const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => { const m = Math.min(img.width, img.height), cv = document.createElement('canvas'); cv.width = cv.height = size; cv.getContext('2d').drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, size, size); URL.revokeObjectURL(url); ok(cv.toDataURL('image/jpeg', 0.82)); };
      img.onerror = () => { URL.revokeObjectURL(url); fail(new Error('No se pudo leer la foto')); };
      img.src = url;
    });
  }
  async function setPhoto(file) {
    try {
      P().photo = file ? await squarePhoto(file) : '';
      save(); renderSettings(); renderMe();
      if (api && user && profile) {
        try { profile = await api.saveProfile({ username: profile.username, display_name: profile.display_name, avatar: file ? await squarePhoto(file, 160) : null }); toast(file ? 'Foto actualizada' : 'Foto quitada'); }
        catch (e) { toast(file ? 'Foto guardada en tu perfil; en la comunidad se verá pronto' : 'Foto quitada'); }
      } else toast(file ? 'Foto actualizada' : 'Foto quitada');
    } catch (e) { toast(e.message || 'No se pudo usar esa foto'); }
  }
  function renderSettings() {
    const p = P(), t = targets(), a = t.auto;
    const ph = P().photo, nm = (p.name || (profile && profile.display_name) || (user && user.name) || '').trim();
    $('#tab-settings').innerHTML = `<div class="pf-page" data-pf="cuenta" data-title="Cuenta" data-group=""><div class="pf-hero">
        <label class="pf-av ${ph ? 'has-img' : ''}" ${ph ? `style="background-image:url('${ph}')"` : ''} aria-label="Cambiar foto de perfil">${ph ? '' : esc(meIni() || '+')}<input type="file" accept="image/*" id="pf-photo" hidden><i><svg viewBox="0 0 24 24"><path d="M4 8h3l2-2h6l2 2h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg></i></label>
        <div><b>${esc(nm || 'Tu perfil')}</b><span>${user ? esc(user.email) + (profile ? ` · @${esc(profile.username)}` : '') : 'Sin cuenta · tus datos están solo en este teléfono'}</span>
        <span class="pf-acts"><label class="link">${ph ? 'Cambiar foto' : 'Poner foto'}<input type="file" accept="image/*" id="pf-photo2" hidden></label>${ph ? '<button class="link" id="pf-nophoto">Quitar</button>' : ''}</span></div></div>
      ${(accountHtml() || '<div class="card"><p class="small muted">Sin conexión al servidor.</p></div>').replace('<div class="sec"><h3>Cuenta</h3></div>', '')}
      </div><div class="pf-page" data-pf="metas" data-title="Metas" data-group="Preferencias">
      <div class="card">${goalsHtml() || '<p class="empty">Sin metas definidas.</p>'}<button class="btn block" id="s-goals" style="margin-top:10px">Editar metas</button></div>
      </div><div class="pf-page" data-pf="personales" data-title="Datos personales" data-group="Preferencias">
      <div class="card">
        <div class="set-row"><label for="s-name">Nombre</label><input id="s-name" value="${esc(p.name)}"></div>
        <div class="set-row"><label>Sexo</label><select data-p="sex"><option value="m" ${p.sex === 'm' ? 'selected' : ''}>Hombre</option><option value="f" ${p.sex === 'f' ? 'selected' : ''}>Mujer</option></select></div>
        <div class="set-row"><label>Edad</label><input data-p="age" inputmode="numeric" value="${p.age}"></div>
        <div class="set-row"><label>Estatura (cm)</label><input data-p="height" inputmode="numeric" value="${p.height}"></div>
        <div class="set-row"><label>Peso (kg)</label><input data-p="weight" inputmode="decimal" value="${fmt(p.weight, 1)}"></div>
        <div class="set-row"><label>Actividad</label><select data-p="activity">${ACTIVITY.map(([v, n]) => `<option value="${v}" ${p.activity === v ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
      </div>
      </div><div class="pf-page" data-pf="entreno" data-title="Objetivo y entreno" data-group="Preferencias">
      <div class="card">
        <div class="set-row"><label>Objetivo</label><select data-p="goal">${D.GOALS.map(([v, n]) => `<option value="${v}" ${p.goal === v ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
        <div class="set-row"><label>Días por semana</label><select data-p="days">${[2, 3, 4, 5, 6].map((v) => `<option value="${v}" ${p.days === v ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
        <div class="set-row"><label>Dónde entrenas</label><select data-p="place"><option value="gym" ${p.place === 'gym' ? 'selected' : ''}>Gimnasio</option><option value="casa" ${p.place === 'casa' ? 'selected' : ''}>Casa</option></select></div>
        <div class="set-row"><label>Nivel</label><select data-p="level">${[['nuevo', 'Empezando'], ['intermedio', 'Intermedio'], ['avanzado', 'Avanzado']].map(([v, n]) => `<option value="${v}" ${p.level === v ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
        <div class="set-row"><label>Descanso por defecto (s)</label><input data-p="rest" inputmode="numeric" value="${p.rest}"></div>
      </div>
      </div><div class="pf-page" data-pf="alimentacion" data-title="Alimentación" data-group="Preferencias">
      <div class="card">
        <div class="seg" id="s-mode"><button data-m="simple" class="${p.foodMode === 'simple' ? 'on' : ''}">Porciones simples</button><button data-m="macros" class="${p.foodMode === 'macros' ? 'on' : ''}">Macros y calorías</button></div>
        <p class="note">${p.foodMode === 'simple' ? 'Marcas porciones por grupo (proteínas, verduras, frutas…) sin contar calorías.' : 'Registras gramos y ves calorías, proteína, carbohidratos y grasas.'}</p>
        <p class="small" style="margin:14px 2px 4px"><b>Meta diaria</b> <span class="muted">(${state.custom.kcal || state.custom.p || state.custom.c || state.custom.f ? 'personalizada' : 'calculada para ti'})</span></p>
        <div class="set-row"><label>Calorías</label><input data-c="kcal" inputmode="numeric" value="${state.custom.kcal || ''}" placeholder="${a.kcal}"></div>
        <div class="set-row"><label>Proteína (g)</label><input data-c="p" inputmode="numeric" value="${state.custom.p || ''}" placeholder="${a.p}"></div>
        <div class="set-row"><label>Carbohidratos (g)</label><input data-c="c" inputmode="numeric" value="${state.custom.c || ''}" placeholder="${a.c}"></div>
        <div class="set-row"><label>Grasas (g)</label><input data-c="f" inputmode="numeric" value="${state.custom.f || ''}" placeholder="${a.f}"></div>
        <p class="note">Calculado con tu metabolismo basal (${fmt(a.bmr)} kcal, fórmula Mifflin-St Jeor) y tu actividad (${fmt(a.tdee)} kcal). Es una estimación: deja un campo vacío para usar el cálculo automático. Si tienes una condición de salud, sigue lo que te indique tu nutricionista o médico.</p>
      </div>
      </div><div class="pf-page" data-pf="tema" data-title="Tema" data-group="App">
      <div class="card"><div class="seg" id="s-theme">${[['dark', 'Oscuro'], ['light', 'Claro']].map(([v, n]) => `<button data-t="${v}" class="${(localStorage.getItem('sigma-fit-theme') === 'light' ? 'light' : 'dark') === v ? 'on' : ''}">${n}</button>`).join('')}</div></div>
      </div><div class="pf-page" data-pf="privacidad" data-title="Privacidad y seguridad" data-group="App">
      <details class="card howto"><summary>Quién puede ver tus datos</summary><ul>
        <li><b>Tus entrenamientos, comidas y medidas</b> se guardan en tu teléfono y, si tienes cuenta, en la nube <b>cifrados con tu contraseña</b>. Nadie más puede leerlos, ni el administrador.</li>
        <li><b>La comunidad</b> es pública para quienes tienen cuenta: tu nombre, usuario, foto de perfil y lo que publicas.</li>
        <li>Puedes dejar de compartir tus entrenos en Comunidad → Editar perfil, y borrar tu cuenta cuando quieras.</li></ul></details>
      <div class="card"><button class="btn block danger" id="s-wipe">Borrar todo de este teléfono</button></div>
      </div><div class="pf-page" data-pf="datos" data-title="Datos y respaldo" data-group="App">
      <div class="card">
        <p class="small muted">${user ? 'Tus datos están en este teléfono y respaldados cifrados en tu cuenta.' : 'Sin cuenta, todo se guarda solo en este teléfono. Exporta un respaldo de vez en cuando.'}</p>
        <div class="row-btns"><button class="btn" id="s-export">Exportar respaldo</button><button class="btn" id="s-import">Importar</button></div>
        <input type="file" id="s-file" accept="application/json,.json" class="hidden">
        <button class="btn block" id="s-phi" style="margin-top:8px">Traer agua, sueño y ánimo desde Deltask</button>
        ${OLD_HOME ? '' : '<button class="btn block" id="s-tcode" style="margin-top:8px">Traer datos con un código de traspaso</button>'}
      </div>
      </div><div class="pf-page" data-pf="acerca" data-title="Acerca de Sigma Fit" data-group="App">
      <div class="card"><button class="btn block" id="s-news">Ver novedades de la app</button></div>
      <div class="sec"><h3>Apoya el proyecto</h3></div>
      <div class="card"><p class="small muted">Sigma Fit es gratis y sin publicidad. Si te sirve, cuéntalo en una opinión o ayuda a mantenerla.</p>
        <div class="row-btns"><a class="btn" href="https://matinavea-lab.github.io/apps/sigma-fit/#opiniones" target="_blank" rel="noopener">Dejar una opinión</a><a class="btn primary hidden" data-donate target="_blank" rel="noopener">Aportar</a></div></div>
      <p class="note" style="text-align:center;margin:18px 0">Sigma Fit · parte de <a href="https://matinavea-lab.github.io/" style="color:var(--accent)">matinavea-lab</a></p></div>`;
    if (window.PfPanel) PfPanel.refresh();
    bindAccount($('#tab-settings'));
    applySupport($('#tab-settings'));
    $('#s-goals').addEventListener('click', openGoals);
    ['#pf-photo', '#pf-photo2'].forEach((sel) => { const inp = $(sel); if (inp) inp.addEventListener('change', () => { if (inp.files[0]) setPhoto(inp.files[0]); }); });
    const np = $('#pf-nophoto'); if (np) np.addEventListener('click', () => setPhoto(null));
    $('#s-name').addEventListener('change', (e) => { p.name = e.target.value.trim(); save(); });
    $$('[data-p]').forEach((x) => x.addEventListener('change', () => {
      const k = x.dataset.p, v = x.value;
      p[k] = ['age', 'height', 'days', 'rest'].includes(k) ? parseInt(v, 10) || p[k] : ['weight', 'activity'].includes(k) ? num(v) || p[k] : v;
      save(); renderSettings(); toast('Guardado');
    }));
    $$('[data-c]').forEach((x) => x.addEventListener('change', () => { state.custom[x.dataset.c] = Math.max(0, parseInt(x.value, 10) || 0); save(); renderSettings(); }));
    $('#s-mode').addEventListener('click', (e) => { const b = e.target.closest('[data-m]'); if (!b) return; p.foodMode = b.dataset.m; save(); renderSettings(); });
    $('#s-theme').addEventListener('click', (e) => { const b = e.target.closest('[data-t]'); if (!b) return; setTheme(b.dataset.t); renderSettings(); });
    $('#s-news').addEventListener('click', () => { closeSheet(); setTimeout(() => window.showNews && showNews({ all: true }), 80); });
    $('#s-export').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(state, null, 1)], { type: 'application/json' });
      const a2 = document.createElement('a'); a2.href = URL.createObjectURL(blob); a2.download = `sigma-fit-respaldo-${dayKey()}.json`; a2.click(); setTimeout(() => URL.revokeObjectURL(a2.href), 2000);
    });
    $('#s-import').addEventListener('click', () => $('#s-file').click());
    $('#s-phi').addEventListener('click', importFromPhi);
    const tcb = $('#s-tcode'); if (tcb) tcb.addEventListener('click', () => openReceiveTransfer());
    $('#s-file').addEventListener('change', async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try {
        const data = JSON.parse(await f.text());
        if (!data || !data.profile) throw new Error();
        if (!confirm('¿Reemplazar los datos de este teléfono por los del respaldo? Se guarda una copia de lo actual por si acaso.')) return;
        try { localStorage.setItem(`${KEY}-antes-de-importar-${Date.now()}`, JSON.stringify(state)); } catch (er) {}
        state = migrate(data); save(); toast('Respaldo importado'); go('home');
      } catch (er) { toast('Ese archivo no es un respaldo de Sigma Fit'); }
    });
    $('#s-wipe').addEventListener('click', () => {
      if (!confirm('¿Borrar todos tus entrenamientos, comidas y ajustes de este teléfono? No se puede deshacer.')) return;
      if (!confirm('Última confirmación: se borrará todo.')) return;
      localStorage.removeItem(KEY); state = defaults(); go('home'); openOnboarding();
    });
  }
  function setTheme(t) {
    try { if (t === 'dark') localStorage.removeItem('sigma-fit-theme'); else localStorage.setItem('sigma-fit-theme', t); } catch (e) {}
    if (t === 'dark') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = t;
    const light = t === 'light';
    $('meta[name=theme-color]').setAttribute('content', light ? '#FFFFFF' : '#000000');
  }

  // =====================================================================
  // ---------- Dibujos de ejercicios: monito propio + mapa muscular ----------
  // =====================================================================
  const FIG = window.SIGMA_FIG || { has: () => false, svg: () => '' }, MUS = window.SIGMA_MUS;
  function thumbHtml(id, cls = 'ex-thumb') {
    const ex = exById(id);
    return FIG.has(id) ? `<span class="${cls} fxw">${FIG.svg(id, { still: 1, label: ex.name })}</span>` : `<span class="${cls} ph">${esc(muscleName(ex.muscle)).charAt(0)}</span>`;
  }
  function openExercise(id) {
    const ex = exById(id), mt = MUS ? MUS.text(id, ex.muscle) : { p: [], s: [] };
    openSheet(`<div class="sheet-head"><h2>${esc(ex.name)}</h2></div><p class="muted small">${muscleName(ex.muscle)} · ${esc(ex.equip || 'propio')}</p>
      <div class="exfig-box"><div class="exfig-anim">${FIG.svg(id, { label: ex.name })}</div><div class="exfig-map">${MUS ? MUS.svg(id, ex.muscle) : ''}</div></div>
      <div class="mm-leg"><span><i></i>Principal: ${esc(mt.p.join(', ') || muscleName(ex.muscle))}</span>${mt.s.length ? `<span><i class="s"></i>Secundarios: ${esc(mt.s.join(', '))}</span>` : ''}</div>`);
  }
  document.addEventListener('click', (e) => { const t = e.target.closest('[data-exinfo]'); if (t) { e.stopPropagation(); openExercise(t.dataset.exinfo); } }, true);

  // aviso: lo que hoy no se puede como app web, y cómo ayudar a lograrlo
  function futureNote(txt) {
    return `<div class="future"><b>Esto es lo que permite hoy una app web</b><p>${txt} Más adelante queremos llevar Sigma Fit a la App Store y a Google Play, donde sí es posible. Tu opinión y tus aportes nos ayudan a llegar ahí.</p>
      <div class="row-btns"><a class="btn sm" href="https://matinavea-lab.github.io/apps/sigma-fit/#opiniones" target="_blank" rel="noopener">Dejar una opinión</a><a class="btn sm primary hidden" data-donate target="_blank" rel="noopener">Aportar</a></div></div>`;
  }
  // =====================================================================
  // ---------- Deportes y actividad (manual, GPS e importación del reloj) ----------
  // =====================================================================
  // [id, nombre, emoji, MET suave/moderada/intensa, tipo: ruta (GPS) | cancha (mapa de calor) | ''] — MET del Compendium of Physical Activities
// pictogramas de un color (trazo con currentColor)
  const SP = {
    ball: '<circle cx="12" cy="12" r="9"/><path d="M12 8.3l3.2 2.3-1.2 3.7h-4l-1.2-3.7zM12 3v5.3M15.2 10.6l5-1.6M14 14.3l2.9 4.2M10 14.3l-2.9 4.2M8.8 10.6l-5-1.6"/>',
    goal: '<path d="M3 19V6h18v13M3 6l3 3h12l3-3M6 9v10M18 9v10M10 9v10M14 9v10M6 13h12"/>',
    basket: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18M5.8 5.6c2.9 3.2 2.9 9.6 0 12.8M18.2 5.6c-2.9 3.2-2.9 9.6 0 12.8"/>',
    tennis: '<circle cx="12" cy="12" r="9"/><path d="M5.4 5.8c3.3 3.3 3.3 9.1 0 12.4M18.6 5.8c-3.3 3.3-3.3 9.1 0 12.4"/>',
    padel: '<ellipse cx="12" cy="8.5" rx="6" ry="6.2"/><path d="M12 14.7v6.8M10.6 21.5h2.8"/><path class="d" d="M10 6.5h.01M14 6.5h.01M12 8.5h.01M10 10.5h.01M14 10.5h.01"/>',
    volley: '<circle cx="12" cy="12" r="9"/><path d="M12 3c-1.2 4 0 7 3.2 9M12 12c-3 2.1-6 2.6-8.8 1.6M12 12c.2 3.6 2 6.5 4.8 8"/>',
    run: '<circle class="f" cx="15" cy="4.5" r="1.9"/><path d="M13.5 8.5L10 11.5l2.8 2.6-1.6 6M13.5 8.5l2.6 3.4 3.4.6M10 11.5l-3.8-.4M12.8 14.1l3.6 1.6.9 4"/>',
    walk: '<circle class="f" cx="12" cy="4.5" r="1.9"/><path d="M12 8.5v6l-2.2 5.8M12 14.5l2.6 5.8M12 9.5l-3.2 3.4M12 9.5l3 2.8"/>',
    bike: '<circle cx="6" cy="16" r="3.6"/><circle cx="18" cy="16" r="3.6"/><path d="M6 16l4-7h5.5L18 16M10 9l3.2 7H6M14 6h2.4"/>',
    hike: '<path d="M2.5 19.5l6.5-11 4 6.5 2.5-3.5 6 8z"/><path d="M8 12.5l1-1.6 1.2 2"/>',
    swim: '<circle class="f" cx="17" cy="7" r="1.9"/><path d="M4 12.5l5-3.8 3.4 3.3M3 17c1.8 0 1.8-1.4 4.5-1.4S9.6 17 12 17s2.4-1.4 4.5-1.4S19 17 21 17M3 20.5c1.8 0 1.8-1.4 4.5-1.4s2.1 1.4 4.5 1.4 2.4-1.4 4.5-1.4 2.5 1.4 4.5 1.4"/>',
    climb: '<rect x="7" y="3" width="10" height="18" rx="5"/><path d="M12 7.5v6M10 11.5l2 2 2-2"/>',
    yoga: '<circle class="f" cx="12" cy="4.6" r="1.9"/><path d="M12 8.3v5M6.5 10.5l5.5 2.8 5.5-2.8M4.5 18.5c3-2 5.2-3 7.5-3s4.5 1 7.5 3z"/>',
    dance: '<path d="M9 17.5V6l10-2v11.5"/><circle cx="7" cy="17.5" r="2.2"/><circle cx="17" cy="15.5" r="2.2"/>',
    box: '<path d="M7 10.5V7.5A4.5 4.5 0 0 1 11.5 3h2A4.5 4.5 0 0 1 18 7.5V12a5 5 0 0 1-5 5H9.5A2.5 2.5 0 0 1 7 14.5zM7 10.5h5.5M9.5 17v4h7v-5.5"/>',
    medal: '<circle cx="12" cy="15" r="5.2"/><path d="M8.5 3l3.5 6.8L15.5 3M7 3h10"/>',
  };
  const spSvg = (k) => `<svg class="sp-ic" viewBox="0 0 24 24" aria-hidden="true">${SP[k] || SP.medal}</svg>`;
  // [id, nombre, ícono, MET suave/moderada/intensa, tipo: ruta (GPS) | cancha (mapa de calor) | ''] — MET del Compendium of Physical Activities
  const SPORTS = [
    ['futbol', 'Fútbol', 'ball', [7, 8, 10], 'cancha'], ['futbolito', 'Futbolito', 'goal', [7, 8, 10], 'cancha'],
    ['basquet', 'Básquetbol', 'basket', [6, 6.5, 8], 'cancha'], ['tenis', 'Tenis', 'tennis', [5, 7, 8], 'cancha'],
    ['padel', 'Pádel', 'padel', [5, 6, 7], 'cancha'], ['voleibol', 'Vóleibol', 'volley', [3, 4, 6], 'cancha'],
    ['trote', 'Trote', 'run', [7, 9.8, 11.5], 'ruta'], ['caminata', 'Caminata', 'walk', [3, 3.5, 4.3], 'ruta'],
    ['bicicleta', 'Bicicleta', 'bike', [4, 6.8, 10], 'ruta'], ['senderismo', 'Senderismo', 'hike', [5.3, 6, 7.8], 'ruta'],
    ['natacion', 'Natación', 'swim', [5.8, 7, 9.8], ''], ['escalada', 'Escalada', 'climb', [5, 7, 8], ''],
    ['yoga', 'Yoga o pilates', 'yoga', [2.5, 3, 4], ''], ['baile', 'Baile', 'dance', [4, 5.5, 7.3], ''],
    ['combate', 'Boxeo o artes marciales', 'box', [6, 7.8, 10.3], ''], ['otro', 'Otro deporte', 'medal', [4, 6, 8], ''],
  ].map(([id, name, ik, met, kind]) => ({ id, name, ic: spSvg(ik), met, kind }));
  // lista para elegir deporte: pictograma + nombre + marca
  const sportList = (list, sel, id) => `<div class="sport-list" ${id ? `id="${id}"` : ''}>${list.map((s) => `<button type="button" class="sport-li ${s.id === sel ? 'on' : ''}" data-s="${s.id}">${s.ic}<span>${esc(s.name)}</span><i aria-hidden="true">✓</i></button>`).join('')}</div>`;
  const sportById = (id) => SPORTS.find((s) => s.id === id) || SPORTS[SPORTS.length - 1];
  const INTENS = [['suave', 'Suave'], ['moderada', 'Moderada'], ['intensa', 'Intensa']];
  function kcalInfo(sport, intensity) {
    const s = sportById(sport), i = Math.max(0, INTENS.findIndex((x) => x[0] === intensity)), w = latestWeight();
    return `<p><b>Cómo se calcula</b></p><p>Calorías = MET × tu peso × horas.</p>
      <p>El MET indica cuánta energía gasta cada actividad comparada con estar en reposo. Los valores vienen del <i>Compendium of Physical Activities</i>, una tabla de referencia usada en investigación. ${esc(s.name)} en intensidad ${INTENS[i][1].toLowerCase()} es ${String(s.met[i]).replace('.', ',')} MET; con tu peso (${kg(w)}), una hora son unas ${fmt(Math.round(s.met[i] * w))} kcal.</p>
      <p>En trote, caminata y bici con GPS se usa tu velocidad real. Es una estimación: un reloj o la app de salud de tu celular miden tu ritmo cardiaco y suelen ser más precisos. Si tienes ese dato, escríbelo en el campo de calorías.</p>`;
  }
  const kcalFor = (sport, intensity, min) => Math.round(sportById(sport).met[Math.max(0, INTENS.findIndex((x) => x[0] === intensity))] * latestWeight() * (min / 60));
  // con GPS: MET según la velocidad real
  function kcalBySpeed(sport, km, min) {
    const kmh = min ? km / (min / 60) : 0;
    let met;
    if (sport === 'trote') met = Math.max(6, kmh);
    else if (sport === 'bicicleta') met = kmh < 16 ? 4 : kmh < 19 ? 6.8 : kmh < 22 ? 8 : kmh < 25 ? 10 : 12;
    else if (sport === 'caminata') met = kmh < 4.5 ? 3.5 : 4.3;
    else met = sportById(sport).met[1];
    return Math.round(met * latestWeight() * (min / 60));
  }
  const fmtDur = (min) => { const h = Math.floor(min / 60), m = Math.round(min % 60); return h ? `${h} h ${pad(m)} min` : `${m} min`; };
  const paceStr = (min, km) => { if (!km) return '—'; const p = min / km, m = Math.floor(p), s = Math.round((p - m) * 60); return `${m}:${pad(s === 60 ? 59 : s)} /km`; };
  function hav(a, b) { const R = 6371, dLa = ((b[0] - a[0]) * Math.PI) / 180, dLo = ((b[1] - a[1]) * Math.PI) / 180, la1 = (a[0] * Math.PI) / 180, la2 = (b[0] * Math.PI) / 180; const x = Math.sin(dLa / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); }
  function routeKm(pts) { let d = 0; for (let i = 1; i < pts.length; i++) if (!pts[i][4]) d += hav(pts[i - 1], pts[i]); return d; } // pts[i][4] = 1 marca un salto (pausa)
  function gainM(pts) { let g = 0; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1][3], b = pts[i][3]; if (a != null && b != null && b > a) g += b - a; } return Math.round(g); }
  function downsample(arr, max) { if (arr.length <= max) return arr; const step = arr.length / max, out = []; for (let i = 0; i < max; i++) out.push(arr[Math.floor(i * step)]); out.push(arr[arr.length - 1]); return out; }
  const roundPt = (p) => [Math.round(p[0] * 1e5) / 1e5, Math.round(p[1] * 1e5) / 1e5, p[2], p[3] != null ? Math.round(p[3]) : null, p[4] ? 1 : 0];
  const actDates = () => state.activities.map((a) => a.date);
  const totalKm = () => state.activities.reduce((s, a) => s + (a.km || 0), 0);
  function saveActivity(a) {
    const act = touch({ id: uid(), ...a });
    state.activities.push(act); save(); checkAchievements();
    return act;
  }

  // mini mapa de la ruta en SVG (sin internet), estilo Strava
  function routeSvg(pts, cls = 'route-svg') {
    const p = (pts || []).filter((x) => x && x[0] != null);
    if (p.length < 2) return '';
    const lat0 = p.reduce((s, x) => s + x[0], 0) / p.length, k = Math.cos((lat0 * Math.PI) / 180);
    const xs = p.map((x) => x[1] * k), ys = p.map((x) => -x[0]);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    const w = maxX - minX || 1e-6, h = maxY - minY || 1e-6, sc = 92 / Math.max(w, h);
    const ox = (100 - w * sc) / 2, oy = (100 - h * sc) / 2;
    const d = p.map((x, i) => `${i && !x[4] ? 'L' : 'M'}${(ox + (xs[i] - minX) * sc).toFixed(1)},${(oy + (ys[i] - minY) * sc).toFixed(1)}`).join('');
    return `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true"><path d="${d}"/></svg>`;
  }

  // Deslizar a la izquierda para eliminar (actividades y sesiones)
  function swipeRow(list, id, inner) { return `<div class="sw" data-swl="${list}" data-swid="${id}"><button class="sw-del" type="button" aria-label="Eliminar">Eliminar</button><div class="sw-in">${inner}</div></div>`; }
  let swX = 0, swY = 0, swEl = null, swDx = 0, swMoved = false;
  const closeSwipes = (except) => $$('.sw.open').forEach((x) => { if (x !== except) { x.classList.remove('open'); x.querySelector('.sw-in').style.transform = ''; } });
  document.addEventListener('touchstart', (e) => { const w = e.target.closest('.sw'); if (!w || e.target.closest('.sw-del')) return; swEl = w; swX = e.touches[0].clientX; swY = e.touches[0].clientY; swDx = 0; swMoved = false; closeSwipes(w); }, { passive: true });
  document.addEventListener('touchmove', (e) => {
    if (!swEl) return;
    const dx = e.touches[0].clientX - swX, dy = e.touches[0].clientY - swY;
    if (!swMoved && Math.abs(dy) > Math.abs(dx)) { swEl = null; return; }
    if (Math.abs(dx) > 6) swMoved = true;
    const base = swEl.classList.contains('open') ? -96 : 0;
    swDx = Math.min(0, Math.max(-120, base + dx));
    swEl.querySelector('.sw-in').style.transition = 'none';
    swEl.querySelector('.sw-in').style.transform = `translateX(${swDx}px)`;
  }, { passive: true });
  document.addEventListener('touchend', () => {
    if (!swEl) return;
    const inn = swEl.querySelector('.sw-in'); inn.style.transition = '';
    const open = swDx < -48; swEl.classList.toggle('open', open); inn.style.transform = open ? 'translateX(-96px)' : '';
    if (swMoved) { swEl.dataset.justSwiped = '1'; setTimeout(() => { if (swEl) delete swEl.dataset.justSwiped; }, 350); }
    swEl = null;
  });
  document.addEventListener('click', (e) => {
    const del = e.target.closest('.sw-del');
    if (del) {
      const w = del.closest('.sw'), list = w.dataset.swl, id = w.dataset.swid;
      remove(list, id); save(); toast(list === 'activities' ? 'Actividad eliminada' : 'Sesión eliminada'); render(); return;
    }
    const w = e.target.closest('.sw');
    if (w && (w.dataset.justSwiped || w.classList.contains('open'))) { e.stopPropagation(); e.preventDefault(); if (!w.dataset.justSwiped) closeSwipes(); }
    else if (!w) closeSwipes();
  }, true);

  // Leaflet (mapas) se carga solo cuando se necesita
  let leafletP = null;
  function loadLeaflet() {
    if (window.L && window.L.heatLayer) return Promise.resolve(window.L);
    if (leafletP) return leafletP;
    const css = (h) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = h; document.head.appendChild(l); };
    const js = (src) => new Promise((ok, ko) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = ko; document.head.appendChild(s); });
    css('https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css');
    leafletP = js('https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js').then(() => js('https://cdn.jsdelivr.net/npm/leaflet.heat@0.2.0/dist/leaflet-heat.js')).then(() => window.L).catch((e) => { leafletP = null; throw e; });
    return leafletP;
  }
  function baseMap(el, opts = {}) {
    const L = window.L, light = document.documentElement.dataset.theme === 'light';
    el.classList.toggle('dark-tiles', !light);
    const map = L.map(el, { zoomControl: false, attributionControl: true, ...opts });
    map.attributionControl.setPrefix(false);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map);
    return map;
  }
  const accentColor = () => getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#3EDC97';

  // ---------- Registrar actividad (manual) ----------
  function openActivityForm(pre = {}) {
    let sport = pre.sport || 'futbolito', inten = pre.intensity || 'moderada';
    const draw = () => openSheet(`<div class="sheet-head"><h2>${pre.id ? 'Editar actividad' : 'Registrar actividad'}</h2></div>
      ${sportList(SPORTS, sport, 'af-sport')}
      <div class="two"><label class="field"><span>Fecha</span><input id="af-date" type="date" value="${pre.date || dayKey()}" max="${dayKey()}"></label><label class="field"><span>Duración (min)</span><input id="af-min" inputmode="numeric" value="${pre.min || 60}"></label></div>
      <p class="small muted" style="margin:4px 2px 8px">Intensidad</p><div class="seg" id="af-int">${INTENS.map(([v, n]) => `<button data-v="${v}" class="${v === inten ? 'on' : ''}">${n}</button>`).join('')}</div>
      ${sportById(sport).kind === 'ruta' ? `<label class="field"><span>Distancia (km, opcional)</span><input id="af-km" inputmode="decimal" value="${pre.km ? fmt(pre.km, 2) : ''}"></label>` : ''}
      <label class="field"><span>Nota (opcional)</span><input id="af-note" maxlength="120" value="${esc(pre.note || '')}" placeholder="Ej: partido con los de la pega, ganamos 5-3"></label>
      <div class="field kcal-field"><span class="kcal-lab">Calorías (kcal) <button type="button" class="info-btn" id="af-info" aria-label="Cómo se calculan las calorías" aria-expanded="false">i</button></span>
        <input id="af-kcal-in" inputmode="numeric" value="${pre.kcal || ''}"><p class="small muted" id="af-kcal-hint"></p></div>
      <div class="info-box" id="af-info-box" hidden>${kcalInfo(sport, inten)}</div>
      <button class="btn primary block" id="af-ok">Guardar</button>`, (b) => {
      let kcalSet = !!pre.kcalSet || (!!pre.id && pre.source !== 'manual');
      const upd = () => {
        const m = num($('#af-min', b).value), est = kcalFor(sport, inten, m);
        if (!kcalSet) $('#af-kcal-in', b).value = est || '';
        $('#af-kcal-hint', b).innerHTML = kcalSet ? `Estimado por Sigma: ${fmt(est)} kcal · <button type="button" class="link" id="af-kcal-reset">usar estimado</button>` : 'Estimado según tu peso, el deporte y la intensidad. Si tu reloj o el celular te dio otro valor, escríbelo aquí.';
        const rs = $('#af-kcal-reset', b); if (rs) rs.addEventListener('click', () => { kcalSet = false; upd(); });
        $('#af-info-box', b).innerHTML = kcalInfo(sport, inten);
      };
      $('#af-kcal-in', b).addEventListener('input', () => { kcalSet = true; const m = num($('#af-min', b).value); $('#af-kcal-hint', b).innerHTML = `Estimado por Sigma: ${fmt(kcalFor(sport, inten, m))} kcal · <button type="button" class="link" id="af-kcal-reset">usar estimado</button>`; const rs = $('#af-kcal-reset', b); if (rs) rs.addEventListener('click', () => { kcalSet = false; upd(); }); });
      $('#af-info', b).addEventListener('click', (e) => { const box = $('#af-info-box', b); box.hidden = !box.hidden; e.currentTarget.setAttribute('aria-expanded', String(!box.hidden)); });
      $('#af-sport', b).addEventListener('click', (e) => { const x = e.target.closest('[data-s]'); if (!x) return; pre = { ...pre, date: $('#af-date', b).value, min: num($('#af-min', b).value), note: $('#af-note', b).value, kcal: kcalSet ? num($('#af-kcal-in', b).value) : 0, kcalSet }; sport = x.dataset.s; draw(); });
      $('#af-int', b).addEventListener('click', (e) => { const x = e.target.closest('[data-v]'); if (!x) return; inten = x.dataset.v; $$('#af-int button', b).forEach((y) => y.classList.toggle('on', y === x)); upd(); });
      $('#af-min', b).addEventListener('input', upd);
      $('#af-ok', b).addEventListener('click', () => {
        const min = num($('#af-min', b).value);
        if (!(min > 0 && min < 1440)) { toast('Revisa la duración'); return; }
        const km = $('#af-km', b) ? num($('#af-km', b).value) : 0;
        const kin = Math.round(num($('#af-kcal-in', b).value));
        if (kcalSet && !(kin > 0 && kin < 10000)) { toast('Revisa las calorías'); return; }
        const data = { sport, date: $('#af-date', b).value || dayKey(), min, intensity: inten, kcal: kcalSet ? kin : kcalFor(sport, inten, min), kcalSet, km: km || 0, note: $('#af-note', b).value.trim(), source: pre.source || 'manual' };
        if (pre.id) { const a = state.activities.find((x) => x.id === pre.id); Object.assign(a, data); touch(a); save(); }
        else saveActivity(data);
        closeSheet(); toast(`${sportById(sport).name} registrado`); render();
      });
      upd();
    });
    draw();
  }

  // ---------- Seguimiento con GPS (trote, caminata, bici) ----------
  const TRK = 'sigma-track';
  let trk = null, trkWatch = null, trkTimer = null, trkMap = null, trkLine = null, wakeLock = null;
  function trkSave() { try { localStorage.setItem(TRK, JSON.stringify(trk)); } catch (e) {} }
  const trkElapsed = () => { if (!trk) return 0; const now = trk.paused ? trk.pausedAt : Date.now(); return Math.max(0, now - trk.start - trk.pausedMs); };
  async function keepAwake() { try { if ('wakeLock' in navigator) { wakeLock = await navigator.wakeLock.request('screen'); } } catch (e) {} }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && trk && !trk.paused) keepAwake(); });
  function startTracking() {
    if (!('geolocation' in navigator)) { toast('Este teléfono no permite usar el GPS aquí'); return; }
    let sport = 'trote';
    openSheet(`<div class="sheet-head"><h2>Salir con GPS</h2></div>
      ${sportList(SPORTS.filter((s) => s.kind === 'ruta'), sport)}
      ${futureNote('En iPhone, el GPS registra solo con Sigma Fit abierta y la pantalla encendida: la mantendré encendida mientras dure la actividad (bájale el brillo para ahorrar batería). Si bloqueas el teléfono, esa parte de la ruta no se registra.')}
      <button class="btn primary block" id="tk-go">Empezar</button>`, (b) => {
      applySupport(b);
      $$('[data-s]', b).forEach((x) => x.addEventListener('click', () => { sport = x.dataset.s; $$('[data-s]', b).forEach((y) => y.classList.toggle('on', y === x)); }));
      $('#tk-go', b).addEventListener('click', () => {
        closeSheet();
        trk = { sport, start: Date.now(), paused: false, pausedAt: 0, pausedMs: 0, pts: [], gap: false };
        trkSave(); showTracker();
      });
    });
  }
  function showTracker() {
    let ov = $('#tracker');
    if (!ov) { ov = document.createElement('div'); ov.id = 'tracker'; ov.className = 'tracker'; document.body.appendChild(ov); }
    const s = sportById(trk.sport);
    ov.innerHTML = `<div class="tk-map" id="tk-map">${routeSvg(trk.pts, 'route-svg big')}</div>
      <div class="tk-top"><span class="tk-chip">${s.ic} ${esc(s.name)}</span><span id="tk-gps" class="tk-chip tk-gps">Buscando GPS…</span></div>
      <button class="tk-center" id="tk-center" aria-label="Centrar en mi ubicación"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/><circle cx="12" cy="12" r="7.5"/></svg></button>
      <div class="tk-panel">
        <div class="tk-status" id="tk-status">${trk.paused ? 'En pausa' : 'Registrando'}</div>
        <div class="tk-main"><div><b class="num" id="tk-time">0:00</b><span>tiempo</span></div><div><b class="num" id="tk-km">0,00</b><span>kilómetros</span></div></div>
        <div class="tk-stats"><div><b class="num" id="tk-pace">—</b><span>${trk.sport === 'bicicleta' ? 'km/h' : 'ritmo /km'}</span></div><div><b class="num" id="tk-kcal">0</b><span>kcal</span></div></div>
        <div class="tk-btns"><button class="tk-btn" id="tk-pause" aria-label="Pausa">${trk.paused ? '▶' : '❚❚'}<span>${trk.paused ? 'Seguir' : 'Pausa'}</span></button><button class="tk-btn end" id="tk-end" aria-label="Terminar">■<span>Terminar</span></button></div>
        <p class="tk-hint">Mantén Sigma Fit abierta; bloquear el teléfono pausa el registro.</p>
      </div>`;
    document.body.classList.add('locked');
    $('#tk-pause').addEventListener('click', () => {
      if (trk.paused) { trk.pausedMs += Date.now() - trk.pausedAt; trk.paused = false; trk.gap = true; keepAwake(); }
      else { trk.paused = true; trk.pausedAt = Date.now(); }
      $('#tk-pause').innerHTML = `${trk.paused ? '▶' : '❚❚'}<span>${trk.paused ? 'Seguir' : 'Pausa'}</span>`; $('#tk-status').textContent = trk.paused ? 'En pausa' : 'Registrando'; $('#tracker').classList.toggle('paused', trk.paused); trkSave(); tickTracker();
    });
    $('#tk-end').addEventListener('click', finishTracking);
    $('#tk-center').addEventListener('click', () => { follow = true; if (trkHere) placeMe(trkHere); });
    if (trk.paused) ov.classList.add('paused');
    keepAwake();
    clearInterval(trkTimer); trkTimer = setInterval(tickTracker, 1000);
    if (trkWatch == null) trkWatch = navigator.geolocation.watchPosition(onPos, (e) => { $('#tk-gps').textContent = e.code === 1 ? 'sin permiso de ubicación' : 'sin señal GPS'; $('#tk-gps').classList.add('bad'); }, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
    loadLeaflet().then(() => {
      const el = $('#tk-map'); if (!el || !trk) return; el.innerHTML = '';
      trkMap = baseMap(el); trkLine = window.L.polyline(trk.pts.map((p) => [p[0], p[1]]), { color: accentColor(), weight: 6, lineCap: 'round' }).addTo(trkMap);
      const last = trk.pts[trk.pts.length - 1] || trkHere;
      if (last) trkMap.setView([last[0], last[1]], 17); else trkMap.setView([-33.45, -70.66], 13);
      if (trkHere) placeMe(trkHere);
      trkMap.on('dragstart', () => { follow = false; });
    }).catch(() => {});
    tickTracker();
  }
  // punto azul de "aquí estás", aunque todavía no se registre ruta
  let trkHere = null, meDot = null, meRing = null, follow = true;
  function placeMe(h) {
    if (!trkMap || !window.L) return;
    const L = window.L, ll = [h[0], h[1]];
    if (!meDot) { meRing = L.circle(ll, { radius: h[2] || 10, color: accentColor(), weight: 0, fillOpacity: 0.15 }).addTo(trkMap); meDot = L.circleMarker(ll, { radius: 8, color: '#fff', weight: 3, fillColor: accentColor(), fillOpacity: 1 }).addTo(trkMap); }
    else { meDot.setLatLng(ll); meRing.setLatLng(ll); meRing.setRadius(h[2] || 10); }
    if (follow) trkMap.setView(ll, Math.max(trkMap.getZoom(), 17), { animate: false });
  }
  function onPos(pos) {
    if (!trk) return;
    const c = pos.coords, el = $('#tk-gps');
    trkHere = [c.latitude, c.longitude, c.accuracy]; placeMe(trkHere);
    if (el) { el.textContent = c.accuracy <= 25 ? 'GPS listo' : `GPS ±${Math.round(c.accuracy)} m`; el.classList.toggle('bad', c.accuracy > 35); }
    if (trk.paused || c.accuracy > 35) return;
    const p = [c.latitude, c.longitude, Date.now(), c.altitude != null ? c.altitude : null, trk.gap ? 1 : 0];
    const last = trk.pts[trk.pts.length - 1];
    if (last && !p[4]) {
      const dKm = hav(last, p), dt = (p[2] - last[2]) / 1000;
      if (dKm * 1000 < 3) return;                                   // quieto: no sumar ruido
      const maxMs = trk.sport === 'bicicleta' ? 25 : 9;            // saltos imposibles del GPS
      if (dt > 0 && (dKm * 1000) / dt > maxMs) return;
    }
    trk.gap = false; trk.pts.push(p); trkSave();
    if (trkLine) trkLine.addLatLng([p[0], p[1]]);
    else { const m = $('#tk-map'); if (m && !trkMap) m.innerHTML = routeSvg(trk.pts, 'route-svg big'); }
    tickTracker();
  }
  function tickTracker() {
    if (!trk || !$('#tk-time')) return;
    const min = trkElapsed() / 60000, km = routeKm(trk.pts);
    $('#tk-time').textContent = clock(trkElapsed() / 1000);
    $('#tk-km').textContent = km.toFixed(2).replace('.', ',');
    $('#tk-pace').textContent = trk.sport === 'bicicleta' ? (min ? fmt(km / (min / 60), 1) : '—') : km > 0.05 ? paceStr(min, km).replace(' /km', '') : '—';
    $('#tk-kcal').textContent = fmt(kcalBySpeed(trk.sport, km, min));
  }
  function stopTrackingHw() {
    if (trkWatch != null) { navigator.geolocation.clearWatch(trkWatch); trkWatch = null; }
    clearInterval(trkTimer); trkTimer = null;
    try { if (wakeLock) wakeLock.release(); } catch (e) {} wakeLock = null;
    if (trkMap) { trkMap.remove(); trkMap = null; trkLine = null; meDot = null; meRing = null; }
    const ov = $('#tracker'); if (ov) ov.remove();
    document.body.classList.remove('locked');
  }
  function finishTracking() {
    const min = trkElapsed() / 60000, km = routeKm(trk.pts);
    if (min < 1 && km < 0.05) {
      if (!confirm('La actividad duró menos de un minuto. ¿Descartarla?')) return;
      stopTrackingHw(); trk = null; localStorage.removeItem(TRK); return;
    }
    if (!confirm(`¿Terminar? ${fmt(km, 2)} km en ${fmtDur(min)}.`)) return;
    const pts = downsample(trk.pts, 1500).map(roundPt);
    const act = saveActivity({ sport: trk.sport, date: dayKey(new Date(trk.start)), start: trk.start, min: Math.round(min * 10) / 10, km: Math.round(km * 100) / 100, kcal: kcalBySpeed(trk.sport, km, min), gain: gainM(pts), route: pts, source: 'gps', intensity: 'moderada', note: '' });
    stopTrackingHw(); trk = null; localStorage.removeItem(TRK);
    go('train'); openActivity(act.id);
  }
  function resumeTrackingIfAny() {
    let saved = null; try { saved = JSON.parse(localStorage.getItem(TRK) || 'null'); } catch (e) {}
    if (!saved) return;
    trk = saved; if (!trk.paused) trk.gap = true;
    toast('Seguimos con tu actividad en curso'); showTracker();
  }

  // ---------- Importar del reloj (GPX / TCX) ----------
  function parseTrack(text) {
    const doc = new DOMParser().parseFromString(text, 'application/xml');
    if (doc.getElementsByTagName('parsererror').length) throw new Error('El archivo no es un GPX o TCX válido');
    const T = (el, n) => el.getElementsByTagNameNS('*', n);
    const val = (el, n) => { const x = T(el, n)[0]; return x ? x.textContent.trim() : null; };
    const out = { pts: [], hr: [], kcal: 0, distKm: 0, sportHint: '' };
    const tcx = T(doc, 'Trackpoint');
    if (tcx.length) {
      const act = T(doc, 'Activity')[0]; out.sportHint = act ? (act.getAttribute('Sport') || '') : '';
      [...T(doc, 'Lap')].forEach((l) => { const c = [...l.children].find((x) => x.localName === 'Calories'); if (c) out.kcal += +c.textContent || 0; });
      [...tcx].forEach((tp) => {
        const t = Date.parse(val(tp, 'Time')), la = val(tp, 'LatitudeDegrees'), lo = val(tp, 'LongitudeDegrees'), al = val(tp, 'AltitudeMeters'), hb = T(tp, 'HeartRateBpm')[0];
        if (la != null && lo != null) out.pts.push([+la, +lo, t, al != null ? +al : null, 0]);
        if (hb) { const v = val(hb, 'Value'); if (v) out.hr.push([t, +v]); }
        const d = val(tp, 'DistanceMeters'); if (d) out.distKm = Math.max(out.distKm, +d / 1000);
      });
    } else {
      const trk0 = T(doc, 'trk')[0]; const ty = trk0 ? val(trk0, 'type') : ''; out.sportHint = ty || '';
      let first = true;
      [...T(doc, 'trkseg')].forEach((seg) => {
        [...T(seg, 'trkpt')].forEach((p, i) => {
          const t = Date.parse(val(p, 'time') || '') || 0, el = val(p, 'ele'), hrEl = [...p.getElementsByTagName('*')].find((x) => x.localName === 'hr');
          out.pts.push([+p.getAttribute('lat'), +p.getAttribute('lon'), t, el != null ? +el : null, i === 0 && !first ? 1 : 0]);
          if (hrEl) out.hr.push([t, +hrEl.textContent]);
        });
        first = false;
      });
    }
    const times = out.pts.map((p) => p[2]).concat(out.hr.map((h) => h[0])).filter(Boolean);
    out.start = times.length ? Math.min(...times) : Date.now();
    out.end = times.length ? Math.max(...times) : out.start;
    if (!out.distKm) out.distKm = routeKm(out.pts);
    return out;
  }
  function guessSport(hint) {
    const h = String(hint || '').toLowerCase();
    if (/run|trot|correr|9/.test(h)) return 'trote';
    if (/bik|cycl|bici|ride|1$/.test(h)) return 'bicicleta';
    if (/walk|camin/.test(h)) return 'caminata';
    if (/hik|sender/.test(h)) return 'senderismo';
    if (/soccer|football|futbol/.test(h)) return 'futbolito';
    if (/basket/.test(h)) return 'basquet';
    if (/tennis|tenis/.test(h)) return 'tenis';
    if (/swim|nata/.test(h)) return 'natacion';
    return '';
  }
  function importWatch() {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.gpx,.tcx,application/gpx+xml,application/xml,text/xml';
    inp.addEventListener('change', async () => {
      const f = inp.files[0]; if (!f) return;
      let tr;
      try { tr = parseTrack(await f.text()); } catch (e) { toast(e.message || 'No pude leer ese archivo'); return; }
      if (!tr.pts.length && !tr.hr.length) { toast('El archivo no trae ruta ni ritmo cardiaco'); return; }
      let sport = guessSport(tr.sportHint) || (tr.distKm > 0.5 ? 'trote' : 'futbolito');
      const min = Math.max(1, (tr.end - tr.start) / 60000);
      const hrv = tr.hr.map((h) => h[1]).filter((v) => v > 30 && v < 240);
      const hrAvg = hrv.length ? Math.round(hrv.reduce((a, b) => a + b, 0) / hrv.length) : 0, hrMax = hrv.length ? Math.max(...hrv) : 0;
      openSheet(`<div class="sheet-head"><h2>Importar actividad</h2></div>
        <p class="muted small">${esc(f.name)} · ${fmtDay(dayKey(new Date(tr.start)), { weekday: 'short', day: 'numeric', month: 'short' })} · ${fmtDur(min)}${tr.distKm ? ` · ${fmt(tr.distKm, 2)} km` : ''}${hrAvg ? ` · FC media ${hrAvg}` : ''}</p>
        ${routeSvg(tr.pts, 'route-svg big')}
        <p class="small muted" style="margin:12px 2px 8px">¿Qué deporte fue?</p>
        ${sportList(SPORTS, sport, 'im-sport')}
        <button class="btn primary block" id="im-ok" style="margin-top:12px">Guardar actividad</button>`, (b) => {
        $('#im-sport', b).addEventListener('click', (e) => { const x = e.target.closest('[data-s]'); if (!x) return; sport = x.dataset.s; $$('#im-sport .sport-li', b).forEach((y) => y.classList.toggle('on', y === x)); });
        $('#im-ok', b).addEventListener('click', () => {
          const pts = downsample(tr.pts, 1500).map(roundPt);
          const kcal = tr.kcal ? Math.round(tr.kcal) : sportById(sport).kind === 'ruta' && tr.distKm ? kcalBySpeed(sport, tr.distKm, min) : kcalFor(sport, hrAvg > 150 ? 'intensa' : hrAvg && hrAvg < 115 ? 'suave' : 'moderada', min);
          const act = saveActivity({ sport, date: dayKey(new Date(tr.start)), start: tr.start, min: Math.round(min * 10) / 10, km: Math.round(tr.distKm * 100) / 100, kcal, gain: gainM(pts), route: pts, hr: downsample(tr.hr.map((h) => [Math.round((h[0] - tr.start) / 1000), h[1]]), 400), hrAvg, hrMax, source: 'reloj', intensity: 'moderada', note: '' });
          closeSheet(); toast('Actividad importada'); go('train'); openActivity(act.id);
        });
      });
    });
    inp.click();
  }

  // ---------- Detalle de una actividad ----------
  function kmSplits(pts) {
    const out = []; let acc = 0, lastT = pts[0] && pts[0][2], k = 1;
    for (let i = 1; i < pts.length; i++) {
      if (pts[i][4]) { lastT = pts[i][2] - (pts[i - 1][2] - lastT); continue; }
      acc += hav(pts[i - 1], pts[i]);
      if (acc >= k) { out.push({ km: k, min: (pts[i][2] - lastT) / 60000 }); lastT = pts[i][2]; k++; }
    }
    return out;
  }
  function openActivity(id) {
    const a = state.activities.find((x) => x.id === id); if (!a) return;
    const s = sportById(a.sport), hasRoute = (a.route || []).length > 1, cancha = s.kind === 'cancha';
    const speed = a.km && a.min ? a.km / (a.min / 60) : 0;
    const splits = hasRoute && s.kind === 'ruta' && a.route[0][2] ? kmSplits(a.route) : [];
    const hrPts = (a.hr || []).length > 3 ? downsample(a.hr, 60).map((h) => ({ x: `${Math.round(h[0] / 60)}'`, y: h[1] })) : [];
    openSheet(`<div class="sheet-head"><h2>${s.ic} ${esc(s.name)}</h2></div>
      <p class="muted small">${fmtDay(a.date)}${a.source === 'gps' ? ' · con GPS' : a.source === 'reloj' ? ' · importada del reloj' : ''}${a.note ? ` · ${esc(a.note)}` : ''}</p>
      ${hasRoute ? `<div class="act-map" id="act-map">${routeSvg(a.route, 'route-svg big')}</div>${cancha ? '<div class="seg" id="act-mode" style="margin-top:8px"><button data-m="heat" class="on">Mapa de calor</button><button data-m="line">Recorrido</button></div>' : ''}` : ''}
      <div class="stat-grid" style="margin-top:12px"><div class="stat"><b class="num">${fmtDur(a.min)}</b><span>duración</span></div>
        ${a.km && !cancha ? `<div class="stat"><b class="num">${fmt(a.km, 2)}</b><span>km</span></div><div class="stat"><b class="num">${a.sport === 'bicicleta' ? fmt(speed, 1) : paceStr(a.min, a.km).replace(' /km', '')}</b><span>${a.sport === 'bicicleta' ? 'km/h' : 'ritmo /km'}</span></div>` : a.km ? `<div class="stat"><b class="num">${fmt(a.km, 2)}</b><span>km recorridos</span></div>` : `<div class="stat"><b class="num">${esc((INTENS.find((x) => x[0] === a.intensity) || INTENS[1])[1])}</b><span>intensidad</span></div>`}
        <div class="stat"><b class="num">${fmt(a.kcal)}</b><span>kcal${a.kcalSet ? ' (tuyas)' : ' aprox.'}</span></div>${a.hrAvg ? `<div class="stat"><b class="num">${a.hrAvg}</b><span>FC media</span></div><div class="stat"><b class="num">${a.hrMax}</b><span>FC máxima</span></div>` : ''}${a.gain ? `<div class="stat"><b class="num">${a.gain} m</b><span>desnivel +</span></div>` : ''}</div>
      ${hrPts.length ? `<h3 class="sub-h">Ritmo cardiaco</h3>${lineChart(hrPts, 'ritmo cardiaco')}` : ''}
      ${splits.length ? `<h3 class="sub-h">Por kilómetro</h3><div class="card flat">${splits.map((sp) => `<div class="list-row"><div class="grow"><b>Km ${sp.km}</b></div><div class="end num">${paceStr(sp.min, 1)}</div></div>`).join('')}</div>` : ''}
      <div class="row-btns" style="margin-top:14px"><button class="btn" id="ac-edit">Editar</button><button class="btn danger" id="ac-del">Eliminar</button></div>`, (b) => {
      const ed = $('#ac-edit', b); if (ed) ed.addEventListener('click', () => openActivityForm({ ...a }));
      $('#ac-del', b).addEventListener('click', () => { if (!confirm('¿Eliminar esta actividad?')) return; remove('activities', a.id); save(); closeSheet(); render(); });
      if (hasRoute) loadLeaflet().then((L) => {
        const el = $('#act-map', b); if (!el) return; el.innerHTML = '';
        const map = baseMap(el, { scrollWheelZoom: false });
        const ll = a.route.map((p) => [p[0], p[1]]);
        const line = L.polyline(ll, { color: accentColor(), weight: 4 });
        const heat = L.heatLayer(ll, { radius: 16, blur: 20, maxZoom: 19, minOpacity: 0.35, gradient: { 0.2: '#1b5e4a', 0.5: '#3EDC97', 0.8: '#F2C46D', 1: '#FF7A6E' } });
        (cancha ? heat : line).addTo(map);
        if (!cancha) { L.circleMarker(ll[0], { radius: 5, color: '#fff', fillColor: accentColor(), fillOpacity: 1 }).addTo(map); L.circleMarker(ll[ll.length - 1], { radius: 5, color: '#fff', fillColor: '#FF7A6E', fillOpacity: 1 }).addTo(map); }
        map.fitBounds(L.latLngBounds(ll), { padding: [18, 18] });
        const md = $('#act-mode', b);
        if (md) md.addEventListener('click', (e) => { const x = e.target.closest('[data-m]'); if (!x) return; $$('#act-mode button', b).forEach((y) => y.classList.toggle('on', y === x)); if (x.dataset.m === 'heat') { map.removeLayer(line); heat.addTo(map); } else { map.removeLayer(heat); line.addTo(map); } });
      }).catch(() => {});
    });
  }
  function activityRow(a) {
    const s = sportById(a.sport);
    return swipeRow('activities', a.id, `<div class="list-row tap" data-act="${a.id}">${(a.route || []).length > 1 ? `<span class="act-thumb">${routeSvg(a.route)}</span>` : `<span class="act-thumb emo">${s.ic}</span>`}
      <div class="grow"><b>${esc(s.name)}${a.source === 'reloj' ? ' <span class="pr-badge">reloj</span>' : a.source === 'gps' ? ' <span class="pr-badge">GPS</span>' : ''}</b><span>${fmtDay(a.date, { weekday: 'short', day: 'numeric', month: 'short' })} · ${fmtDur(a.min)}${a.km ? ` · ${fmt(a.km, 2)} km` : ''}</span></div><div class="end num">${fmt(a.kcal)} kcal</div></div>`);
  }
  function openImportHelp() {
      openSheet(`<div class="sheet-head"><h2>Importar del reloj</h2></div>
        <p class="muted small">Sube el archivo GPX o TCX de tu entrenamiento. Sigma muestra la ruta, la distancia, el ritmo cardiaco y, en deportes de cancha, el mapa de calor.</p>
        <div class="card flat"><p class="small"><b>Apple Watch:</b> usa una app como HealthFit o RunGap para exportar el entrenamiento como GPX o TCX y guárdalo en Archivos.</p>
        <p class="small" style="margin-top:8px"><b>Strava:</b> en la web, abre la actividad → ⋯ → Exportar GPX.</p>
        <p class="small" style="margin-top:8px"><b>Garmin Connect:</b> abre la actividad → engranaje → Exportar a TCX o GPX.</p></div>
        ${futureNote('Una app web no puede leer Apple Salud, Garmin ni otros relojes directamente, por eso hoy se importa el archivo del entrenamiento.')}
        <button class="btn primary block" id="im-pick" style="margin-top:12px">Elegir archivo</button>`, (b) => { applySupport(b); $('#im-pick', b).addEventListener('click', () => { closeSheet(); importWatch(); }); });
  }
  // Bienestar (sueño y ánimo) se quitó en dic 2026; los datos guardados se conservan en state.wellness.
  // traspaso desde Deltask (archivo de respaldo o "exportar salud")
  function importFromPhi() {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'application/json,.json';
    inp.addEventListener('change', async () => {
      const f = inp.files[0]; if (!f) return;
      try {
        const d = JSON.parse(await f.text()), h = d.health || (d.data && d.data.health);
        if (!h || typeof h !== 'object') throw new Error();
        let n = 0;
        Object.entries(h).forEach(([k, v]) => {
          if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || !v) return;
          if (v.water) state.water[k] = Math.max(state.water[k] || 0, v.water);
          const cur = state.wellness[k] || {};
          const patch = {};
          if (v.sleep != null && cur.sleep == null) patch.sleep = v.sleep;
          if (v.mood && !cur.mood) patch.mood = v.mood;
          if (Object.keys(patch).length || v.water) { state.wellness[k] = { ...cur, ...patch, u: Date.now() }; n++; }
        });
        save(); toast(`Listo: ${n} días de agua, sueño y ánimo traídos desde Deltask`); render();
      } catch (e) { toast('Ese archivo no tiene datos de salud de Deltask'); }
    });
    inp.click();
  }

  // =====================================================================
  // ---------- Traspaso a la dirección nueva (sigmafit-app.github.io) ----------
  // Los datos viajan cifrados: el servidor guarda texto ilegible; la llave va solo en el código.
  // =====================================================================
  const NEW_HOME = 'https://sigmafit-app.github.io/';
  const OLD_HOME = location.host === 'matinavea-lab.github.io';
  const T_KEYS = ['sigma-fit-v1', 'sigma-fit-theme', 'sigma-news-seen', 'sigma-report-seen', 'sigma-push-no'];
  const b64u = (u8) => { let t = ''; for (let i = 0; i < u8.length; i += 0x8000) t += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const unb64u = (t) => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((t.length + 3) % 4)), (c) => c.charCodeAt(0));
  async function zip(txt, inflate) {
    const cs = inflate ? new DecompressionStream('gzip') : new CompressionStream('gzip');
    const stream = new Blob([txt]).stream().pipeThrough(cs);
    const buf = await new Response(stream).arrayBuffer();
    return new Uint8Array(buf);
  }
  async function makeTransferCode() {
    if (!api) throw new Error('Sin conexión al servidor');
    const data = {}; T_KEYS.forEach((k) => { const v = localStorage.getItem(k); if (v != null) data[k] = v; });
    const raw = await zip(JSON.stringify(data));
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
    const body = await api.transferGet(m[1]);
    if (!body) throw new Error('El código ya venció o no existe');
    const u = unb64u(body), ck = await crypto.subtle.importKey('raw', unb64u(m[2]), 'AES-GCM', false, ['decrypt']);
    let raw; try { raw = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, ck, u.slice(12))); } catch (e) { throw new Error('El código no coincide'); }
    const data = JSON.parse(new TextDecoder().decode(await zip(raw, true)));
    if (!data['sigma-fit-v1']) throw new Error('El código no trae datos');
    try { const cur = localStorage.getItem(KEY); if (cur) localStorage.setItem(`${KEY}-antes-del-traspaso-${Date.now()}`, cur); } catch (e) {}
    Object.entries(data).forEach(([k, v]) => localStorage.setItem(k, v));
  }
  function openReceiveTransfer() {
    openSheet(`<div class="sheet-head"><h2>Traer mis datos</h2></div>
      <p class="muted small">Pega el código que te dio Sigma Fit en su dirección antigua (botón "Copiar mi código de traspaso"). Si tenías cuenta, no lo necesitas: solo inicia sesión.</p>
      <label class="field"><span>Código de traspaso</span><input id="tr-code" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Pega aquí el código"></label>
      <button class="btn primary block" id="tr-ok" style="margin-top:10px">Traer mis datos</button><p class="err small" id="tr-err" style="color:var(--danger)"></p>`, (b) => {
      $('#tr-ok', b).addEventListener('click', async () => {
        const btn = $('#tr-ok', b); btn.disabled = true; btn.textContent = 'Trayendo…';
        try { await useTransferCode($('#tr-code', b).value); toast('¡Listo! Tus datos llegaron'); setTimeout(() => location.reload(), 700); }
        catch (e) { $('#tr-err', b).textContent = e.message || 'No se pudo traer'; btn.disabled = false; btn.textContent = 'Traer mis datos'; }
      });
    });
  }
  let movedShownAt = 0, pendingNews = null;
  // en la dirección antigua: aviso de cambio de dirección. Hasta CFG.moveBy se puede cerrar; después bloquea.
  function showMoved() {
    if (!((CFG.moved || CFG.moveBy) && (OLD_HOME || window.SIGMA_FORCE_MOVED))) return false;
    const end = CFG.moveBy ? new Date(CFG.moveBy) : null, soft = end && Date.now() < end.getTime();
    const left = soft ? Math.max(1, Math.round((parseKey(dayKey(end)) - parseKey(dayKey())) / 864e5)) : 0;
    const el = document.createElement('div'); el.className = 'moved';
    el.innerHTML = `<div class="moved-in"><img src="icons/logo.svg" alt="" class="ob-logo"><h2>Sigma Fit se cambió de dirección</h2>
      <p>Ahora vive en su propio link: <b>sigmafit-app.github.io</b>. Así sus avisos ya no se mezclan con los de otras apps.</p>
      ${soft ? `<p class="mv-warn">Este enlace antiguo dejará de funcionar el <b>${end.toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long' })}</b> (${left === 1 ? 'queda 1 día' : `quedan ${left} días`}).</p>` : '<p class="mv-warn">Este enlace antiguo ya no se usa.</p>'}
      <div class="mv-steps"><b>Cómo cambiarte</b>
        <ol>${user ? '' : '<li>Toca <b>"Copiar mi código de traspaso"</b> (abajo).</li>'}<li>Toca <b>"Abrir la nueva dirección"</b>.</li>
        <li><b>iPhone:</b> ábrela en Safari → Compartir → "Agregar a inicio". <b>Android:</b> en Chrome → menú ⋮ → "Instalar app".</li>
        <li>${user ? 'Inicia sesión con tu mismo correo: tus datos aparecen solos.' : 'En la app nueva toca "Tengo un código de traspaso" y pega el código.'}</li>
        <li>Borra el ícono antiguo de tu pantalla de inicio.</li></ol></div>
      ${user ? '' : '<button class="btn primary block" id="mv-code">Copiar mi código de traspaso</button><p class="mv-out" id="mv-out"></p>'}
      <a class="btn ${user ? 'primary' : ''} block" href="${NEW_HOME}" style="margin-top:10px">Abrir la nueva dirección</a>
      ${soft ? '<button class="btn block" id="mv-stay" style="margin-top:8px">Seguir aquí por ahora</button>' : ''}
      <button class="link" id="mv-backup" style="margin-top:10px">Descargar respaldo por si acaso</button></div>`;
    document.body.appendChild(el); document.body.classList.add('locked');
    const mc = $('#mv-code', el); if (mc) mc.addEventListener('click', async () => {
      mc.disabled = true; mc.textContent = 'Preparando…';
      try { const code = await makeTransferCode(); $('#mv-out', el).innerHTML = `<code>${esc(code)}</code>`; try { await navigator.clipboard.writeText(code); mc.textContent = 'Código copiado ✓'; } catch (e) { mc.textContent = 'Cópialo de abajo'; } }
      catch (e) { mc.disabled = false; mc.textContent = 'Reintentar'; toast(e.message || 'No se pudo crear el código'); }
    });
    movedShownAt = Date.now();
    const st = $('#mv-stay', el); if (st) st.addEventListener('click', () => { el.remove(); document.body.classList.remove('locked'); movedShownAt = Date.now(); if (pendingNews) { const f = pendingNews; pendingNews = null; setTimeout(f, 300); } });
    $('#mv-backup', el).addEventListener('click', () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 1)], { type: 'application/json' })); a.download = `sigma-fit-respaldo-${dayKey()}.json`; a.click(); });
    return !soft;
  }

  // =====================================================================
  // ---------- Logros ----------
  // =====================================================================
  function weekStats() {
    const byWeek = {};
    [...new Set(finished().map((s) => s.date).concat(actDates()))].forEach((d) => { const k = dayKey(mondayOf(parseKey(d))); byWeek[k] = (byWeek[k] || 0) + 1; });
    const days = P().days || 3, met = Object.entries(byWeek).filter(([, n]) => n >= days).map(([k]) => k).sort();
    let best = 0, run = 0, prev = null;
    met.forEach((k) => { run = prev && dayKey(addDays(parseKey(prev), 7)) === k ? run + 1 : 1; best = Math.max(best, run); prev = k; });
    // racha actual: semanas seguidas cumplidas hasta la semana pasada (o la actual si ya se cumplió)
    let cur = 0, w = mondayOf(new Date());
    if (!(byWeek[dayKey(w)] >= days)) w = addDays(w, -7);
    while (byWeek[dayKey(w)] >= days) { cur++; w = addDays(w, -7); }
    return { met: met.length, best, cur, byWeek };
  }
  const totalVolume = () => finished().reduce((a, s) => a + sessionVolume(s), 0);
  const totalPRs = () => finished().reduce((a, s) => a + (s.prs || []).length, 0);
  const latestWeight = () => { const b = state.body.slice().sort((a, c) => a.date.localeCompare(c.date)); return b.length ? b[b.length - 1].weight : P().weight; };
  function weightGoalReached() {
    const g = state.goals.weight; if (!g || !g.target) return false;
    const w = latestWeight();
    return g.start >= g.target ? w <= g.target : w >= g.target;
  }
  const ACH = [
    ['primera', '🥇', 'Primera sesión', 'Terminaste tu primer entrenamiento', () => finished().length >= 1],
    ['s10', '🔟', '10 sesiones', 'Diez entrenamientos registrados', () => finished().length >= 10],
    ['s50', '💪', '50 sesiones', 'Cincuenta entrenamientos', () => finished().length >= 50],
    ['s100', '🏛️', '100 sesiones', 'Cien entrenamientos: esto ya es un hábito', () => finished().length >= 100],
    ['semana', '📅', 'Semana cumplida', 'Entrenaste todos los días que te propusiste en una semana', () => weekStats().met >= 1],
    ['racha4', '🔥', 'Constancia de hierro', '4 semanas seguidas cumpliendo tu meta', () => weekStats().best >= 4],
    ['racha12', '⛰️', 'Roca firme', '12 semanas seguidas cumpliendo tu meta', () => weekStats().best >= 12],
    ['pr1', '📈', 'Primer récord', 'Superaste tu mejor marca en un ejercicio', () => totalPRs() >= 1],
    ['pr10', '🚀', '10 récords', 'Diez veces superaste tu mejor marca', () => totalPRs() >= 10],
    ['ton10', '🏋️', '10 toneladas', 'Levantaste 10.000 kg en total', () => totalVolume() >= 10000],
    ['ton100', '🦍', '100 toneladas', 'Levantaste 100.000 kg en total', () => totalVolume() >= 100000],
    ['comida7', '🥗', 'Buen registro', '7 días registrando tus comidas', () => new Set(state.foodLog.map((e) => e.date)).size >= 7],
    ['meta', '🎯', 'Meta de peso', 'Llegaste a tu peso meta', weightGoalReached],
    ['act1', '⚽', 'Más que gym', 'Registraste tu primer deporte o actividad', () => state.activities.length >= 1],
    ['km50', '🛣️', '50 km', 'Recorriste 50 km trotando, caminando o en bici', () => totalKm() >= 50],
  ];
  function checkAchievements(quiet) {
    const fresh = [];
    ACH.forEach(([id, ic, name, , test]) => { if (!state.achievements[id]) { try { if (test()) { state.achievements[id] = dayKey(); fresh.push(`${ic} ${name}`); } } catch (e) {} } });
    if (fresh.length) { save(); if (!quiet) setTimeout(() => toast(`Logro nuevo: ${fresh.join(', ')}`), 900); }
    return fresh;
  }
  function achievementsHtml(ids) {
    const got = ids || Object.keys(state.achievements);
    return `<div class="ach-grid">${ACH.map(([id, ic, name, desc]) => `<div class="ach ${got.includes(id) ? 'on' : ''}" title="${esc(desc)}"><span>${ic}</span><b>${esc(name)}</b>${!ids && state.achievements[id] ? `<small>${shortDay(state.achievements[id])}</small>` : `<small>${got.includes(id) ? 'logrado' : esc(desc)}</small>`}</div>`).join('')}</div>`;
  }

  // ---------- Metas (peso y constancia) ----------
  function goalsHtml() {
    const g = state.goals, out = [];
    if (g.weight && g.weight.target) {
      const w = latestWeight(), st = g.weight.start, tg = g.weight.target;
      const pct = st === tg ? 100 : clamp(((st - w) / (st - tg)) * 100, 0, 100);
      const left = Math.abs(tg - w);
      out.push(`<div class="goal"><div class="goal-top"><span>Peso meta</span><b class="num">${kg(w)} → ${kg(tg)}</b></div><div class="bar"><i style="width:${pct}%"></i></div>
        <p class="small muted">${weightGoalReached() ? '¡Meta lograda! 🎯' : `Te faltan ${kg(left)}`}${g.weight.date ? ` · para el ${fmtDay(g.weight.date, { day: 'numeric', month: 'long' })}` : ''}</p></div>`);
    }
    if (g.weeks) {
      const start = parseKey(g.weeksStart || dayKey());
      const wk = Math.min(g.weeks, Math.floor((Date.now() - mondayOf(start).getTime()) / (7 * 864e5)) + 1);
      const ws = weekStats(), mon = dayKey(mondayOf(new Date()));
      const metSince = Object.entries(ws.byWeek).filter(([k, n]) => k >= dayKey(mondayOf(start)) && n >= P().days).length;
      out.push(`<div class="goal"><div class="goal-top"><span>Constancia</span><b class="num">semana ${wk} de ${g.weeks}</b></div><div class="bar"><i style="width:${(metSince / g.weeks) * 100}%"></i></div>
        <p class="small muted">${metSince} semana${metSince === 1 ? '' : 's'} cumplida${metSince === 1 ? '' : 's'} · esta semana ${ws.byWeek[mon] || 0} de ${P().days} días</p></div>`);
    }
    return out.join('');
  }
  function openGoals() {
    const g = state.goals;
    openSheet(`<div class="sheet-head"><h2>Tus metas</h2></div>
      <label class="field"><span>Peso meta (kg) · déjalo vacío si no tienes</span><input id="gl-w" inputmode="decimal" value="${g.weight && g.weight.target ? fmt(g.weight.target, 1) : ''}" placeholder="Ej: ${fmt(Math.round(latestWeight() - 3), 0)}"></label>
      <label class="field"><span>Para cuándo (opcional)</span><input id="gl-d" type="date" value="${g.weight && g.weight.date ? g.weight.date : ''}" min="${dayKey()}"></label>
      <p class="small muted" style="margin:14px 2px 8px">Constancia: entrenar ${P().days} días por semana durante…</p>
      <div class="seg" id="gl-wk">${[[0, 'Sin plazo'], [4, '4 sem'], [8, '8 sem'], [12, '12 sem']].map(([v, n]) => `<button data-v="${v}" class="${(g.weeks || 0) === v ? 'on' : ''}">${n}</button>`).join('')}</div>
      <p class="note">Una meta de peso saludable suele ser de 0,25 a 1 kg por semana. Si tienes una condición de salud, consulta con un profesional.</p>
      <button class="btn primary block" id="gl-ok" style="margin-top:12px">Guardar metas</button>`, (b) => {
      let weeks = g.weeks || 0;
      $('#gl-wk', b).addEventListener('click', (e) => { const x = e.target.closest('[data-v]'); if (!x) return; weeks = +x.dataset.v; $$('#gl-wk button', b).forEach((y) => y.classList.toggle('on', y === x)); });
      $('#gl-ok', b).addEventListener('click', () => { saveGoals(num($('#gl-w', b).value), $('#gl-d', b).value, weeks); closeSheet(); toast('Metas guardadas'); render(); });
    });
  }
  function saveGoals(target, date, weeks) {
    const g = state.goals;
    if (target >= 30 && target <= 300) {
      if (!g.weight || g.weight.target !== target) g.weight = { target, start: latestWeight(), startDate: dayKey(), date: date || '' };
      else g.weight.date = date || '';
    } else g.weight = null;
    if (weeks !== g.weeks) { g.weeks = weeks; g.weeksStart = dayKey(); }
    save(); checkAchievements(true);
  }

  // =====================================================================
  // ---------- Cuenta (la misma de Phinance) ----------
  // =====================================================================
  const CFG = window.DELTA_CONFIG || {};
  let api = null, user = null, profile = null;
  function errText(e) {
    const m = String((e && e.message) || e || '');
    if (/Invalid login credentials/i.test(m)) return 'Correo o contraseña incorrectos';
    if (/already registered|already been registered/i.test(m)) return 'Ese correo ya tiene cuenta: inicia sesión';
    if (/Password should be at least/i.test(m)) return 'La contraseña debe tener al menos 6 caracteres';
    if (/Email not confirmed/i.test(m)) return 'Confirma tu correo (revisa tu bandeja y spam) y vuelve a intentar';
    if (/valid email|invalid email|Unable to validate email/i.test(m)) return 'Revisa el correo, parece que no es válido';
    if (/duplicate key.*username|profiles_username_key/i.test(m)) return 'Ese @usuario ya está ocupado';
    if (/rate limit|too many/i.test(m)) return 'Demasiados intentos; espera un momento';
    if (/Failed to fetch|NetworkError|network|Load failed/i.test(m)) return 'Sin conexión; inténtalo de nuevo';
    if (/relation .* does not exist|schema cache/i.test(m)) return 'La comunidad aún no está activada en el servidor';
    return m || 'Algo salió mal';
  }
  function makeApi() {
    if (window.SIGMA_MOCK) return window.SIGMA_MOCK;
    if (!(CFG.supabaseUrl && CFG.supabaseKey && window.supabase)) return null;
    const c = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseKey, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'delta-finance-auth' } });
    const chk = ({ data, error }) => { if (error) throw new Error(errText(error)); return data; };
    const toUser = (u) => u && { id: u.id, email: u.email, name: (u.user_metadata && u.user_metadata.name) || '' };
    const clean = (q) => q.replace(/[^a-z0-9._ áéíóúñü]/gi, '').trim();
    const POST = '*, profiles!posts_user_id_fkey(username, display_name), post_likes(user_id), post_comments(count)';
    return {
      async session() { const { data } = await c.auth.getSession(); return toUser(data.session && data.session.user); },
      async signUp(email, password, name) { const d = chk(await c.auth.signUp({ email, password, options: { data: { name }, emailRedirectTo: 'https://matinavea-lab.github.io/confirmado/' } })); return { user: d.session ? toUser(d.user) : null, needsConfirm: !d.session }; },
      async signIn(email, password) { return toUser(chk(await c.auth.signInWithPassword({ email, password })).user); },
      async signOut() { await c.auth.signOut(); },
      async transferPut(id, body) { chk(await c.rpc('sigma_transfer_put', { tid: id, tbody: body })); },
      async transferGet(id) { return chk(await c.rpc('sigma_transfer_get', { tid: id })); },
      async resetPassword(email) { chk(await c.auth.resetPasswordForEmail(email, { redirectTo: 'https://matinavea-lab.github.io/delta-finance/' })); },
      async getBackup() { return chk(await c.from('app_backups').select('data, updated_at').eq('app', 'sigma-fit').maybeSingle()); },
      async putBackup(data) { chk(await c.from('app_backups').upsert({ user_id: user.id, app: 'sigma-fit', data, updated_at: new Date().toISOString() })); },
      async getDeltaBackup() { return chk(await c.from('backups').select('data').maybeSingle()); },
      async getProfile(uid) { return chk(await c.from('profiles').select('*').eq('user_id', uid).maybeSingle()); },
      async saveProfile(p) { return chk(await c.from('profiles').upsert({ ...p, user_id: user.id, updated_at: new Date().toISOString() }).select('*').single()); },
      async usernameFree(u) { const r = chk(await c.from('profiles').select('user_id').eq('username', u).maybeSingle()); return !r || r.user_id === user.id; },
      async search(q) { q = clean(q); if (!q) return []; return chk(await c.from('profiles').select('*').or(`username.ilike.%${q}%,display_name.ilike.%${q}%`).limit(20)); },
      async following() { return chk(await c.from('follows').select('followee').eq('follower', user.id)).map((r) => r.followee); },
      async counts(uid) {
        const a = await c.from('follows').select('*', { count: 'exact', head: true }).eq('followee', uid);
        const b = await c.from('follows').select('*', { count: 'exact', head: true }).eq('follower', uid);
        return { followers: a.count || 0, following: b.count || 0 };
      },
      async follow(uid) { chk(await c.from('follows').insert({ follower: user.id, followee: uid })); },
      async unfollow(uid) { chk(await c.from('follows').delete().eq('follower', user.id).eq('followee', uid)); },
      async feed(ids) { return chk(await c.from('posts').select(POST).in('user_id', ids).order('created_at', { ascending: false }).limit(60)); },
      async userPosts(uid) { return chk(await c.from('posts').select(POST).eq('user_id', uid).order('created_at', { ascending: false }).limit(30)); },
      async publish(p) { return chk(await c.from('posts').insert({ ...p, user_id: user.id }).select('id').single()); },
      async followList(uid, which) {
        const col = which === 'followers' ? 'follower' : 'followee', by = which === 'followers' ? 'followee' : 'follower';
        const ids = chk(await c.from('follows').select(col).eq(by, uid).limit(200)).map((r) => r[col]);
        if (!ids.length) return [];
        return chk(await c.from('profiles').select('*').in('user_id', ids));
      },
      async deletePost(id) { chk(await c.from('posts').delete().eq('id', id)); },
      async like(pid) { chk(await c.from('post_likes').insert({ post_id: pid, user_id: user.id })); },
      async unlike(pid) { chk(await c.from('post_likes').delete().eq('post_id', pid).eq('user_id', user.id)); },
      async comments(pid) { return chk(await c.from('post_comments').select('*, profiles!post_comments_user_id_fkey(*)').eq('post_id', pid).order('created_at')); },
      async comment(pid, body) { chk(await c.from('post_comments').insert({ post_id: pid, user_id: user.id, body })); },
      async deleteComment(id) { chk(await c.from('post_comments').delete().eq('id', id)); },
      async countCopy(pid) { await c.rpc('count_copy', { pid }); },
      async deleteAccount() { chk(await c.rpc('delete_account')); await c.auth.signOut(); },
      async notify(body) { await c.functions.invoke(CFG.notifyFunction || 'notify', { body }); },
      async suggestExercise(name, muscle, note) { chk(await c.rpc('sigma_suggest', { sname: name, smuscle: muscle, snote: note || '' })); },
      async savePush(sub) { chk(await c.from('push_subscriptions').upsert({ user_id: user.id, app: 'sigma', ...sub }, { onConflict: 'endpoint' })); },
      async deletePush(endpoint) { await c.from('push_subscriptions').delete().eq('endpoint', endpoint); },
    };
  }

  // ---------- Cifrado del respaldo: misma llave que Phinance ----------
  const b64 = (buf) => { const a = new Uint8Array(buf); let s = ''; for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode.apply(null, a.subarray(i, i + 0x8000)); return btoa(s); };
  const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const vaultKey = () => `delta-finance-v1-llave-${user.id}`;
  let vault = null, needsUnlock = false;
  async function kekFrom(password, salt) {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 310000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function loadVault() {
    let raw = null; try { raw = localStorage.getItem(vaultKey()); } catch (e) {}
    if (!raw) return null;
    const v = JSON.parse(raw);
    v.dek = await crypto.subtle.importKey('raw', unb64(v.dekRaw), 'AES-GCM', false, ['encrypt', 'decrypt']);
    return v;
  }
  async function storeVault(v) { localStorage.setItem(vaultKey(), JSON.stringify({ dekRaw: v.dekRaw, wrapped: v.wrapped, wiv: v.wiv, salt: v.salt })); vault = await loadVault(); needsUnlock = false; }
  async function unwrapFrom(password, d) {
    let dekRaw;
    try { dekRaw = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(d.wiv) }, await kekFrom(password, unb64(d.salt)), unb64(d.wrapped)); }
    catch (e) { throw new Error('Esa contraseña no abre tu respaldo. ¿La cambiaste hace poco?'); }
    await storeVault({ dekRaw: b64(dekRaw), wrapped: d.wrapped, wiv: d.wiv, salt: d.salt });
  }
  async function unlockVault(password) {
    vault = await loadVault();
    if (vault) return;
    const mine = await api.getBackup().catch(() => null);
    if (mine && mine.data && mine.data.enc) return unwrapFrom(password, mine.data);
    const delta = await api.getDeltaBackup().catch(() => null);
    if (delta && delta.data && delta.data.enc) return unwrapFrom(password, delta.data);
    const salt = crypto.getRandomValues(new Uint8Array(16)), wiv = crypto.getRandomValues(new Uint8Array(12)), dekRaw = crypto.getRandomValues(new Uint8Array(32));
    const wrapped = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: wiv }, await kekFrom(password, salt), dekRaw);
    await storeVault({ dekRaw: b64(dekRaw), wrapped: b64(wrapped), wiv: b64(wiv), salt: b64(salt) });
  }
  async function sealBackup(obj) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, vault.dek, new TextEncoder().encode(JSON.stringify(obj)));
    return { enc: 1, v: 1, salt: vault.salt, wiv: vault.wiv, wrapped: vault.wrapped, iv: b64(iv), ct: b64(ct) };
  }
  async function openBackup(d) {
    if (!d || !d.enc) return d;
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(d.iv) }, vault.dek, unb64(d.ct));
    return JSON.parse(new TextDecoder().decode(pt));
  }

  // ---------- Sincronización ----------
  let syncTimer = null, syncing = false;
  onSaved = () => { if (user && api) { clearTimeout(syncTimer); syncTimer = setTimeout(() => syncNow(), 2500); } };
  function personal() { const { active, ...rest } = state; return rest; }
  function mergeById(a, b, del) {
    const m = new Map();
    (a || []).concat(b || []).forEach((x) => { if (!x || !x.id || del[x.id]) return; const cur = m.get(x.id); if (!cur || (x.u || 0) > (cur.u || 0)) m.set(x.id, x); });
    return [...m.values()];
  }
  function mergeState(local, remote) {
    const newer = !local.meta.lastSync || (remote.meta.updatedAt || 0) > (local.meta.updatedAt || 0) ? remote : local;
    const older = newer === local ? remote : local;
    const del = { ...remote.deleted, ...local.deleted };
    const out = migrate({ ...older, ...newer });
    out.deleted = del;
    ['routines', 'sessions', 'body', 'foodLog', 'customFoods', 'customEx', 'activities', 'savedRecipes'].forEach((k) => { out[k] = mergeById(local[k], remote[k], del); });
    out.wellness = { ...(remote.wellness || {}) }; Object.entries(local.wellness || {}).forEach(([k, v]) => { if (!out.wellness[k] || (v.u || 0) > (out.wellness[k].u || 0)) out.wellness[k] = v; });
    out.exNotes = { ...(remote.exNotes || {}) }; Object.entries(local.exNotes || {}).forEach(([k, v]) => { if (!out.exNotes[k] || (v.u || 0) > (out.exNotes[k].u || 0)) out.exNotes[k] = v; });
    out.water = { ...older.water }; Object.entries(newer.water || {}).forEach(([k, v]) => { out.water[k] = Math.max(out.water[k] || 0, v); });
    out.achievements = { ...newer.achievements }; Object.entries(older.achievements || {}).forEach(([k, v]) => { if (!out.achievements[k] || v < out.achievements[k]) out.achievements[k] = v; });
    out.active = local.active;
    out.meta = { ...local.meta, updatedAt: Math.max(local.meta.updatedAt || 0, remote.meta.updatedAt || 0), owner: local.meta.owner };
    return out;
  }
  async function syncNow(loud) {
    if (!api || !user) return;
    if (syncing) { clearTimeout(syncTimer); syncTimer = setTimeout(() => syncNow(), 1500); return; }
    syncing = true;
    try {
      if (state.meta.owner && state.meta.owner !== user.id) {
        try { localStorage.setItem(`${KEY}-otra-cuenta-${Date.now()}`, JSON.stringify(state)); } catch (e) {}
        const keep = state.profile; state = defaults(); state.profile = { ...keep };
      }
      state.meta.owner = user.id;
      if (!vault) vault = await loadVault();
      if (!vault) { needsUnlock = true; if (tab === 'settings') renderSettings(); return; }
      const remote = await api.getBackup();
      if (remote && remote.data) {
        let data;
        try { data = await openBackup(remote.data); } catch (e) { try { localStorage.removeItem(vaultKey()); } catch (er) {} vault = null; needsUnlock = true; return; }
        state = mergeState(state, migrate(data));
      }
      state.meta.lastSync = Date.now();
      save({ silent: true });
      await api.putBackup(await sealBackup(personal()));
      publishStats();
      if ($('#onboard').classList.contains('hidden') && !sheet.open && !state.active) render();
    } catch (e) { if (loud) toast(errText(e)); }
    finally { syncing = false; }
  }
  // lo que otros ven en tu perfil (si lo permites)
  function publicStats() {
    const recs = {};
    finished().forEach((s) => s.items.forEach((it) => { if (exById(it.ex).type === 'peso') recs[it.ex] = Math.max(recs[it.ex] || 0, itemBest(it)); }));
    const top = Object.entries(recs).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id, v]) => ({ name: exById(id).name, kg: Math.round(v) }));
    const ws = weekStats();
    return { sessions: finished().length, prs: totalPRs(), streak: ws.cur, bestStreak: ws.best, achievements: Object.keys(state.achievements), top };
  }
  let lastStats = '';
  async function publishStats() {
    if (!profile) return;
    const stats = profile.show_stats ? publicStats() : {};
    const j = JSON.stringify(stats);
    if (j === lastStats || j === JSON.stringify(profile.stats || {})) { lastStats = j; return; }
    try { profile = await api.saveProfile({ username: profile.username, display_name: profile.display_name, bio: profile.bio, show_stats: profile.show_stats, stats }); lastStats = j; } catch (e) {}
  }
  async function loadProfile() { if (!api || !user) { profile = null; return; } try { profile = await api.getProfile(user.id); } catch (e) { profile = null; } }

  // "¿Quisiste decir …@gmail.com?" para errores comunes al escribir el correo
  const MAIL_DOMAINS = ['gmail.com', 'hotmail.com', 'outlook.com', 'yahoo.com', 'icloud.com', 'live.com', 'me.com', 'msn.com', 'hotmail.es', 'yahoo.es', 'outlook.es', 'gmail.cl', 'udec.cl', 'ucn.cl', 'uchile.cl', 'uc.cl', 'usach.cl', 'unab.cl', 'protonmail.com', 'proton.me'];
  function lev(a, b) {
    const m = Array.from({ length: a.length + 1 }, (_, i) => [i].concat(Array(b.length).fill(0)));
    for (let j = 1; j <= b.length; j++) m[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return m[a.length][b.length];
  }
  function emailTypo(email) {
    const e = String(email || '').trim().toLowerCase(), at = e.lastIndexOf('@');
    if (at < 1) return '';
    const dom = e.slice(at + 1);
    if (!dom || MAIL_DOMAINS.includes(dom)) return '';
    let best = '', bd = 3;
    MAIL_DOMAINS.forEach((d) => { const x = lev(dom, d); if (x < bd) { bd = x; best = d; } });
    return best && bd <= 2 ? `${e.slice(0, at)}@${best}` : '';
  }
  // ---------- Formulario de cuenta ----------
  const EYE = '<svg viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  let afterAuth = null;
  function openAuth(mode = 'signup', then) {
    if (!api) { toast('Las cuentas aún no están disponibles'); return; }
    afterAuth = then || null;
    openSheet(`<div class="sheet-head"><h2>${mode === 'signup' ? 'Crear cuenta' : 'Iniciar sesión'}</h2></div>
      <p class="muted small">Es la misma cuenta de Phinance: si ya tienes una, inicia sesión.</p>
      <div class="seg" id="au-mode" style="margin-top:12px"><button data-m="signup" class="${mode === 'signup' ? 'on' : ''}">Crear cuenta</button><button data-m="login" class="${mode === 'login' ? 'on' : ''}">Ya tengo cuenta</button></div>
      <form id="au-form" autocomplete="on">
        ${mode === 'signup' ? `<label class="field"><span>Tu nombre</span><input id="au-name" value="${esc(P().name)}" autocomplete="given-name"></label>` : ''}
        <label class="field"><span>Correo</span><input id="au-email" type="email" autocomplete="email" inputmode="email"></label>
        <label class="field"><span>Contraseña</span><span class="pw"><input id="au-pass" type="password" autocomplete="${mode === 'signup' ? 'new-password' : 'current-password'}"><button type="button" class="eye" id="au-eye" aria-label="Mostrar contraseña">${EYE}</button></span></label>
        ${mode === 'signup' ? '<label class="check"><input type="checkbox" id="au-age"><span>Tengo 14 años o más y entiendo que mi @usuario, las rutinas que publique y mis logros (si lo permito) serán visibles para otras personas con cuenta.</span></label>' : ''}
        <p class="small" id="au-msg" style="min-height:18px;margin:8px 2px;color:var(--danger)"></p>
        <button class="btn primary block" id="au-go">${mode === 'signup' ? 'Crear cuenta' : 'Entrar'}</button>
        ${mode === 'login' ? '<button type="button" class="link" id="au-forgot" style="margin-top:8px">Olvidé mi contraseña</button>' : ''}
      </form>
      <p class="note">Tus entrenamientos y comidas se respaldan cifrados: solo tú puedes leerlos.</p>`, (b) => {
      $('#au-mode', b).addEventListener('click', (e) => { const x = e.target.closest('[data-m]'); if (x) openAuth(x.dataset.m, afterAuth); });
      $('#au-eye', b).addEventListener('click', () => { const i = $('#au-pass', b); i.type = i.type === 'password' ? 'text' : 'password'; });
      const fg = $('#au-forgot', b);
      if (fg) fg.addEventListener('click', async () => { const em = $('#au-email', b).value.trim(), m = $('#au-msg', b); if (!em) { m.textContent = 'Escribe tu correo arriba'; return; } try { await api.resetPassword(em); m.style.color = 'var(--muted)'; m.textContent = 'Te enviamos un correo para crear una contraseña nueva.'; } catch (err) { m.textContent = errText(err); } });
      $('#au-form', b).addEventListener('submit', async (e) => {
        e.preventDefault();
        const m = $('#au-msg', b), pw = $('#au-pass', b).value; let em = $('#au-email', b).value.trim();
        m.style.color = 'var(--danger)';
        if (!em || !pw) { m.textContent = 'Escribe tu correo y contraseña'; return; }
        const go = $('#au-go', b); go.disabled = true;
        try {
          if (mode === 'signup') {
            const nm = $('#au-name', b).value.trim();
            if (!nm) { m.textContent = 'Escribe tu nombre'; return; }
            if (!$('#au-age', b).checked) { m.textContent = 'Confirma la casilla para continuar'; return; }
            const sug = emailTypo(em);
            if (sug && confirm(`¿Quisiste escribir ${sug}?\n\nAceptar: usar ${sug}\nCancelar: dejar ${em}`)) { em = sug; $('#au-email', b).value = sug; }
            const r = await api.signUp(em, pw, nm);
            if (!P().name) P().name = nm;
            if (r.needsConfirm) { m.style.color = 'var(--accent)'; m.textContent = `Te enviamos un correo a ${em} para confirmar tu cuenta. Confírmalo y vuelve aquí a "Ya tengo cuenta". Si el correo está mal escrito, crea la cuenta de nuevo con el correcto.`; return; }
            await afterLogin(r.user, pw);
          } else {
            await afterLogin(await api.signIn(em, pw), pw);
          }
        } catch (err) { m.textContent = errText(err); }
        finally { go.disabled = false; }
      });
    });
  }
  async function afterLogin(u, password) {
    user = u;
    closeSheet();
    try { await unlockVault(password); } catch (err) { toast(errText(err)); needsUnlock = true; }
    if (!P().name && u.name) P().name = u.name;
    save({ silent: true });
    await syncNow(true);
    await loadProfile();
    toast('Sesión iniciada');
    const f = afterAuth; afterAuth = null;
    if (f) f(); else render();
  }

  // ---------- Avisos push de la comunidad ----------
  function social(target, kind, ref, text) { if (api && api.notify && user && target && target !== user.id) api.notify({ type: 'social', target, kind, ref: ref || null, text: text || '' }).catch(() => {}); }
  const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const pushOn = () => !!(user && localStorage.getItem('sigma-push') === user.id && 'Notification' in window && Notification.permission === 'granted');
  const urlB64 = (b) => { const pd = '='.repeat((4 - (b.length % 4)) % 4); const r = atob((b + pd).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(r, (ch) => ch.charCodeAt(0)); };
  async function enablePush(quiet) {
    if (!api || !api.savePush || !user || !CFG.vapidPublicKey || !pushSupported()) { if (!quiet) toast('En iPhone, agrega Sigma Fit a tu pantalla de inicio para recibir avisos'); return false; }
    if (Notification.permission !== 'granted') { if (quiet) return false; if ((await Notification.requestPermission()) !== 'granted') { toast('Avisos no permitidos'); return false; } }
    try {
      const reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64(CFG.vapidPublicKey) });
      const j = sub.toJSON();
      await api.savePush({ endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth });
      localStorage.setItem('sigma-push', user.id);
      return true;
    } catch (e) { if (!quiet) toast('No se pudieron activar los avisos'); return false; }
  }
  async function disablePush() {
    try { const reg = await navigator.serviceWorker.ready; const sub = await reg.pushManager.getSubscription(); if (sub) { if (api && api.deletePush) await api.deletePush(sub.endpoint); await sub.unsubscribe(); } } catch (e) {}
    localStorage.removeItem('sigma-push');
  }

  // =====================================================================
  // ---------- Comunidad ----------
  // =====================================================================
  const comm = { pane: 0, following: new Set(), feed: [], loaded: false, loading: false, results: null };
  const ago = (iso) => { const s = Math.round((Date.now() - Date.parse(iso)) / 1000); if (s < 60) return 'recién'; if (s < 3600) return `hace ${Math.round(s / 60)} min`; if (s < 86400) return `hace ${Math.round(s / 3600)} h`; if (s < 7 * 86400) return `hace ${Math.round(s / 86400)} d`; return new Date(iso).toLocaleDateString('es-CL', { day: 'numeric', month: 'short' }); };
  function avatar(name, cls = 'av', img) { if (img) return `<span class="${cls} has-img" style="background-image:url('${String(img).replace(/'/g, '')}')"></span>`; const n = String(name || '?'); let h = 0; for (const ch of n) h = (h * 31 + ch.charCodeAt(0)) % 360; return `<span class="${cls}" style="background:hsl(${h} 45% 30%)">${esc(n.replace('@', '').charAt(0).toUpperCase())}</span>`; }
  const isValidUser = (u) => /^[a-z0-9._]{3,20}$/.test(u);
  async function loadFeed(force) {
    if (!api || !user || !profile || comm.loading || (comm.loaded && !force)) return;
    comm.loading = true;
    try {
      comm.following = new Set(await api.following());
      comm.feed = await api.feed([user.id, ...comm.following]);
      comm.loaded = true;
    } catch (e) { toast(errText(e)); }
    finally { comm.loading = false; if (tab === 'community') renderCommunity(); }
  }
  const isRecipe = (p) => !!(p && p.routine && p.routine.kind === 'receta');
  function recipePostHtml(p) {
    const pr = p.profiles || {}, likes = (p.post_likes || []).length, liked = (p.post_likes || []).some((l) => l.user_id === user.id);
    const nc = (p.post_comments && p.post_comments[0] && p.post_comments[0].count) || 0, r = p.routine || {}, ing = r.ing || [];
    const saved = (state.savedRecipes || []).some((x) => x.post === p.id);
    const meta = [r.min ? `${r.min} min` : '', r.meal ? mealName(r.meal) : '', r.kcal ? `${fmt(r.kcal)} kcal aprox.` : ''].filter(Boolean).join(' · ');
    return `<article class="card post" data-post="${p.id}">
      <header class="post-h" data-prof="${p.user_id}">${avatar(pr.display_name || pr.username, 'av', pr.avatar)}<div><b>${esc(pr.display_name || pr.username)}</b><span>@${esc(pr.username)} · ${ago(p.created_at)}</span></div></header>
      <h3 class="post-t">${esc(p.title)}</h3>${meta ? `<p class="small muted">${esc(meta)}</p>` : ''}${p.body ? `<p class="post-b">${esc(p.body)}</p>` : ''}
      <ul class="post-ing">${ing.slice(0, 5).map((x) => `<li>${esc(x)}</li>`).join('')}${ing.length > 5 ? `<li class="muted">y ${ing.length - 5} ingredientes más</li>` : ''}</ul>
      <button class="link" data-rview="${p.id}">Ver receta completa</button>
      <footer class="post-a"><button class="pa ${liked ? 'on' : ''}" data-like="${p.id}" aria-label="Me gusta">${liked ? '♥' : '♡'} ${likes || ''}</button><button class="pa" data-comm="${p.id}" aria-label="Comentarios">💬 ${nc || ''}</button><span class="grow"></span>
        ${p.user_id === user.id ? `<button class="pa" data-delpost="${p.id}">Borrar</button>` : `<button class="pa copy" data-rsave="${p.id}" ${saved ? 'disabled' : ''}>${saved ? 'Guardada' : 'Guardar receta'}${p.copies ? ` · ${p.copies}` : ''}</button>`}</footer></article>`;
  }
  function viewRecipeSheet(r, opts = {}) {
    openSheet(`<div class="sheet-head"><h2>${esc(r.title)}</h2></div>
      <p class="muted small">${esc([r.min ? `${r.min} minutos` : '', r.meal ? mealName(r.meal) : '', r.kcal ? `${fmt(r.kcal)} kcal aprox. por porción` : '', r.from ? `de ${r.from}` : ''].filter(Boolean).join(' · '))}</p>
      ${r.body ? `<p class="post-b" style="margin-top:8px">${esc(r.body)}</p>` : ''}
      <div class="sec"><h3>Ingredientes</h3></div><ul class="card rec-ing">${(r.ing || []).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      ${(r.steps || []).length ? `<div class="sec"><h3>Preparación</h3></div><ol class="card rec-steps">${r.steps.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}
      ${opts.action || ''}`, opts.mount);
  }
  function saveRecipeFromPost(p, refresh) {
    if ((state.savedRecipes || []).some((x) => x.post === p.id)) return;
    const r = p.routine || {};
    state.savedRecipes.push(touch({ id: uid(), post: p.id, title: p.title, body: p.body || '', min: r.min || 0, meal: r.meal || '', kcal: r.kcal || 0, ing: r.ing || [], steps: r.steps || [], from: `@${(p.profiles || {}).username || ''}` }));
    save();
    api.countCopy(p.id).catch(() => {}); p.copies = (p.copies || 0) + 1; social(p.user_id, 'copy', p.id);
    toast(`"${p.title}" quedó en tus recetas`); if (refresh) refresh();
  }
  const isWorkout = (p) => !!(p && p.routine && p.routine.kind === 'entreno');
  const dayWord = (d) => { if (!d) return ''; if (d === dayKey()) return 'hoy'; const y = new Date(); y.setDate(y.getDate() - 1); return d === dayKey(y) ? 'ayer' : `el ${fmtDay(d)}`; };
  function postHtml(p) {
    if (isRecipe(p)) return recipePostHtml(p);
    const pr = p.profiles || {}, who = esc(pr.display_name || pr.username), likes = (p.post_likes || []).length, liked = (p.post_likes || []).some((l) => l.user_id === user.id);
    const nc = (p.post_comments && p.post_comments[0] && p.post_comments[0].count) || 0, r = p.routine || {}, items = r.items || [], wk = isWorkout(p);
    const line = wk ? `<b>${who}</b> hizo <b>${esc(p.title)}</b> ${dayWord(r.date)}` : `<b>${who}</b> compartió la rutina <b>${esc(p.title)}</b>`;
    const meta = wk ? [r.min ? fmtDur(r.min) : '', r.sets ? `${r.sets} series` : '', r.vol ? `${fmt(r.vol)} kg` : ''].filter(Boolean).join(' · ') : `${items.length} ejercicios`;
    return `<article class="card post wk" data-post="${p.id}">
      <header class="post-h" data-prof="${p.user_id}">${avatar(pr.display_name || pr.username, 'av', pr.avatar)}<div><p class="wk-line">${line}</p><span>@${esc(pr.username)} · ${ago(p.created_at)}</span></div></header>
      <p class="wk-meta">${esc(meta)}${r.prs ? ` <span class="pr-badge">${r.prs} ${r.prs === 1 ? 'récord' : 'récords'}</span>` : ''}</p>
      <div class="wk-thumbs" data-view="${p.id}">${items.slice(0, 4).map((it) => thumbHtml(it.ex, 'wk-img')).join('')}${items.length > 4 ? `<span class="wk-more">+${items.length - 4}</span>` : ''}</div>
      <footer class="post-a"><button class="pa ${liked ? 'on' : ''}" data-like="${p.id}" aria-label="Me gusta">${liked ? '♥' : '♡'} ${likes || ''}</button><button class="pa" data-comm="${p.id}" aria-label="Comentarios">💬 ${nc || ''}</button><span class="grow"></span><button class="pa copy" data-view="${p.id}">Ver rutina</button></footer></article>`;
  }
  // detalle de una publicación de ejercicio: lo que hizo y copiar
  function viewWorkout(p, refresh) {
    const r = p.routine || {}, items = r.items || [], wk = isWorkout(p), mine = p.user_id === user.id, pr = p.profiles || {};
    const setsTxt = (it) => {
      if (wk && it.done) return it.done.map((d) => (it.type === 'peso' ? `${String(Math.round(d.w * 10) / 10).replace('.', ',')} kg × ${d.r}` : it.type === 'tiempo' ? `${d.r} min` : `${d.r} reps`)).join(' · ');
      return `${it.sets}×${esc(it.reps)}`;
    };
    openSheet(`<div class="sheet-head"><h2>${esc(p.title)}</h2></div>
      <p class="muted small">${wk ? `@${esc(pr.username)} · ${dayWord(r.date)}${r.min ? ` · ${fmtDur(r.min)}` : ''}${r.vol ? ` · ${fmt(r.vol)} kg de volumen` : ''}` : `Rutina de @${esc(pr.username)}`}</p>
      <div class="card flat wk-list">${items.map((it) => `<div class="list-row">${thumbHtml(it.ex, 'pe-img')}<div class="grow"><b>${esc(it.name || exById(it.ex).name)}</b><span>${setsTxt(it)}</span></div></div>`).join('')}</div>
      ${mine ? '<button class="btn block danger" id="wv-del" style="margin-top:12px">Borrar publicación</button>'
        : `<div class="row-btns" style="margin-top:12px"><button class="btn primary" id="wv-now">Copiar y entrenar ahora</button><button class="btn" id="wv-save">Copiar y guardar</button></div>${p.copies ? `<p class="small muted" style="margin-top:6px;text-align:center">Copiada ${p.copies} ${p.copies === 1 ? 'vez' : 'veces'}</p>` : ''}`}`, (b) => {
      const d = $('#wv-del', b);
      if (d) d.addEventListener('click', async () => { if (!confirm('¿Borrar esta publicación?')) return; try { await api.deletePost(p.id); comm.feed = comm.feed.filter((x) => x.id !== p.id); closeSheet(); if (refresh) refresh(); toast('Publicación borrada'); } catch (e) { toast(errText(e)); } });
      const sv = $('#wv-save', b); if (sv) sv.addEventListener('click', () => { copyRoutine(p, refresh); closeSheet(); });
      const nw = $('#wv-now', b); if (nw) nw.addEventListener('click', () => { const rt = copyRoutine(p, refresh); closeSheet(); if (rt) { go('train'); setTimeout(() => startSession(rt), 120); } });
    });
  }
  function bindPosts(root, list, refresh) {
    $$('[data-like]', root).forEach((b) => b.addEventListener('click', async () => {
      const p = list.find((x) => x.id === b.dataset.like); const liked = p.post_likes.some((l) => l.user_id === user.id);
      try { if (liked) { await api.unlike(p.id); p.post_likes = p.post_likes.filter((l) => l.user_id !== user.id); } else { await api.like(p.id); p.post_likes.push({ user_id: user.id }); social(p.user_id, 'like', p.id); } refresh(); } catch (e) { toast(errText(e)); }
    }));
    $$('[data-comm]', root).forEach((b) => b.addEventListener('click', () => openComments(list.find((x) => x.id === b.dataset.comm), refresh)));
    $$('[data-view]', root).forEach((b) => b.addEventListener('click', () => viewWorkout(list.find((x) => x.id === b.dataset.view), refresh)));
    $$('[data-rsave]', root).forEach((b) => b.addEventListener('click', () => saveRecipeFromPost(list.find((x) => x.id === b.dataset.rsave), refresh)));
    $$('[data-rview]', root).forEach((b) => b.addEventListener('click', () => { const p = list.find((x) => x.id === b.dataset.rview); const mine = p.user_id === user.id, saved = (state.savedRecipes || []).some((x) => x.post === p.id);
      viewRecipeSheet({ ...p.routine, title: p.title, body: p.body, from: `@${(p.profiles || {}).username || ''}` }, { action: mine || saved ? '' : '<button class="btn primary block" id="rv-save" style="margin-top:14px">Guardar en mis recetas</button>', mount: (sb) => { const x = $('#rv-save', sb); if (x) x.addEventListener('click', () => { saveRecipeFromPost(p, refresh); closeSheet(); }); } }); }));
    $$('[data-delpost]', root).forEach((b) => b.addEventListener('click', async () => { if (!confirm('¿Borrar esta publicación?')) return; try { await api.deletePost(b.dataset.delpost); const i = list.findIndex((x) => x.id === b.dataset.delpost); if (i > -1) list.splice(i, 1); comm.feed = comm.feed.filter((x) => x.id !== b.dataset.delpost); refresh(); toast('Publicación borrada'); } catch (e) { toast(errText(e)); } }));
    $$('[data-prof]', root).forEach((b) => b.addEventListener('click', () => openProfile(b.dataset.prof)));
  }
  function copyRoutine(p, refresh) {
    const r = p.routine || {};
    const items = (r.items || []).map((it) => {
      let ex = it.ex;
      if (!allEx().some((e) => e.id === ex)) { // ejercicio propio de otra persona: se crea igual aquí
        const c = touch({ id: `c-${uid()}`, name: it.name || 'Ejercicio', muscle: it.muscle || 'core', equip: 'propio', type: it.type || 'peso' });
        state.customEx.push(c); ex = c.id;
      }
      if (it.done) { const rs = it.done.map((d) => d.r).filter(Boolean); return { ex, sets: it.done.length || 3, reps: String(it.reps || (rs.length ? Math.max(...rs) : 10)), rest: it.rest || 90 }; }
      return { ex, sets: it.sets || 3, reps: it.reps || '10', rest: it.rest || 90 };
    });
    if (!items.length) return null;
    const rt = touch({ id: uid(), name: p.title.slice(0, 40), items, from: `@${(p.profiles || {}).username || ''}` });
    state.routines.push(rt);
    save();
    api.countCopy(p.id).catch(() => {}); p.copies = (p.copies || 0) + 1; social(p.user_id, 'copy', p.id);
    toast(`"${p.title}" quedó en tus rutinas`); if (refresh) refresh();
    return rt;
  }
  function openComments(p, refresh) {
    const draw = async (b) => {
      const box = $('#cm-list', b); box.innerHTML = '<p class="empty">Cargando…</p>';
      try {
        const cs = await api.comments(p.id);
        box.innerHTML = cs.length ? cs.map((c) => `<div class="cm">${avatar((c.profiles || {}).display_name || (c.profiles || {}).username, 'av sm', (c.profiles || {}).avatar)}<div class="grow"><b>${esc((c.profiles || {}).display_name || '')}</b> <span class="muted small">@${esc((c.profiles || {}).username || '')} · ${ago(c.created_at)}</span><p>${esc(c.body)}</p></div>${c.user_id === user.id || p.user_id === user.id ? `<button class="ic-btn" data-cdel="${c.id}" aria-label="Borrar comentario">${ICON.x}</button>` : ''}</div>`).join('') : '<p class="empty">Sé el primero en comentar.</p>';
        p.post_comments = [{ count: cs.length }];
        $$('[data-cdel]', b).forEach((x) => x.addEventListener('click', async () => { try { await api.deleteComment(x.dataset.cdel); draw(b); } catch (e) { toast(errText(e)); } }));
      } catch (e) { box.innerHTML = `<p class="empty">${esc(errText(e))}</p>`; }
    };
    sheetClose = () => { if (refresh) refresh(); };
    openSheet(`<div class="sheet-head"><h2>${esc(p.title)}</h2></div><div id="cm-list"></div>
      <form id="cm-form" class="cm-form"><input id="cm-in" maxlength="300" placeholder="Escribe un comentario" autocomplete="off"><button class="btn primary sm">Enviar</button></form>`, (b) => {
      draw(b);
      $('#cm-form', b).addEventListener('submit', async (e) => { e.preventDefault(); const v = $('#cm-in', b).value.trim(); if (!v) return; try { await api.comment(p.id, v); social(p.user_id, 'comment', p.id, v); $('#cm-in', b).value = ''; draw(b); } catch (err) { toast(errText(err)); } });
    });
  }
  async function openFollowList(uid, which, pr) {
    const title = which === 'followers' ? 'Seguidores' : 'Siguiendo';
    openSheet(`<div class="sheet-head"><h2>${title}</h2></div><p class="muted small">@${esc(pr.username)}</p><div id="fl-list"><p class="empty">Cargando…</p></div>`, async (b) => {
      try {
        const rs = await api.followList(uid, which);
        $('#fl-list', b).innerHTML = rs.length ? `<div class="card list">${rs.map((r) => `<div class="list-row tap" data-prof="${r.user_id}">${avatar(r.display_name || r.username, 'av sm', r.avatar)}<div class="grow"><b>${esc(r.display_name || r.username)}</b><span>@${esc(r.username)}</span></div><span class="small ${comm.following.has(r.user_id) ? 'muted' : 'up'}">${r.user_id === user.id ? 'Tú' : comm.following.has(r.user_id) ? 'Siguiendo' : 'Ver'}</span></div>`).join('')}</div>`
          : `<p class="empty">${which === 'followers' ? 'Aún no tiene seguidores.' : 'Aún no sigue a nadie.'}</p>`;
        $$('[data-prof]', b).forEach((x) => x.addEventListener('click', () => openProfile(x.dataset.prof)));
      } catch (e) { $('#fl-list', b).innerHTML = `<p class="empty">${esc(errText(e))}</p>`; }
    });
  }
  async function openProfile(uid) {
    openSheet('<p class="empty">Cargando perfil…</p>');
    try {
      const [pr, cnt, posts] = await Promise.all([api.getProfile(uid), api.counts(uid), api.userPosts(uid)]);
      if (!pr) { openSheet('<p class="empty">Este perfil ya no existe.</p>'); return; }
      const me = uid === user.id, st = pr.stats || {}, follows = comm.following.has(uid);
      const draw = () => openSheet(`<div class="prof-h">${avatar(pr.display_name || pr.username, 'av lg', pr.avatar)}<div><h2>${esc(pr.display_name || pr.username)}</h2><span class="muted">@${esc(pr.username)}</span></div></div>
        ${pr.bio ? `<p class="post-b">${esc(pr.bio)}</p>` : ''}
        <div class="stat-grid"><button type="button" class="stat tap" data-fl="followers"><b class="num">${cnt.followers}</b><span>seguidores</span></button><button type="button" class="stat tap" data-fl="following"><b class="num">${cnt.following}</b><span>siguiendo</span></button><div class="stat"><b class="num">${posts.length}</b><span>publicaciones</span></div></div>
        ${me ? '<button class="btn block" id="pf-edit" style="margin-top:12px">Editar perfil</button>' : `<button class="btn ${comm.following.has(uid) ? '' : 'primary'} block" id="pf-follow" style="margin-top:12px">${comm.following.has(uid) ? 'Siguiendo' : 'Seguir'}</button>`}
        ${pr.show_stats && st.sessions !== undefined ? `<h3 class="sub-h">Logros</h3><div class="stat-grid"><div class="stat"><b class="num">${st.sessions}</b><span>sesiones</span></div><div class="stat"><b class="num">${st.prs}</b><span>récords</span></div><div class="stat"><b class="num">${st.streak}</b><span>semanas seguidas</span></div></div>
          ${(st.top || []).length ? `<div class="card flat">${st.top.map((t) => `<div class="list-row"><div class="grow"><b>${esc(t.name)}</b></div><div class="end num">${t.kg} kg</div></div>`).join('')}</div>` : ''}${achievementsHtml(st.achievements || [])}` : `<p class="note">${me ? 'Tus logros están ocultos. Puedes mostrarlos en "Editar perfil".' : 'Esta persona mantiene sus logros privados.'}</p>`}
        <h3 class="sub-h">Publicaciones</h3><div id="pf-posts">${posts.length ? posts.map(postHtml).join('') : '<p class="empty">Aún no hay publicaciones.</p>'}</div>`, (b) => {
        const fb = $('#pf-follow', b);
        if (fb) fb.addEventListener('click', async () => {
          fb.disabled = true;
          try { if (comm.following.has(uid)) { await api.unfollow(uid); comm.following.delete(uid); cnt.followers--; } else { await api.follow(uid); comm.following.add(uid); cnt.followers++; social(uid, 'follow'); } comm.loaded = false; draw(); } catch (e) { toast(errText(e)); fb.disabled = false; }
        });
        const eb = $('#pf-edit', b); if (eb) eb.addEventListener('click', () => editProfile());
        $$('[data-fl]', b).forEach((x) => x.addEventListener('click', () => openFollowList(uid, x.dataset.fl, pr)));
        bindPosts($('#pf-posts', b), posts, draw);
      });
      void follows; draw();
    } catch (e) { openSheet(`<p class="empty">${esc(errText(e))}</p>`); }
  }
  function profileForm(pre, submitLabel, onDone) {
    return [`<label class="field"><span>Nombre de usuario</span><span class="at"><i>@</i><input id="pr-user" value="${esc(pre.username || '')}" maxlength="20" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="tu.usuario"></span></label>
      <p class="small muted" id="pr-hint" style="margin:-4px 2px 6px">3 a 20 caracteres: letras, números, punto o guion bajo.</p>
      <label class="field"><span>Nombre visible</span><input id="pr-name" value="${esc(pre.display_name || P().name || '')}" maxlength="40"></label>
      <label class="field"><span>Sobre ti (opcional)</span><input id="pr-bio" value="${esc(pre.bio || '')}" maxlength="160" placeholder="Ej: Geólogo, entreno 4 días, busco ganar fuerza"></label>
      <label class="check"><input type="checkbox" id="pr-stats" ${pre.show_stats === false ? '' : 'checked'}><span>Mostrar mis logros y récords en mi perfil</span></label>
      <label class="check"><input type="checkbox" id="pr-share" ${P().shareWorkouts === false ? '' : 'checked'}><span>Compartir mis entrenamientos con quienes me siguen al terminar cada sesión</span></label>
      <p class="small" id="pr-msg" style="min-height:18px;margin:8px 2px;color:var(--danger)"></p>
      <button class="btn primary block" id="pr-ok">${submitLabel}</button>`, (b) => {
      const u = $('#pr-user', b), hint = $('#pr-hint', b);
      let t = null;
      u.addEventListener('input', () => {
        u.value = u.value.toLowerCase().replace(/[^a-z0-9._]/g, '');
        clearTimeout(t);
        if (!isValidUser(u.value)) { hint.textContent = '3 a 20 caracteres: letras, números, punto o guion bajo.'; hint.style.color = ''; return; }
        t = setTimeout(async () => { try { const ok = await api.usernameFree(u.value); hint.textContent = ok ? `@${u.value} está disponible` : `@${u.value} ya está ocupado`; hint.style.color = ok ? 'var(--accent)' : 'var(--danger)'; } catch (e) {} }, 350);
      });
      $('#pr-ok', b).addEventListener('click', async () => {
        const m = $('#pr-msg', b), username = u.value.trim();
        if (!isValidUser(username)) { m.textContent = 'Elige un @usuario válido'; u.focus(); return; }
        $('#pr-ok', b).disabled = true;
        try {
          if (!(await api.usernameFree(username))) { m.textContent = 'Ese @usuario ya está ocupado'; return; }
          const show = $('#pr-stats', b).checked;
          P().shareWorkouts = $('#pr-share', b).checked; save();
          profile = await api.saveProfile({ username, display_name: $('#pr-name', b).value.trim(), bio: $('#pr-bio', b).value.trim(), show_stats: show, stats: show ? publicStats() : {} });
          lastStats = JSON.stringify(profile.stats || {});
          onDone();
        } catch (e) { m.textContent = errText(e); }
        finally { const x = $('#pr-ok', b); if (x) x.disabled = false; }
      });
    }];
  }
  function editProfile() {
    const [html, mount] = profileForm(profile || {}, 'Guardar', () => { closeSheet(); toast('Perfil actualizado'); render(); });
    openSheet(`<div class="sheet-head"><h2>Tu perfil</h2></div>${html}`, mount);
  }
  function openPublishRecipe() {
    const fromApp = (id) => { const r = D.RECIPES.find((x) => x.id === id); if (!r) return null; return { title: r.name, min: r.min, meal: r.meals[0], ing: r.ing.map(([fid, g]) => `${foodById(fid).name}: ${fmt(g)} g`), steps: r.steps.slice(), kcal: Math.round(recipeMacros(r).kcal) }; };
    let meal = mealNow(), base = null;
    openSheet(`<div class="sheet-head"><h2>Publicar una receta</h2></div><p class="muted small">La verán tus seguidores y quienes visiten tu perfil; podrán guardarla.</p>
      <label class="field"><span>Partir de una receta de Sigma (opcional)</span><select id="pr-base"><option value="">Receta propia</option>${D.RECIPES.map((r) => `<option value="${r.id}">${esc(r.name)}</option>`).join('')}</select></label>
      <label class="field"><span>Título</span><input id="pr-t" maxlength="60" placeholder="Ej: Porotos con riendas livianos"></label>
      <p class="small muted" style="margin:4px 2px 6px">Comida</p><div class="chips" id="pr-meal">${D.MEALS.map(([m, n]) => `<button type="button" class="chip ${m === meal ? 'on' : ''}" data-m="${m}">${n}</button>`).join('')}</div>
      <label class="field"><span>Tiempo (min)</span><input id="pr-min" inputmode="numeric" placeholder="20"></label>
      <label class="field"><span>Ingredientes (uno por línea)</span><textarea id="pr-ing" rows="5" placeholder="Avena: 50 g&#10;Leche descremada: 200 ml&#10;Plátano: 1"></textarea></label>
      <label class="field"><span>Preparación (un paso por línea)</span><textarea id="pr-steps" rows="4"></textarea></label>
      <label class="field"><span>Comentario (opcional)</span><textarea id="pr-b" maxlength="500" rows="2" placeholder="Ej: ideal después de entrenar"></textarea></label>
      <button class="btn primary block" id="pr-ok">Publicar</button>`, (b) => {
      $('#pr-meal', b).addEventListener('click', (e) => { const c = e.target.closest('[data-m]'); if (!c) return; meal = c.dataset.m; $$('#pr-meal .chip', b).forEach((x) => x.classList.toggle('on', x === c)); });
      $('#pr-base', b).addEventListener('change', (e) => {
        base = fromApp(e.target.value); if (!base) return;
        $('#pr-t', b).value = base.title; $('#pr-min', b).value = base.min; $('#pr-ing', b).value = base.ing.join('\n'); $('#pr-steps', b).value = base.steps.join('\n');
        meal = base.meal; $$('#pr-meal .chip', b).forEach((x) => x.classList.toggle('on', x.dataset.m === meal));
      });
      $('#pr-ok', b).addEventListener('click', async () => {
        const title = $('#pr-t', b).value.trim(), lines = (id) => $(id, b).value.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 40).map((x) => x.slice(0, 200));
        const ing = lines('#pr-ing'), steps = lines('#pr-steps');
        if (!title) { toast('Ponle un título'); $('#pr-t', b).focus(); return; }
        if (!ing.length) { toast('Agrega al menos un ingrediente'); $('#pr-ing', b).focus(); return; }
        const same = base && ing.join('|') === base.ing.join('|');
        $('#pr-ok', b).disabled = true;
        try {
          await api.publish({ title, body: $('#pr-b', b).value.trim(), routine: { kind: 'receta', meal, min: Math.round(num($('#pr-min', b).value)) || 0, ing, steps, kcal: same ? base.kcal : 0 } });
          closeSheet(); toast('Receta publicada'); comm.loaded = false; comm.pane = 1; loadFeed(true);
        } catch (e) { toast(errText(e)); $('#pr-ok', b).disabled = false; }
      });
    });
  }
  function openPublish() {
    if (!state.routines.length) { toast('Primero crea una rutina en Entreno'); return; }
    let sel = state.routines[0].id;
    openSheet(`<div class="sheet-head"><h2>Publicar una rutina</h2></div><p class="muted small">La verán tus seguidores y quienes visiten tu perfil; podrán copiarla.</p>
      <label class="field"><span>Rutina</span><select id="pb-r">${state.routines.map((r) => `<option value="${r.id}">${esc(r.name)}</option>`).join('')}</select></label>
      <label class="field"><span>Título</span><input id="pb-t" maxlength="60" value="${esc(state.routines[0].name)}"></label>
      <label class="field"><span>Descripción (opcional)</span><textarea id="pb-b" maxlength="500" rows="3" placeholder="Ej: la hago lunes y jueves; subo peso cada 2 semanas"></textarea></label>
      <button class="btn primary block" id="pb-ok">Publicar</button>`, (b) => {
      $('#pb-r', b).addEventListener('change', (e) => { sel = e.target.value; $('#pb-t', b).value = state.routines.find((r) => r.id === sel).name; });
      $('#pb-ok', b).addEventListener('click', async () => {
        const r = state.routines.find((x) => x.id === sel), title = $('#pb-t', b).value.trim();
        if (!title) { $('#pb-t', b).focus(); return; }
        $('#pb-ok', b).disabled = true;
        try {
          await api.publish({ title, body: $('#pb-b', b).value.trim(), routine: { name: r.name, items: r.items.map((it) => { const ex = exById(it.ex); return { ex: it.ex, name: ex.name, muscle: ex.muscle, type: ex.type, sets: it.sets, reps: it.reps, rest: it.rest }; }) } });
          closeSheet(); toast('Rutina publicada'); comm.loaded = false; loadFeed(true);
        } catch (e) { toast(errText(e)); $('#pb-ok', b).disabled = false; }
      });
    });
  }
  function feedBlock(list, what) {
    if (!comm.loaded) return '<p class="empty">Cargando…</p>';
    if (list.length) return list.map(postHtml).join('');
    return `<div class="card"><p class="empty">${comm.following.size ? `Las personas que sigues aún no publican ${what}.` : `Busca a tus amigos por su @usuario y síguelos para ver sus ${what} aquí.`}</p></div>`;
  }
  function renderCommunity() {
    const box = $('#tab-community');
    if (!api) { box.innerHTML = '<div class="card intro"><h3>Comunidad</h3><p class="muted small">La comunidad estará disponible pronto.</p></div>'; return; }
    if (!user) {
      box.innerHTML = `<div class="card intro hero-texture"><h2>Entrena acompañado</h2><p class="muted">Crea tu cuenta para respaldar tus entrenamientos, seguir a otras personas, ver sus rutinas, copiarlas y mostrar tus logros.</p>
        <div class="row-btns"><button class="btn primary" data-au="signup">Crear cuenta</button><button class="btn" data-au="login">Iniciar sesión</button></div><p class="note">Es la misma cuenta de Phinance.</p></div>`;
      $$('[data-au]', box).forEach((b) => b.addEventListener('click', () => openAuth(b.dataset.au)));
      return;
    }
    if (!profile) {
      const [html, mount] = profileForm({}, 'Crear mi perfil', () => { toast('¡Perfil creado!'); comm.loaded = false; renderCommunity(); });
      box.innerHTML = `<div class="card"><h2>Elige tu @usuario</h2><p class="muted small" style="margin-bottom:6px">Así te encuentran otras personas para seguirte.</p>${html}</div>`;
      mount(box);
      return;
    }
    box.innerHTML = `<div class="cm-top">
        <div class="cm-tabs" id="cm-seg" role="tablist"><button role="tab" data-p="0" class="${comm.pane ? '' : 'on'}">Ejercicio</button><button role="tab" data-p="1" class="${comm.pane ? 'on' : ''}">Comidas</button></div>
        <button class="cm-me" id="cm-me" aria-label="Mi perfil">${avatar(profile.display_name || profile.username, 'av sm', P().photo || profile.avatar)}</button>
      </div>
      <label class="cm-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input id="cm-q" type="search" placeholder="Buscar personas" autocomplete="off" autocapitalize="none"></label>
      <div id="cm-res"></div>
      ${pushOn() || !pushSupported() || localStorage.getItem('sigma-push-no') ? '' : '<div class="card push-ask"><div class="grow"><b>Activa los avisos</b><span>Entérate cuando alguien te siga, comente o copie tus rutinas.</span></div><button class="btn primary sm" id="cm-push">Activar</button><button class="ic-btn" id="cm-push-no" aria-label="Ahora no">' + ICON.x + '</button></div>'}
      <div class="cm-pager" id="cm-pager">
        <section class="cm-pane" aria-label="Rutinas">
          <div class="sec cm-sec"><h3>Entrenamientos</h3><button class="link" data-ref aria-label="Actualizar">Actualizar</button></div>
          <div id="cm-feed">${feedBlock(comm.feed.filter((p) => !isRecipe(p)), 'entrenamientos')}</div>
        </section>
        <section class="cm-pane" aria-label="Recetas">
          <div class="sec cm-sec"><h3>Recetas</h3><button class="link" id="cm-pubr">+ Publicar receta</button></div>
          <div id="cm-feed-r">${feedBlock(comm.feed.filter(isRecipe), 'recetas')}</div>
        </section>
      </div>`;
    $('#cm-me').addEventListener('click', () => openProfile(user.id));
    $('#cm-pubr').addEventListener('click', openPublishRecipe);
    const pager = $('#cm-pager'), segs = $$('#cm-seg [data-p]');
    const setPane = (i, smooth) => { comm.pane = i; segs.forEach((x) => { const on = +x.dataset.p === i; x.classList.toggle('on', on); x.setAttribute('aria-selected', String(on)); }); if (smooth !== null) pager.scrollTo({ left: i * pager.clientWidth, behavior: smooth ? 'smooth' : 'auto' }); };
    segs.forEach((x) => x.addEventListener('click', () => setPane(+x.dataset.p, true)));
    let st = null; pager.addEventListener('scroll', () => { clearTimeout(st); st = setTimeout(() => { const i = Math.round(pager.scrollLeft / Math.max(1, pager.clientWidth)); if (i !== comm.pane) setPane(i, null); }, 80); }, { passive: true });
    requestAnimationFrame(() => setPane(comm.pane || 0, false));
    const pa = $('#cm-push'); if (pa) pa.addEventListener('click', async () => { if (await enablePush(false)) { toast('Avisos activados'); renderCommunity(); } });
    const pn = $('#cm-push-no'); if (pn) pn.addEventListener('click', () => { localStorage.setItem('sigma-push-no', '1'); renderCommunity(); });
    $$('[data-ref]').forEach((x) => x.addEventListener('click', () => { comm.loaded = false; loadFeed(true); }));
    let qt = null;
    $('#cm-q').addEventListener('input', (e) => {
      clearTimeout(qt); const q = e.target.value.trim();
      if (q.length < 2) { $('#cm-res').innerHTML = ''; return; }
      qt = setTimeout(async () => {
        try {
          const rs = (await api.search(q.replace(/^@/, ''))).filter((r) => r.user_id !== user.id);
          $('#cm-res').innerHTML = `<div class="card list">${rs.length ? rs.map((r) => `<div class="list-row tap" data-prof="${r.user_id}">${avatar(r.display_name || r.username, 'av sm', r.avatar)}<div class="grow"><b>${esc(r.display_name || r.username)}</b><span>@${esc(r.username)}</span></div><span class="small ${comm.following.has(r.user_id) ? 'muted' : 'up'}">${comm.following.has(r.user_id) ? 'Siguiendo' : 'Ver'}</span></div>`).join('') : '<p class="empty">No encontré a nadie con ese nombre.</p>'}</div>`;
          $$('[data-prof]', $('#cm-res')).forEach((x) => x.addEventListener('click', () => openProfile(x.dataset.prof)));
        } catch (err) { $('#cm-res').innerHTML = `<p class="empty">${esc(errText(err))}</p>`; }
      }, 300);
    });
    bindPosts($('#cm-feed'), comm.feed, renderCommunity);
    bindPosts($('#cm-feed-r'), comm.feed, renderCommunity);
    if (!comm.loaded) loadFeed();
  }

  // ---------- Cuenta en Ajustes ----------
  function accountHtml() {
    if (!api) return '';
    if (!user) return `<div class="sec"><h3>Cuenta</h3></div><div class="card"><p class="small muted">Respalda tus datos cifrados, úsalos en otro teléfono y únete a la comunidad. Es la misma cuenta de Phinance.</p><div class="row-btns"><button class="btn primary" data-au="signup">Crear cuenta</button><button class="btn" data-au="login">Iniciar sesión</button></div></div>`;
    return `<div class="sec"><h3>Cuenta</h3></div><div class="card">
      <div class="set-row"><label>Correo</label><span class="muted small">${esc(user.email)}</span></div>
      ${profile ? `<div class="set-row"><label>Usuario</label><button class="link" id="ac-prof">@${esc(profile.username)}</button></div>
        <div class="set-row"><label>Avisos de la comunidad</label><button class="btn sm" id="ac-push">${pushOn() ? 'Desactivar' : 'Activar'}</button></div>` : ''}
      ${needsUnlock ? `<div class="unlock"><p class="small">Confirma tu contraseña para proteger y respaldar tus datos.</p><div class="pw" style="margin-top:6px"><input id="ac-pass" type="password" autocomplete="current-password" placeholder="Tu contraseña"></div><button class="btn primary block" id="ac-unlock" style="margin-top:8px">Confirmar</button></div>`
        : `<div class="set-row"><label>Respaldo cifrado</label><span class="muted small">${state.meta.lastSync ? ago(new Date(state.meta.lastSync).toISOString()) : 'pendiente'}</span></div>`}
      <div class="row-btns"><button class="btn" id="ac-sync">Sincronizar</button><button class="btn danger" id="ac-out">Cerrar sesión</button></div>
      <button class="link" id="ac-del" style="margin-top:10px;color:var(--danger)">Borrar mi cuenta</button></div>`;
  }
  function bindAccount(root) {
    $$('[data-au]', root).forEach((b) => b.addEventListener('click', () => openAuth(b.dataset.au)));
    const pb = $('#ac-prof', root); if (pb) pb.addEventListener('click', () => editProfile());
    const pu = $('#ac-push', root); if (pu) pu.addEventListener('click', async () => { if (pushOn()) { await disablePush(); toast('Avisos desactivados en este teléfono'); } else if (await enablePush(false)) toast('Avisos activados'); renderSettings(); });
    const ub = $('#ac-unlock', root);
    if (ub) ub.addEventListener('click', async () => { const pw = $('#ac-pass', root).value; if (!pw) return; ub.disabled = true; try { await api.signIn(user.email, pw); await unlockVault(pw); await syncNow(true); toast('Respaldo protegido'); renderSettings(); } catch (e) { toast(errText(e)); ub.disabled = false; } });
    const sb = $('#ac-sync', root); if (sb) sb.addEventListener('click', async () => { await syncNow(true); toast('Todo al día'); renderSettings(); });
    const ob = $('#ac-out', root);
    if (ob) ob.addEventListener('click', async () => {
      if (!confirm('¿Cerrar sesión? Tus datos quedan en este teléfono y respaldados en tu cuenta.')) return;
      await syncNow(); await disablePush(); try { localStorage.removeItem(vaultKey()); } catch (e) {}
      vault = null; try { await api.signOut(); } catch (e) {}
      user = null; profile = null; comm.loaded = false; render(); toast('Sesión cerrada');
    });
    const db = $('#ac-del', root);
    if (db) db.addEventListener('click', async () => {
      if (!confirm('¿Borrar tu cuenta? Se borra para Sigma Fit y Phinance: tu perfil, publicaciones, comentarios y respaldos en la nube. Los datos de este teléfono se mantienen.')) return;
      if (!confirm('No se puede deshacer. ¿Borrar definitivamente?')) return;
      try { await api.deleteAccount(); try { localStorage.removeItem(vaultKey()); } catch (e) {} user = null; profile = null; vault = null; state.meta.owner = null; save({ silent: true }); render(); toast('Tu cuenta fue borrada'); } catch (e) { toast(errText(e)); }
    });
  }


  // Apoya el proyecto: opinión pública y aporte voluntario (el link de aporte vive en matinavea-lab.github.io/apoyo.json)
  let supportCfg = null;
  function applySupport(root = document) {
    const put = (j) => $$('[data-donate]', root).forEach((a) => { if (j && j.donateUrl) { a.href = j.donateUrl; a.classList.remove('hidden'); if (j.label) a.textContent = j.label; } });
    if (supportCfg) { put(supportCfg); return; }
    fetch('https://matinavea-lab.github.io/apoyo.json', { cache: 'no-cache' }).then((r) => r.json()).then((j) => { supportCfg = j; put(j); }).catch(() => {});
  }

  // =====================================================================
  // ---------- Bienvenida ----------
  // =====================================================================
  let obCur = null, obTpl = true, obSkipAcc = false, obSkipUser = false, obWeeks = 8;
  function obList() {
    const l = [];
    if (api && !user && !obSkipAcc) l.push('cuenta');
    if (api && user && !profile && !obSkipUser) l.push('usuario');
    return l.concat(['nombre', 'sobre', 'objetivo', 'entreno', 'metas', 'comida']);
  }
  function openOnboarding() { obCur = obList()[0]; $('#onboard').classList.remove('hidden'); document.body.classList.add('locked'); renderOnboarding(); }
  function obGo(d) { const l = obList(); let i = l.indexOf(obCur); if (i < 0) i = 0; obCur = l[clamp(i + d, 0, l.length - 1)]; renderOnboarding(); $('#onboard').scrollTop = 0; }
  function finishOnboarding() {
    const p = P();
    p.onboarded = true;
    if (!state.body.length) state.body.push(touch({ id: uid(), date: dayKey(), weight: p.weight }));
    if (obTpl && !state.routines.length) buildFromTemplate(suggestTemplate());
    save();
    $('#onboard').classList.add('hidden'); document.body.classList.remove('locked');
    go('home'); toast(p.name ? `¡Listo, ${p.name}! Tu plan está armado` : '¡Listo! Tu plan está armado');
  }
  function renderOnboarding() {
    const p = P(), list = obList();
    if (!list.includes(obCur)) obCur = list[0];
    const idx = list.indexOf(obCur), last = idx === list.length - 1;
    const bar = `<div class="ob-steps">${list.map((_, i) => `<i class="${i <= idx ? 'on' : ''}"></i>`).join('')}</div>`;
    const back = idx > 0 && obCur !== 'usuario' ? '<button class="btn" id="ob-back">Atrás</button>' : '';
    let body = '', next = last ? 'Empezar' : 'Continuar';
    if (obCur === 'cuenta') {
      body = `<div class="hero-texture ob-hero"><img class="ob-logo" src="icons/logo.svg" alt=""></div><h2>Bienvenido a Sigma Fit</h2>
        <p class="muted">Tus rutinas del gym, tus pesos y repeticiones, tu evolución y lo que comes. Con una cuenta respaldas todo cifrado y te unes a la comunidad: sigue a otras personas, copia sus rutinas y muestra tus logros.</p>
        <div class="opt-list" style="margin-top:20px"><button class="opt" id="ob-signup"><b>Crear cuenta</b><span>Con tu correo; es la misma de Phinance</span></button>
        <button class="opt" id="ob-login"><b>Ya tengo cuenta</b><span>Inicia sesión y recupera tus datos</span></button></div>
        <button class="link" id="ob-skip" style="margin-top:14px">Seguir sin cuenta por ahora</button>
        ${OLD_HOME ? '' : '<button class="link" id="ob-code" style="margin-top:8px">Tengo un código de traspaso</button>'}`;
      next = null;
    }
    if (obCur === 'usuario') {
      const [html] = profileForm({}, 'Continuar', () => {});
      body = `<h2>Elige tu @usuario</h2><p class="muted">Así te encuentran otras personas para seguirte en la comunidad.</p>${html}<button class="link" id="ob-skipu" style="margin-top:12px">Ahora no</button>`;
      next = null;
    }
    if (obCur === 'nombre') body = `${user ? '' : '<div class="hero-texture ob-hero"><img class="ob-logo" src="icons/logo.svg" alt=""></div>'}<h2>${user ? 'Armemos tu plan' : 'Bienvenido a Sigma Fit'}</h2>
      <p class="muted">Te haré unas preguntas para armar tus rutinas y tus metas.</p>
      <label class="field" style="margin-top:20px"><span>¿Cómo te llamas?</span><input id="ob-name" value="${esc(p.name)}" placeholder="Tu nombre" autocomplete="given-name"></label>`;
    if (obCur === 'sobre') body = `<h2>Sobre ti</h2><p class="muted">Sirve para estimar cuánta energía necesitas. Se guarda solo para ti.</p>
      <div class="seg" id="ob-sex" style="margin-top:16px"><button data-v="m" class="${p.sex === 'm' ? 'on' : ''}">Hombre</button><button data-v="f" class="${p.sex === 'f' ? 'on' : ''}">Mujer</button></div>
      <div class="three" style="margin-top:4px"><label class="field"><span>Edad</span><input id="ob-age" inputmode="numeric" value="${p.age}"></label><label class="field"><span>Estatura (cm)</span><input id="ob-h" inputmode="numeric" value="${p.height}"></label><label class="field"><span>Peso (kg)</span><input id="ob-w" inputmode="decimal" value="${fmt(p.weight, 1)}"></label></div>
      <p class="small muted" style="margin:6px 2px 8px">Tu actividad diaria</p><div class="opt-list" id="ob-act">${ACTIVITY.map(([v, n, d]) => `<button class="opt ${p.activity === v ? 'on' : ''}" data-v="${v}"><b>${n}</b><span>${d}</span></button>`).join('')}</div>`;
    if (obCur === 'objetivo') body = `<h2>¿Cuál es tu objetivo?</h2><p class="muted">Ajusta tus rutinas y tus sugerencias de comida. Puedes cambiarlo cuando quieras.</p>
      <div class="opt-list" id="ob-goal" style="margin-top:16px">${D.GOALS.map(([v, n, d]) => `<button class="opt ${p.goal === v ? 'on' : ''}" data-v="${v}"><b>${n}</b><span>${d}</span></button>`).join('')}</div>`;
    if (obCur === 'entreno') body = `<h2>Tu entrenamiento</h2>
      <p class="small muted" style="margin:16px 2px 8px">¿Cuántos días por semana puedes entrenar?</p><div class="seg" id="ob-days">${[2, 3, 4, 5, 6].map((v) => `<button data-v="${v}" class="${p.days === v ? 'on' : ''}">${v}</button>`).join('')}</div>
      <p class="small muted" style="margin:16px 2px 8px">¿Dónde entrenas?</p><div class="seg" id="ob-place"><button data-v="gym" class="${p.place === 'gym' ? 'on' : ''}">Gimnasio</button><button data-v="casa" class="${p.place === 'casa' ? 'on' : ''}">Casa</button></div>
      <p class="small muted" style="margin:16px 2px 8px">¿Tu experiencia?</p><div class="seg" id="ob-level">${[['nuevo', 'Empezando'], ['intermedio', 'Intermedio'], ['avanzado', 'Avanzado']].map(([v, n]) => `<button data-v="${v}" class="${p.level === v ? 'on' : ''}">${n}</button>`).join('')}</div>`;
    if (obCur === 'metas') {
      const sug = p.goal === 'grasa' ? Math.round(p.weight - 4) : p.goal === 'musculo' ? Math.round(p.weight + 3) : '';
      body = `<h2>Tus metas</h2><p class="muted">Te mostraré tu avance en la pantalla Hoy. Todo es opcional.</p>
        <label class="field" style="margin-top:16px"><span>Peso meta (kg) · hoy pesas ${kg(p.weight)}</span><input id="ob-gw" inputmode="decimal" value="${state.goals.weight ? fmt(state.goals.weight.target, 1) : ''}" placeholder="${sug ? `Ej: ${sug}` : 'Opcional'}"></label>
        <label class="field"><span>Para cuándo (opcional)</span><input id="ob-gd" type="date" min="${dayKey()}" value="${state.goals.weight && state.goals.weight.date ? state.goals.weight.date : ''}"></label>
        <p class="small muted" style="margin:16px 2px 8px">Constancia: entrenar ${p.days} días por semana durante…</p>
        <div class="seg" id="ob-wk">${[[0, 'Sin plazo'], [4, '4 sem'], [8, '8 sem'], [12, '12 sem']].map(([v, n]) => `<button data-v="${v}" class="${obWeeks === v ? 'on' : ''}">${n}</button>`).join('')}</div>
        <p class="note">Una meta de peso saludable suele ser de 0,25 a 1 kg por semana.</p>`;
    }
    if (obCur === 'comida') {
      const t = autoTargets(), tpl = D.TEMPLATES.find((x) => x.id === suggestTemplate());
      body = `<h2>Tu alimentación</h2><p class="muted">¿Cómo prefieres registrar lo que comes?</p>
      <div class="opt-list" id="ob-mode" style="margin-top:16px"><button class="opt ${p.foodMode === 'simple' ? 'on' : ''}" data-v="simple"><b>Porciones simples</b><span>Marcas proteínas, verduras, frutas… sin contar calorías</span></button><button class="opt ${p.foodMode === 'macros' ? 'on' : ''}" data-v="macros"><b>Macros y calorías</b><span>Más preciso: gramos, calorías, proteína, carbos y grasas</span></button></div>
      <div class="target-box"><b>Tu meta estimada: ${fmt(t.kcal)} kcal al día</b><div class="macro-line"><span>Proteína <b>${t.p} g</b></span><span>Carbos <b>${t.c} g</b></span><span>Grasas <b>${t.f} g</b></span></div><p class="note" style="margin-top:6px">Es una estimación; puedes ajustarla en tu Perfil.</p></div>
      ${state.routines.length ? '' : `<button class="opt ${obTpl ? 'on' : ''}" id="ob-tpl"><b>${obTpl ? '✓ ' : ''}Crear mi plan: ${esc(tpl.name)}</b><span>${tpl.routines.length} rutinas listas para usar, adaptadas a tu objetivo</span></button>`}`;
    }
    $('#ob-body').innerHTML = `${bar}${body}${next ? `<div class="row-btns" style="margin-top:22px">${back}<button class="btn primary" id="ob-next">${next}</button></div>` : back ? `<div class="row-btns" style="margin-top:22px">${back}</div>` : ''}`;
    const pick = (sel, key, cast = (v) => v) => { const el = $(sel); if (el) el.addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (!b) return; p[key] = cast(b.dataset.v); $$(`${sel} [data-v]`).forEach((x) => x.classList.toggle('on', x === b)); }); };
    pick('#ob-sex', 'sex'); pick('#ob-act', 'activity', Number); pick('#ob-goal', 'goal'); pick('#ob-days', 'days', Number); pick('#ob-place', 'place'); pick('#ob-level', 'level'); pick('#ob-mode', 'foodMode');
    const wk = $('#ob-wk'); if (wk) wk.addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (!b) return; obWeeks = +b.dataset.v; $$('#ob-wk button').forEach((x) => x.classList.toggle('on', x === b)); });
    const tb = $('#ob-tpl'); if (tb) tb.addEventListener('click', () => { obTpl = !obTpl; renderOnboarding(); });
    const bk = $('#ob-back'); if (bk) bk.addEventListener('click', () => obGo(-1));
    // cuenta
    const afterOb = () => { if (P().onboarded) { $('#onboard').classList.add('hidden'); document.body.classList.remove('locked'); go('home'); return; } renderOnboarding(); };
    const su = $('#ob-signup'); if (su) su.addEventListener('click', () => openAuth('signup', afterOb));
    const li = $('#ob-login'); if (li) li.addEventListener('click', () => openAuth('login', afterOb));
    const oc = $('#ob-code'); if (oc) oc.addEventListener('click', () => openReceiveTransfer());
    const sk = $('#ob-skip'); if (sk) sk.addEventListener('click', () => { obSkipAcc = true; obCur = 'nombre'; renderOnboarding(); });
    if (obCur === 'usuario') {
      const [, mount] = profileForm({}, 'Continuar', () => { toast(`¡Hola, @${profile.username}!`); obCur = 'nombre'; renderOnboarding(); });
      mount($('#ob-body'));
      $('#ob-skipu').addEventListener('click', () => { obSkipUser = true; obCur = 'nombre'; renderOnboarding(); });
    }
    const nx = $('#ob-next');
    if (nx) nx.addEventListener('click', () => {
      if (obCur === 'nombre') p.name = $('#ob-name').value.trim();
      if (obCur === 'sobre') {
        const age = parseInt($('#ob-age').value, 10), h = parseInt($('#ob-h').value, 10), w = num($('#ob-w').value);
        if (!(age >= 14 && age <= 100)) { toast('Revisa tu edad'); return; }
        if (!(h >= 120 && h <= 230)) { toast('Revisa tu estatura en centímetros'); return; }
        if (!(w >= 30 && w <= 300)) { toast('Revisa tu peso en kilos'); return; }
        p.age = age; p.height = h; p.weight = w;
        if (!state.body.length) state.body.push(touch({ id: uid(), date: dayKey(), weight: w }));
      }
      if (obCur === 'metas') saveGoals(num($('#ob-gw').value), $('#ob-gd').value, obWeeks);
      save();
      if (last) finishOnboarding(); else obGo(1);
    });
  }

  // ---------- Inicio ----------
  (async () => {
    api = makeApi();
    if (api) {
      try { user = await api.session(); } catch (e) { user = null; }
      if (user) { vault = await loadVault().catch(() => null); await loadProfile(); }
    }
    if (showMoved()) return;
    if (!P().onboarded) openOnboarding();
    const news = () => window.showNews && showNews({ isNew: !P().onboarded, actions: { community: () => go('community') } });
    if ($('.moved')) pendingNews = news; else news();
    checkAchievements(true);
    render(); renderMe();
    if (P().onboarded) maybeMonthReport();
    if (state.active) showSession();
    resumeTrackingIfAny();
    if (user) { syncNow(); enablePush(true); }
    const q = new URLSearchParams(location.search);
    if (q.has('perfil') || q.has('comunidad')) {
      history.replaceState(null, '', location.pathname);
      if (P().onboarded && user) { go('community'); if (q.get('perfil')) openProfile(q.get('perfil')); }
    }
  })();
  // al volver a la app en la dirección antigua, el aviso aparece de nuevo (cada 20 min como máximo)
  document.addEventListener('visibilitychange', () => { if (!document.hidden && OLD_HOME && !$('.moved') && Date.now() - movedShownAt > 20 * 60000) showMoved(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && $('#onboard').classList.contains('hidden') && !sheet.open) { if (user) syncNow(); render(); } });
  window.SIGMA = { get state() { return state; } }; // para pruebas
})();
