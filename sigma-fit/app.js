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

  // ---------- Estado ----------
  // Las actualizaciones solo agregan campos: lo que ya registraste nunca se borra.
  const DATA_VERSION = 1;
  const defaults = () => ({
    v: DATA_VERSION,
    profile: { name: '', sex: 'm', age: 30, height: 170, weight: 70, activity: 1.55, goal: 'musculo', days: 3, place: 'gym', level: 'nuevo', foodMode: 'simple', rest: 90, onboarded: false },
    custom: { kcal: 0, p: 0, c: 0, f: 0 },
    routines: [], plan: [], sessions: [], active: null,
    body: [], foodLog: [], water: {}, customFoods: [], customEx: [],
    deleted: {}, meta: { updatedAt: 0, lastSync: 0 },
  });
  function migrate(p) {
    const d = defaults();
    const out = { ...d, ...p, profile: { ...d.profile, ...(p.profile || {}) }, custom: { ...d.custom, ...(p.custom || {}) }, meta: { ...d.meta, ...(p.meta || {}) } };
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
  function save() {
    state.meta.updatedAt = Date.now();
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { toast('No se pudo guardar: el teléfono no tiene espacio'); }
  }
  const touch = (o) => { o.u = Date.now(); return o; };
  function remove(list, id) { const i = state[list].findIndex((x) => x.id === id); if (i > -1) state[list].splice(i, 1); state.deleted[id] = Date.now(); }

  // ---------- Utilidades de interfaz ----------
  let toastT = null;
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2400); }
  const sheet = $('#sheet');
  let sheetClose = null;
  function openSheet(html, mount) {
    $('#sheet-body').innerHTML = `<div class="grab"></div>${html}`;
    if (!sheet.open) sheet.showModal();
    $('#sheet-body').scrollTop = 0;
    if (mount) mount($('#sheet-body'));
  }
  function closeSheet() { if (sheet.open) sheet.close(); }
  sheet.addEventListener('click', (e) => { if (e.target === sheet) closeSheet(); });
  sheet.addEventListener('close', () => { const f = sheetClose; sheetClose = null; if (f) f(); });
  const ICON = {
    check: '<svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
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
  function addFoodEntry(e) { state.foodLog.push(touch({ id: uid(), ...e })); save(); }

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
  const doneSets = (it) => (it.sets || []).filter((s) => s.done);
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
  const TITLES = { home: 'Hoy', train: 'Entreno', food: 'Comida', progress: 'Progreso', settings: 'Ajustes' };
  let tab = 'home';
  function go(t) {
    tab = t;
    $$('.tab').forEach((s) => s.classList.toggle('active', s.id === `tab-${t}`));
    $$('#tabbar button').forEach((b) => b.classList.toggle('on', b.dataset.tab === t));
    $('#title').textContent = TITLES[t];
    render();
    window.scrollTo(0, 0);
  }
  $('#tabbar').addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b) go(b.dataset.tab); });
  $('#btn-settings').addEventListener('click', () => go(tab === 'settings' ? 'home' : 'settings'));
  function render() {
    ({ home: renderHome, train: renderTrain, food: renderFood, progress: renderProgress, settings: renderSettings })[tab]();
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
    const trained = new Set(finished().map((s) => s.date));
    return `<div class="week">${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d, i) => { const k = dayKey(addDays(mon, i)); return `<div><i class="${trained.has(k) ? 'done' : ''} ${k === today ? 'today' : ''}">${trained.has(k) ? ICON.check : ''}</i>${d}</div>`; }).join('')}</div>`;
  }
  function renderHome() {
    const k = dayKey(), p = P(), nr = nextRoutine();
    const mon = dayKey(mondayOf(new Date()));
    const weekCount = finished().filter((s) => s.date >= mon).length;
    const trainedToday = finished().some((s) => s.date === k);
    const sg = suggestions(k);
    const hour = new Date().getHours();
    const hello = hour < 12 ? 'Buenos días' : hour < 20 ? 'Buenas tardes' : 'Buenas noches';
    $('#tab-home').innerHTML = `
      <p class="hello">${hello}${p.name ? `, ${esc(p.name)}` : ''} · ${fmtDay(k)}</p>
      ${state.active ? `<button class="active-banner" id="h-resume"><span class="pulse"></span><span><b>${esc(state.active.name)} en curso</b>Toca para volver a tu sesión</span></button>` : ''}
      <div class="card next">
        ${trainedToday ? `<span class="lbl">Hoy ya entrenaste</span><span class="big">¡Bien hecho!</span><p class="ex-preview">Mañana toca ${nr ? esc(nr.name) : 'descanso'}.</p>`
          : nr ? `<span class="lbl">Hoy toca</span><span class="big">${esc(nr.name)}</span><p class="ex-preview">${nr.items.slice(0, 4).map((it) => esc(exById(it.ex).name)).join(' · ')}${nr.items.length > 4 ? ` y ${nr.items.length - 4} más` : ''}</p>
            <button class="btn primary block" id="h-start">${state.active ? 'Volver a la sesión' : 'Empezar entrenamiento'}</button>`
          : `<span class="lbl">Aún no tienes rutinas</span><span class="big">Arma tu plan</span><p class="ex-preview">Elige una plantilla o deja que Sigma te sugiera una según tu objetivo.</p><button class="btn primary block" id="h-plan">Crear mi rutina</button>`}
        <div style="margin-top:14px"><div class="small muted" style="margin-bottom:6px">Esta semana: ${weekCount} de ${p.days} entrenamientos</div>${weekDots()}</div>
      </div>
      <div class="sec"><h3>Comida de hoy</h3><button class="link" data-goto="food">Registrar</button></div>
      <div class="card" id="h-food">${foodSummary(k, true)}<div style="margin-top:14px">${waterRow(k)}</div></div>
      <div class="sec"><h3>${sg.done ? 'Cubriste tu meta de hoy' : `Idea para ${mealName(mealNow()).toLowerCase()}`}</h3><button class="link" id="h-recipes">Recetas</button></div>
      ${sg.done ? '<p class="empty">Ya llegaste a tu meta. Si tienes hambre, elige algo liviano con verduras o proteína.</p>' : sugCard(sg.list[0])}`;
    const st = $('#h-start'); if (st) st.addEventListener('click', () => (state.active ? showSession() : startSession(nr)));
    const rs = $('#h-resume'); if (rs) rs.addEventListener('click', showSession);
    const pl = $('#h-plan'); if (pl) pl.addEventListener('click', () => openPlanPicker());
    $$('[data-goto]').forEach((b) => b.addEventListener('click', () => go(b.dataset.goto)));
    $('#h-recipes').addEventListener('click', () => openRecipes());
    bindWater($('#tab-home'), k, renderHome);
    $$('[data-recipe]', $('#tab-home')).forEach((b) => b.addEventListener('click', () => openRecipe(b.dataset.recipe)));
  }

  // =====================================================================
  // ---------- Entreno ----------
  // =====================================================================
  function renderTrain() {
    const ss = finished().slice().reverse();
    const nr = nextRoutine();
    $('#tab-train').innerHTML = `
      ${state.active ? `<button class="active-banner" id="t-resume"><span class="pulse"></span><span><b>${esc(state.active.name)} en curso</b>Toca para volver a tu sesión</span></button>` : ''}
      <div class="sec"><h3>Mis rutinas</h3><button class="link" id="t-new">Nueva</button></div>
      ${state.routines.length ? state.routines.map((r) => `<div class="card routine"><div class="r-head"><h3>${esc(r.name)}</h3>${nr && nr.id === r.id ? '<span class="pr-badge">Siguiente</span>' : ''}<button class="ic-btn" data-rmenu="${r.id}" aria-label="Opciones de ${esc(r.name)}">${ICON.dots}</button></div>
        <p class="r-ex">${r.items.length} ejercicios · ${r.items.map((it) => esc(exById(it.ex).name)).join(', ')}</p>
        <button class="btn ${nr && nr.id === r.id ? 'primary' : ''} block" data-rstart="${r.id}">Empezar</button></div>`).join('') : '<p class="empty">Todavía no tienes rutinas. Usa una plantilla, pide una sugerencia o crea la tuya.</p>'}
      <div class="row-btns"><button class="btn" id="t-suggest">Sugerir por objetivo</button><button class="btn" id="t-tpl">Plantillas</button></div>
      <button class="btn block" id="t-free" style="margin-top:8px">Entreno libre</button>
      <div class="sec"><h3>Historial</h3><span class="small muted">${ss.length} sesiones</span></div>
      <div class="card list">${ss.length ? ss.slice(0, 25).map((s) => `<div class="list-row tap" data-sess="${s.id}"><div class="grow"><b>${esc(s.name)}${(s.prs || []).length ? `<span class="pr-badge">${s.prs.length} récord${s.prs.length > 1 ? 's' : ''}</span>` : ''}</b><span>${fmtDay(s.date, { weekday: 'short', day: 'numeric', month: 'short' })} · ${mins(s.end - s.start)} · ${sessionSets(s)} series</span></div><div class="end num">${fmt(sessionVolume(s))} kg</div></div>`).join('') : '<p class="empty">Tus sesiones terminadas aparecerán aquí.</p>'}</div>`;
    const rs = $('#t-resume'); if (rs) rs.addEventListener('click', showSession);
    $('#t-new').addEventListener('click', () => editRoutine(null));
    $('#t-suggest').addEventListener('click', () => suggestPlan());
    $('#t-tpl').addEventListener('click', () => openPlanPicker());
    $('#t-free').addEventListener('click', () => startSession(null));
    $$('[data-rstart]').forEach((b) => b.addEventListener('click', () => startSession(state.routines.find((r) => r.id === b.dataset.rstart))));
    $$('[data-rmenu]').forEach((b) => b.addEventListener('click', () => routineMenu(b.dataset.rmenu)));
    $$('[data-sess]').forEach((b) => b.addEventListener('click', () => openSessionDetail(b.dataset.sess)));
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
      <div id="re-items">${draft.items.map((it, i) => { const ex = exById(it.ex); return `<div class="card flat" style="padding:12px;margin:8px 0"><div class="r-head" style="display:flex;align-items:center;gap:4px"><b style="flex:1;font-size:15px">${esc(ex.name)}</b>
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
        $('#px-list', b).innerHTML = items.map((e) => `<div class="list-row tap" data-ex="${e.id}"><div class="grow"><b>${esc(e.name)}</b><span>${muscleName(e.muscle)} · ${esc(e.equip || 'propio')}</span></div><span class="end">${ICON.plus}</span></div>`).join('')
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
    clockT = setInterval(() => { if (state.active) $('#ses-clock').textContent = clock((Date.now() - state.active.start) / 1000); }, 1000);
  }
  function hideSession() { $('#session').classList.add('hidden'); document.body.classList.remove('locked'); clearInterval(clockT); render(); }
  $('#ses-min').addEventListener('click', hideSession);
  function prevText(item) {
    const ex = exById(item.ex), last = lastFor(item.ex);
    return last ? `Última vez (${shortDay(last.session.date)}): ${last.sets.map((s) => setLabel(ex, s)).join(', ')}` : 'Primera vez con este ejercicio';
  }
  function renderSession() {
    const a = state.active; if (!a) return;
    $('#ses-name').textContent = a.name;
    $('#ses-clock').textContent = clock((Date.now() - a.start) / 1000);
    $('#ses-body').innerHTML = a.items.map((it, i) => {
      const ex = exById(it.ex), last = lastFor(it.ex), hint = overloadHint(it);
      const cols = ex.type === 'tiempo' ? ['', 'Min'] : ex.type === 'corporal' ? ['+kg', 'Reps'] : ['kg', 'Reps'];
      return `<div class="ex-card" data-item="${i}"><div class="ex-head"><div class="grow"><b>${esc(ex.name)}</b><span>${muscleName(ex.muscle)}${it.reps ? ` · objetivo ${esc(it.reps)}${ex.type === 'tiempo' ? ' min' : ' reps'}` : ''}${it.rest ? ` · descanso ${it.rest} s` : ''}</span>
        <span>${esc(prevText(it))}</span>${hint ? `<span class="hint">${esc(hint)}</span>` : ''}</div><button class="ic-btn" data-exmenu="${i}" aria-label="Opciones">${ICON.dots}</button></div>
        <table class="sets"><thead><tr><th>Serie</th><th>Anterior</th>${cols[0] ? `<th>${cols[0]}</th>` : ''}<th>${cols[1]}</th><th></th></tr></thead><tbody>
        ${it.sets.map((s, j) => { const pv = last && last.sets[j]; return `<tr class="${s.done ? 'done' : ''}"><td class="n">${j + 1}</td><td class="prev">${pv ? esc(setLabel(ex, pv)) : '—'}</td>
          ${cols[0] ? `<td><input inputmode="decimal" data-w="${i}:${j}" value="${s.w === '' ? '' : s.w}" placeholder="${pv && pv.w ? fmt(pv.w, 1) : ex.type === 'corporal' ? '0' : ''}" aria-label="Peso serie ${j + 1}"></td>` : ''}
          <td><input inputmode="numeric" data-r="${i}:${j}" value="${s.r === '' ? '' : s.r}" placeholder="${pv ? fmt(pv.r) : lowReps(it.reps)}" aria-label="Repeticiones serie ${j + 1}"></td>
          <td><button class="chk" data-done="${i}:${j}" aria-label="Serie ${j + 1} lista">${ICON.check}</button></td></tr>`; }).join('')}
        </tbody></table>
        <div class="ex-actions"><button class="chip" data-addset="${i}">+ Serie</button>${it.sets.length > 1 ? `<button class="chip" data-delset="${i}">− Serie</button>` : ''}</div></div>`;
    }).join('') + `<button class="btn block" id="ses-addex" style="margin-top:6px">+ Agregar ejercicio</button>
      <button class="btn block danger" id="ses-cancel" style="margin-top:8px">Descartar entrenamiento</button>`;
    const body = $('#ses-body');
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
      save();
    }));
    $$('[data-addset]', body).forEach((b) => b.addEventListener('click', () => { const it = a.items[+b.dataset.addset]; const l = it.sets[it.sets.length - 1] || {}; it.sets.push({ w: l.w ?? '', r: '', done: false }); save(); renderSession(); }));
    $$('[data-delset]', body).forEach((b) => b.addEventListener('click', () => { a.items[+b.dataset.delset].sets.pop(); save(); renderSession(); }));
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
  function startRest(sec) {
    restTotal = sec; restEnd = Date.now() + sec * 1000;
    $('#rest').classList.remove('hidden');
    clearInterval(restT); tickRest(); restT = setInterval(tickRest, 250);
  }
  function tickRest() {
    const left = Math.max(0, (restEnd - Date.now()) / 1000);
    $('#rest-left').textContent = clock(Math.ceil(left));
    $('#rest-fill').style.width = `${restTotal ? (left / restTotal) * 100 : 0}%`;
    if (left <= 0) { stopRest(); toast('¡Descanso listo! A la siguiente serie'); if (navigator.vibrate) navigator.vibrate([180, 80, 180]); }
  }
  function stopRest() { clearInterval(restT); $('#rest').classList.add('hidden'); }
  $('#rest').addEventListener('click', (e) => {
    const b = e.target.closest('[data-rest]'); if (!b) return;
    const d = Number(b.dataset.rest);
    if (!d) { stopRest(); return; }
    restEnd += d * 1000; restTotal = Math.max(restTotal + d, 1); tickRest();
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
    $('#session').classList.add('hidden'); document.body.classList.remove('locked'); clearInterval(clockT);
    go('train');
    const vol = sessionVolume(a);
    const prev = finished().filter((s) => s.routine && s.routine === a.routine && s.id !== a.id).pop();
    const dv = prev && sessionVolume(prev) ? ((vol - sessionVolume(prev)) / sessionVolume(prev)) * 100 : null;
    openSheet(`<div class="party"><div class="big">¡Sesión lista!</div><p class="muted">${esc(a.name)} · ${fmtDay(a.date)}</p></div>
      <div class="stat-grid"><div class="stat"><b class="num">${mins(a.end - a.start)}</b><span>duración</span></div><div class="stat"><b class="num">${sessionSets(a)}</b><span>series</span></div><div class="stat"><b class="num">${fmt(vol)}</b><span>kg de volumen</span>${dv !== null ? `<div class="delta ${dv >= 0 ? 'up' : 'down'}">${dv >= 0 ? '+' : ''}${fmt(dv)}% vs la anterior</div>` : ''}</div></div>
      ${a.prs.length ? `<div class="card flat"><h3>Récords nuevos</h3>${a.prs.map((p) => { const ex = exById(p.ex); return `<div class="list-row"><div class="grow"><b>${esc(ex.name)}</b><span>${ex.type === 'peso' ? `1RM estimado ${kg(p.before)} → ${kg(p.now)}` : `${fmt(p.before)} → ${fmt(p.now)} reps`}</span></div><span class="pr-badge">Récord</span></div>`; }).join('')}</div>` : '<p class="note" style="text-align:center">Cada sesión registrada hace más precisa tu evolución.</p>'}
      <button class="btn primary block" id="fs-ok" style="margin-top:12px">Listo</button>`, (b) => $('#fs-ok', b).addEventListener('click', closeSheet));
  }
  function openSessionDetail(id) {
    const s = state.sessions.find((x) => x.id === id);
    openSheet(`<div class="sheet-head"><h2>${esc(s.name)}</h2></div><p class="muted small">${fmtDay(s.date)} · ${mins(s.end - s.start)} · ${fmt(sessionVolume(s))} kg de volumen</p>
      ${s.items.map((it) => { const ex = exById(it.ex), pr = (s.prs || []).some((p) => p.ex === it.ex); return `<div class="card flat" style="padding:12px"><b>${esc(ex.name)}</b>${pr ? '<span class="pr-badge">Récord</span>' : ''}<p class="small muted" style="margin-top:4px">${it.sets.map((x) => esc(setLabel(ex, x))).join(' · ')}</p></div>`; }).join('')}
      <button class="btn block danger" id="sd-del" style="margin-top:10px">Eliminar sesión</button>`, (b) => {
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
      ${sg ? `<div class="sec"><h3>${sg.done ? 'Meta de hoy cubierta' : `Sugerencias para ${mealName(mealNow()).toLowerCase()}`}</h3><button class="link" id="fd-recipes">Todas las recetas</button></div>${sg.done ? '<p class="empty">Ya cubriste lo que necesitabas hoy. ¡Bien!</p>' : sg.list.map(sugCard).join('')}` : ''}
      ${D.MEALS.map(([m, name]) => { const es = entries.filter((e) => e.meal === m); const kc = es.reduce((a, e) => a + (e.kcal || 0), 0); return `<div class="card meal"><h3>${name}<span>${es.length ? (simple ? `${es.length} registro${es.length > 1 ? 's' : ''}` : `${fmt(kc)} kcal`) : ''}</span></h3>
        ${es.map((e) => `<div class="list-row"><div class="grow"><b>${esc(e.name)}</b><span>${e.quick ? '1 porción' : simple ? Object.entries(e.por || {}).map(([g, v]) => `${fmt(v, 1)} ${groupName(g).toLowerCase()}`).join(' · ') : `${fmt(e.p)} P · ${fmt(e.c)} C · ${fmt(e.f)} G`}</span></div><div class="end num">${e.quick ? '' : `${fmt(e.kcal)} kcal`}</div><button class="ic-btn" data-fdel="${e.id}" aria-label="Quitar ${esc(e.name)}">${ICON.x}</button></div>`).join('')}
        <button class="link add" data-addmeal="${m}">+ Agregar a ${name.toLowerCase()}</button></div>`; }).join('')}`;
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
      <div class="chips" id="rc-f"><button class="chip ${!filter ? 'on' : ''}" data-f="">Todas</button>${D.MEALS.map(([m, n]) => `<button class="chip ${filter === m ? 'on' : ''}" data-f="${m}">${n}</button>`).join('')}</div>
      <div id="rc-list"></div>`, (b) => {
      const list = () => {
        const items = D.RECIPES.filter((r) => !filter || r.meals.includes(filter)).map((r) => ({ r, m: recipeMacros(r) }))
          .sort((a, c) => (c.r.tags.includes(P().goal) ? 1 : 0) - (a.r.tags.includes(P().goal) ? 1 : 0));
        $('#rc-list', b).innerHTML = items.map(({ r, m }) => `<button class="sug" data-recipe="${r.id}"><span class="glyph">${ICON.bowl}</span><span class="grow"><b>${esc(r.name)}</b><span>${fmt(m.kcal)} kcal · ${fmt(m.p)} g proteína · ${r.min} min</span>${r.tags.includes(P().goal) ? '<span class="why">Buena para tu objetivo</span>' : ''}</span></button>`).join('');
        $$('[data-recipe]', b).forEach((x) => x.addEventListener('click', () => openRecipe(x.dataset.recipe, meal)));
      };
      $('#rc-f', b).addEventListener('click', (e) => { const c = e.target.closest('[data-f]'); if (!c) return; filter = c.dataset.f; $$('#rc-f .chip', b).forEach((x) => x.classList.toggle('on', x === c)); list(); });
      list();
    });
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
  function heatmap(weeks = 18) {
    const trained = new Set(finished().map((s) => s.date)), today = dayKey();
    const start = addDays(mondayOf(new Date()), -7 * (weeks - 1));
    let cells = '';
    for (let i = 0; i < weeks * 7; i++) { const k = dayKey(addDays(start, i)); cells += `<i class="${trained.has(k) ? 'on' : ''} ${k === today ? 'today' : ''} ${k > today ? 'fut' : ''}" title="${k}"></i>`; }
    const n = finished().filter((s) => s.date >= dayKey(start)).length;
    return `<div class="heat"><div class="lbls"><span>L</span><span></span><span>M</span><span></span><span>V</span><span></span><span></span></div><div class="grid">${cells}</div></div><p class="note">${n} entrenamientos en las últimas ${weeks} semanas</p>`;
  }
  let progEx = '';
  function renderProgress() {
    const ev = evolutionText();
    const dpct = (a, b) => (b > 0 ? ((a - b) / b) * 100 : null);
    const statD = (a, b) => { const d = dpct(a, b); return d === null ? '' : `<div class="delta ${d >= 0 ? 'up' : 'down'}">${d >= 0 ? '+' : ''}${fmt(d)}%</div>`; };
    // volumen semanal
    const mon = mondayOf(new Date());
    const weeks = Array.from({ length: 8 }, (_, i) => { const s = addDays(mon, -7 * (7 - i)), e = addDays(s, 6); return { x: shortDay(dayKey(s)).replace('.', ''), y: Math.round(rangeStats(dayKey(s), dayKey(e)).vol) }; });
    // peso corporal
    const bw = state.body.slice().sort((a, b) => a.date.localeCompare(b.date));
    const lastW = bw.length ? bw[bw.length - 1].weight : P().weight;
    // ejercicios con historia
    const exIds = []; finished().forEach((s) => s.items.forEach((it) => { if (!exIds.includes(it.ex)) exIds.push(it.ex); }));
    if (!exIds.includes(progEx)) progEx = exIds[0] || '';
    const ex = progEx && exById(progEx);
    const series = progEx ? finished().filter((s) => s.items.some((it) => it.ex === progEx && doneSets(it).length)).map((s) => ({ x: shortDay(s.date), y: Math.round(itemBest(s.items.find((it) => it.ex === progEx)) * 10) / 10, s })) : [];
    const ms = muscleSetsWeek(), rec = { musculo: [10, 20], grasa: [8, 16], mantener: [6, 12], rendimiento: [8, 16] }[P().goal];
    const records = exIds.map((id) => ({ id, best: Math.max(...finished().flatMap((s) => s.items.filter((it) => it.ex === id).map(itemBest))) })).filter((r) => r.best > 0 && exById(r.id).type === 'peso').sort((a, b) => b.best - a.best).slice(0, 8);
    $('#tab-progress').innerHTML = `
      <div class="card summary"><h2>Tu evolución</h2>${ev.lines.map((l) => `<p>${l}</p>`).join('')}
        <div class="stat-grid"><div class="stat"><b class="num">${ev.cur.n}</b><span>sesiones</span>${statD(ev.cur.n, ev.prev.n)}</div><div class="stat"><b class="num">${ev.cur.vol >= 1000 ? fmt(ev.cur.vol / 1000, 1) + 'k' : fmt(ev.cur.vol)}</b><span>kg de volumen</span>${statD(ev.cur.vol, ev.prev.vol)}</div><div class="stat"><b class="num">${ev.cur.prs}</b><span>récords</span></div></div>
        <p class="note">Últimas 4 semanas comparadas con las 4 anteriores.</p></div>
      <div class="sec"><h3>Constancia</h3></div>
      <div class="card">${heatmap()}</div>
      <div class="sec"><h3>Peso corporal</h3><button class="link" id="pg-weigh">Registrar</button></div>
      <div class="card"><b class="num" style="font-size:24px">${kg(lastW)}</b>${bw.length >= 2 ? ` <span class="small ${bw[bw.length - 1].weight - bw[0].weight > 0 ? 'up' : 'down'}">${bw[bw.length - 1].weight - bw[0].weight > 0 ? '+' : '−'}${kg(Math.abs(bw[bw.length - 1].weight - bw[0].weight))} desde ${shortDay(bw[0].date)}</span>` : ''}
        ${lineChart(bw.slice(-30).map((x) => ({ x: shortDay(x.date), y: x.weight })), 'peso corporal')}</div>
      <div class="sec"><h3>Por ejercicio</h3></div>
      <div class="card">${exIds.length ? `<select class="select" id="pg-ex">${exIds.map((id) => `<option value="${id}" ${id === progEx ? 'selected' : ''}>${esc(exById(id).name)}</option>`).join('')}</select>
        <p class="small muted" style="margin-top:10px">${ex.type === 'peso' ? '1RM estimado por sesión (kg), calculado con tu mejor serie' : ex.type === 'tiempo' ? 'Minutos por sesión' : 'Máximo de repeticiones por sesión'}</p>
        ${lineChart(series.slice(-20), ex.name)}
        ${series.slice(-4).reverse().map((p) => { const it = p.s.items.find((x) => x.ex === progEx); return `<div class="list-row"><div class="grow"><b>${fmtDay(p.s.date, { weekday: 'short', day: 'numeric', month: 'short' })}</b><span>${doneSets(it).map((x) => esc(setLabel(ex, x))).join(' · ')}</span></div></div>`; }).join('')}` : '<p class="empty">Termina tu primera sesión para ver la evolución de cada ejercicio.</p>'}</div>
      <div class="sec"><h3>Volumen por semana</h3><span class="small muted">kg × reps</span></div>
      <div class="card">${barChart(weeks)}</div>
      <div class="sec"><h3>Series por músculo</h3><span class="small muted">esta semana</span></div>
      <div class="card">${D.MUSCLES.filter(([m]) => m !== 'cardio').map(([m, n]) => { const v = ms[m] || 0; return `<div class="muscle-row"><span>${n}</span><div class="bar"><i class="${v < rec[0] ? 'low' : ''}" style="width:${Math.min(100, (v / rec[1]) * 100)}%"></i></div><span class="num">${v}</span></div>`; }).join('')}
        <p class="note">Para tu objetivo se recomiendan entre ${rec[0]} y ${rec[1]} series por músculo a la semana.</p></div>
      ${records.length ? `<div class="sec"><h3>Récords</h3><span class="small muted">1RM estimado</span></div><div class="card list">${records.map((r) => `<div class="list-row"><div class="grow"><b>${esc(exById(r.id).name)}</b></div><div class="end num">${kg(r.best)}</div></div>`).join('')}</div>` : ''}`;
    $('#pg-weigh').addEventListener('click', openWeigh);
    const sel = $('#pg-ex'); if (sel) sel.addEventListener('change', () => { progEx = sel.value; renderProgress(); });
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
        save(); closeSheet(); toast('Peso registrado'); render();
      });
      $$('[data-wdel]', b).forEach((x) => x.addEventListener('click', () => { remove('body', x.dataset.wdel); save(); openWeigh(); render(); }));
    });
  }

  // =====================================================================
  // ---------- Ajustes ----------
  // =====================================================================
  function renderSettings() {
    const p = P(), t = targets(), a = t.auto;
    $('#tab-settings').innerHTML = `
      <div class="sec"><h3>Perfil</h3></div>
      <div class="card">
        <div class="set-row"><label for="s-name">Nombre</label><input id="s-name" value="${esc(p.name)}"></div>
        <div class="set-row"><label>Sexo</label><select data-p="sex"><option value="m" ${p.sex === 'm' ? 'selected' : ''}>Hombre</option><option value="f" ${p.sex === 'f' ? 'selected' : ''}>Mujer</option></select></div>
        <div class="set-row"><label>Edad</label><input data-p="age" inputmode="numeric" value="${p.age}"></div>
        <div class="set-row"><label>Estatura (cm)</label><input data-p="height" inputmode="numeric" value="${p.height}"></div>
        <div class="set-row"><label>Peso (kg)</label><input data-p="weight" inputmode="decimal" value="${fmt(p.weight, 1)}"></div>
        <div class="set-row"><label>Actividad</label><select data-p="activity">${ACTIVITY.map(([v, n]) => `<option value="${v}" ${p.activity === v ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
      </div>
      <div class="sec"><h3>Objetivo y entreno</h3></div>
      <div class="card">
        <div class="set-row"><label>Objetivo</label><select data-p="goal">${D.GOALS.map(([v, n]) => `<option value="${v}" ${p.goal === v ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
        <div class="set-row"><label>Días por semana</label><select data-p="days">${[2, 3, 4, 5, 6].map((v) => `<option value="${v}" ${p.days === v ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
        <div class="set-row"><label>Dónde entrenas</label><select data-p="place"><option value="gym" ${p.place === 'gym' ? 'selected' : ''}>Gimnasio</option><option value="casa" ${p.place === 'casa' ? 'selected' : ''}>Casa</option></select></div>
        <div class="set-row"><label>Nivel</label><select data-p="level">${[['nuevo', 'Empezando'], ['intermedio', 'Intermedio'], ['avanzado', 'Avanzado']].map(([v, n]) => `<option value="${v}" ${p.level === v ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
        <div class="set-row"><label>Descanso por defecto (s)</label><input data-p="rest" inputmode="numeric" value="${p.rest}"></div>
      </div>
      <div class="sec"><h3>Alimentación</h3></div>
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
      <div class="sec"><h3>Apariencia</h3></div>
      <div class="card"><div class="seg" id="s-theme">${[['dark', 'Oscuro'], ['light', 'Claro']].map(([v, n]) => `<button data-t="${v}" class="${(localStorage.getItem('sigma-fit-theme') === 'light' ? 'light' : 'dark') === v ? 'on' : ''}">${n}</button>`).join('')}</div></div>
      <div class="sec"><h3>Tus datos</h3></div>
      <div class="card">
        <p class="small muted">Por ahora todo se guarda solo en este teléfono. Pronto podrás respaldarlo con tu cuenta de Delta Finance, cifrado.</p>
        <div class="row-btns"><button class="btn" id="s-export">Exportar respaldo</button><button class="btn" id="s-import">Importar</button></div>
        <input type="file" id="s-file" accept="application/json,.json" class="hidden">
        <button class="btn block danger" id="s-wipe" style="margin-top:8px">Borrar todo de este teléfono</button>
      </div>
      <p class="note" style="text-align:center;margin:18px 0">Sigma Fit · parte de <a href="https://matinavea-lab.github.io/" style="color:var(--accent)">matinavea-lab</a></p>`;
    $('#s-name').addEventListener('change', (e) => { p.name = e.target.value.trim(); save(); });
    $$('[data-p]').forEach((x) => x.addEventListener('change', () => {
      const k = x.dataset.p, v = x.value;
      p[k] = ['age', 'height', 'days', 'rest'].includes(k) ? parseInt(v, 10) || p[k] : ['weight', 'activity'].includes(k) ? num(v) || p[k] : v;
      save(); renderSettings(); toast('Guardado');
    }));
    $$('[data-c]').forEach((x) => x.addEventListener('change', () => { state.custom[x.dataset.c] = Math.max(0, parseInt(x.value, 10) || 0); save(); renderSettings(); }));
    $('#s-mode').addEventListener('click', (e) => { const b = e.target.closest('[data-m]'); if (!b) return; p.foodMode = b.dataset.m; save(); renderSettings(); });
    $('#s-theme').addEventListener('click', (e) => { const b = e.target.closest('[data-t]'); if (!b) return; setTheme(b.dataset.t); renderSettings(); });
    $('#s-export').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(state, null, 1)], { type: 'application/json' });
      const a2 = document.createElement('a'); a2.href = URL.createObjectURL(blob); a2.download = `sigma-fit-respaldo-${dayKey()}.json`; a2.click(); setTimeout(() => URL.revokeObjectURL(a2.href), 2000);
    });
    $('#s-import').addEventListener('click', () => $('#s-file').click());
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
  // ---------- Bienvenida ----------
  // =====================================================================
  let obStep = 0, obTpl = true;
  function openOnboarding() { obStep = 0; $('#onboard').classList.remove('hidden'); document.body.classList.add('locked'); renderOnboarding(); }
  function renderOnboarding() {
    const p = P(), steps = 5;
    const bar = `<div class="ob-steps">${Array.from({ length: steps }, (_, i) => `<i class="${i <= obStep ? 'on' : ''}"></i>`).join('')}</div>`;
    const back = obStep ? '<button class="btn" id="ob-back">Atrás</button>' : '';
    let body = '';
    if (obStep === 0) body = `<img class="ob-logo" src="icons/logo.svg" alt=""><h2>Bienvenido a Sigma Fit</h2>
      <p class="muted">Tus rutinas del gym, tus pesos y repeticiones, y lo que comes, en un solo lugar. Te haré unas preguntas para armar tu plan.</p>
      <label class="field" style="margin-top:20px"><span>¿Cómo te llamas?</span><input id="ob-name" value="${esc(p.name)}" placeholder="Tu nombre" autocomplete="given-name"></label>`;
    if (obStep === 1) body = `<h2>Sobre ti</h2><p class="muted">Sirve para estimar cuánta energía necesitas.</p>
      <div class="seg" id="ob-sex" style="margin-top:16px"><button data-v="m" class="${p.sex === 'm' ? 'on' : ''}">Hombre</button><button data-v="f" class="${p.sex === 'f' ? 'on' : ''}">Mujer</button></div>
      <div class="three" style="margin-top:4px"><label class="field"><span>Edad</span><input id="ob-age" inputmode="numeric" value="${p.age}"></label><label class="field"><span>Estatura (cm)</span><input id="ob-h" inputmode="numeric" value="${p.height}"></label><label class="field"><span>Peso (kg)</span><input id="ob-w" inputmode="decimal" value="${fmt(p.weight, 1)}"></label></div>
      <p class="small muted" style="margin:6px 2px 8px">Tu actividad diaria</p><div class="opt-list" id="ob-act">${ACTIVITY.map(([v, n, d]) => `<button class="opt ${p.activity === v ? 'on' : ''}" data-v="${v}"><b>${n}</b><span>${d}</span></button>`).join('')}</div>`;
    if (obStep === 2) body = `<h2>¿Cuál es tu objetivo?</h2><p class="muted">Ajusta tus rutinas y tus sugerencias de comida. Puedes cambiarlo cuando quieras.</p>
      <div class="opt-list" id="ob-goal" style="margin-top:16px">${D.GOALS.map(([v, n, d]) => `<button class="opt ${p.goal === v ? 'on' : ''}" data-v="${v}"><b>${n}</b><span>${d}</span></button>`).join('')}</div>`;
    if (obStep === 3) body = `<h2>Tu entrenamiento</h2>
      <p class="small muted" style="margin:16px 2px 8px">¿Cuántos días por semana puedes entrenar?</p><div class="seg" id="ob-days">${[2, 3, 4, 5, 6].map((v) => `<button data-v="${v}" class="${p.days === v ? 'on' : ''}">${v}</button>`).join('')}</div>
      <p class="small muted" style="margin:16px 2px 8px">¿Dónde entrenas?</p><div class="seg" id="ob-place"><button data-v="gym" class="${p.place === 'gym' ? 'on' : ''}">Gimnasio</button><button data-v="casa" class="${p.place === 'casa' ? 'on' : ''}">Casa</button></div>
      <p class="small muted" style="margin:16px 2px 8px">¿Tu experiencia?</p><div class="seg" id="ob-level">${[['nuevo', 'Empezando'], ['intermedio', 'Intermedio'], ['avanzado', 'Avanzado']].map(([v, n]) => `<button data-v="${v}" class="${p.level === v ? 'on' : ''}">${n}</button>`).join('')}</div>`;
    if (obStep === 4) {
      const t = autoTargets(), tpl = D.TEMPLATES.find((x) => x.id === suggestTemplate());
      body = `<h2>Tu alimentación</h2><p class="muted">¿Cómo prefieres registrar lo que comes?</p>
      <div class="opt-list" id="ob-mode" style="margin-top:16px"><button class="opt ${p.foodMode === 'simple' ? 'on' : ''}" data-v="simple"><b>Porciones simples</b><span>Marcas proteínas, verduras, frutas… sin contar calorías</span></button><button class="opt ${p.foodMode === 'macros' ? 'on' : ''}" data-v="macros"><b>Macros y calorías</b><span>Más preciso: gramos, calorías, proteína, carbos y grasas</span></button></div>
      <div class="target-box"><b>Tu meta estimada: ${fmt(t.kcal)} kcal al día</b><div class="macro-line"><span>Proteína <b>${t.p} g</b></span><span>Carbos <b>${t.c} g</b></span><span>Grasas <b>${t.f} g</b></span></div><p class="note" style="margin-top:6px">Es una estimación; puedes ajustarla en Ajustes.</p></div>
      <button class="opt ${obTpl ? 'on' : ''}" id="ob-tpl"><b>${obTpl ? '✓ ' : ''}Crear mi plan: ${esc(tpl.name)}</b><span>${tpl.routines.length} rutinas listas para usar, adaptadas a tu objetivo</span></button>`;
    }
    $('#ob-body').innerHTML = `${bar}${body}<div class="row-btns" style="margin-top:22px">${back}<button class="btn primary" id="ob-next">${obStep === steps - 1 ? 'Empezar' : 'Continuar'}</button></div>`;
    const pick = (sel, key, cast = (v) => v) => { const el = $(sel); if (el) el.addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (!b) return; p[key] = cast(b.dataset.v); $$(`${sel} [data-v]`).forEach((x) => x.classList.toggle('on', x === b)); }); };
    pick('#ob-sex', 'sex'); pick('#ob-act', 'activity', Number); pick('#ob-goal', 'goal'); pick('#ob-days', 'days', Number); pick('#ob-place', 'place'); pick('#ob-level', 'level'); pick('#ob-mode', 'foodMode');
    const tb = $('#ob-tpl'); if (tb) tb.addEventListener('click', () => { obTpl = !obTpl; renderOnboarding(); });
    const bk = $('#ob-back'); if (bk) bk.addEventListener('click', () => { obStep--; renderOnboarding(); });
    $('#ob-next').addEventListener('click', () => {
      if (obStep === 0) p.name = $('#ob-name').value.trim();
      if (obStep === 1) {
        const age = parseInt($('#ob-age').value, 10), h = parseInt($('#ob-h').value, 10), w = num($('#ob-w').value);
        if (!(age >= 14 && age <= 100)) { toast('Revisa tu edad'); return; }
        if (!(h >= 120 && h <= 230)) { toast('Revisa tu estatura en centímetros'); return; }
        if (!(w >= 30 && w <= 300)) { toast('Revisa tu peso en kilos'); return; }
        p.age = age; p.height = h; p.weight = w;
      }
      if (obStep < steps - 1) { obStep++; save(); renderOnboarding(); $('#onboard').scrollTop = 0; return; }
      p.onboarded = true;
      if (!state.body.length) state.body.push(touch({ id: uid(), date: dayKey(), weight: p.weight }));
      if (obTpl && !state.routines.length) buildFromTemplate(suggestTemplate());
      save();
      $('#onboard').classList.add('hidden'); document.body.classList.remove('locked');
      go('home'); toast(p.name ? `¡Listo, ${p.name}! Tu plan está armado` : '¡Listo! Tu plan está armado');
    });
  }

  // ---------- Inicio ----------
  if (!P().onboarded) openOnboarding();
  render();
  if (state.active) showSession();
  document.addEventListener('visibilitychange', () => { if (!document.hidden && $('#onboard').classList.contains('hidden') && !sheet.open) render(); });
  window.SIGMA = { get state() { return state; } }; // para pruebas
})();
