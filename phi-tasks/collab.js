// Deltask — Proyectos colaborativos.
// Proyectos pequeños con tareas asignadas a personas, como los gastos compartidos de Phinance:
// se invita con un código por WhatsApp y solo los miembros ven el proyecto.
window.CollabInit = (D) => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = D.esc;
  const LINK = 'https://matinavea-lab.github.io/phi-tasks/';
  const ST = { todo: 'Por hacer', doing: 'En curso', done: 'Lista' };
  const view = $('#collab-view');
  let data = { projects: [], members: {}, tasks: [] }, open = null, filter = 'all', loading = false, loadedAt = 0;
  const ck = () => `phi-collab-${D.user().id}`;
  const db = () => D.client();
  const me = () => D.user() && D.user().id;
  const myName = () => (D.state.profile.name || (D.user() && D.user().name) || (D.user() && D.user().email.split('@')[0]) || '').slice(0, 60);
  const showToday = () => D.state.settings.collabToday !== false;
  const P = (id) => data.projects.find((p) => p.id === id);
  const nameOf = (pid, uid) => { const m = (data.members[pid] || []).find((x) => x.user_id === uid); return m ? m.name || 'Sin nombre' : uid === me() ? myName() : 'Ex miembro'; };
  const ini = (n) => String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '?';
  const fmtDue = (d) => { if (!d) return ''; const t = D.dayKey(); if (d === t) return 'Hoy'; const x = new Date(d + 'T12:00'); const diff = Math.round((x - new Date(t + 'T12:00')) / 864e5); if (diff === 1) return 'Mañana'; if (diff === -1) return 'Ayer'; return x.toLocaleDateString('es-CL', { day: 'numeric', month: 'short' }); };
  const overdue = (t) => t.due && t.status !== 'done' && t.due < D.dayKey();
  const chk = ({ data: d, error }) => { if (error) throw new Error(D.errText(error)); return d; };
  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = (Math.random() * 16) | 0; return (c === 'x' ? r : (r & 3) | 8).toString(16); }));

  function loadLocal() { try { const x = JSON.parse(localStorage.getItem(ck()) || 'null'); if (x) data = x; } catch (e) {} }
  function saveLocal() { try { localStorage.setItem(ck(), JSON.stringify(data)); } catch (e) {} }

  async function refresh(quiet) {
    if (!D.user() || !db() || loading) return;
    loading = true;
    try {
      const ms = chk(await db().from('collab_members').select('project_id, collab_projects(id, name, owner, invite_code, created_at)').eq('user_id', me()));
      const projects = ms.map((m) => m.collab_projects).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name, 'es'));
      const ids = projects.map((p) => p.id);
      const members = {}, tasks = ids.length ? chk(await db().from('collab_tasks').select('*').in('project_id', ids).order('created_at')) : [];
      if (ids.length) chk(await db().from('collab_members').select('project_id, user_id, name, joined_at').in('project_id', ids).order('joined_at')).forEach((m) => { (members[m.project_id] = members[m.project_id] || []).push(m); });
      data = { projects, members, tasks }; loadedAt = Date.now(); saveLocal();
    } catch (e) { if (!quiet) D.toast(e.message); }
    loading = false;
    render(); renderToday();
  }
  const notify = (task_id, kind, text) => { try { db().functions.invoke(D.cfg.notifyFunction || 'quick-handler', { body: { type: 'collab', task_id, kind, text } }).catch(() => {}); } catch (e) {} };
  const schedule = (tid) => { db().rpc('collab_schedule_due', { tid }).then(() => {}, () => {}); };

  // ---------- vista ----------
  function render() {
    if (!view || !$('#tab-collab').classList.contains('active')) return;
    if (!D.user()) {
      view.innerHTML = `<div class="card cb-empty"><h3>Proyectos colaborativos</h3><p class="muted small">Organiza un proyecto con otras personas: cada tarea tiene responsable, fecha límite, estado, pasos y comentarios. Invitas con un código por WhatsApp.</p><p class="muted small">Necesitas una cuenta de matinavea-lab (la misma de Phinance y Sigma Fit).</p><button class="btn primary" id="cb-login">Iniciar sesión o crear cuenta</button></div>`;
      $('#cb-login').addEventListener('click', () => D.authDialog('login'));
      return;
    }
    if (open && P(open)) return renderProject(open);
    if (!loading) open = null;
    const mine = (pid) => data.tasks.filter((t) => t.project_id === pid && t.assignee === me() && t.status !== 'done').length;
    view.innerHTML = `<div class="cb-top"><p class="muted small">Proyectos pequeños con tareas asignadas a cada persona.</p>
        <div class="row-center" style="justify-content:flex-start"><button class="btn primary" id="cb-new">+ Nuevo proyecto</button><button class="btn ghost" id="cb-join">Unirme con código</button></div></div>
      ${data.projects.length ? data.projects.map((p) => { const ts = data.tasks.filter((t) => t.project_id === p.id), done = ts.filter((t) => t.status === 'done').length, m = mine(p.id); return `<button class="card cb-proj" data-p="${p.id}">
          <div class="cb-ph"><b>${esc(p.name)}</b><span class="cb-avs">${(data.members[p.id] || []).slice(0, 5).map((x) => `<i title="${esc(x.name)}">${esc(ini(x.name))}</i>`).join('')}</span></div>
          <span class="muted small">${ts.length ? `${done} de ${ts.length} tareas listas` : 'Sin tareas todavía'}${m ? ` · <b class="cb-mine">${m} ${m === 1 ? 'tuya' : 'tuyas'}</b>` : ''}</span>
          <span class="cb-bar"><i style="width:${ts.length ? Math.round(done / ts.length * 100) : 0}%"></i></span></button>`; }).join('') : `<div class="card cb-empty"><p class="muted small">${loading ? 'Cargando…' : 'Aún no tienes proyectos. Crea uno e invita a tu equipo, o únete con el código que te enviaron.'}</p></div>`}`;
    $('#cb-new').addEventListener('click', newProject);
    $('#cb-join').addEventListener('click', () => joinFlow(''));
    $$('[data-p]', view).forEach((b) => b.addEventListener('click', () => { open = b.dataset.p; filter = 'all'; render(); window.scrollTo(0, 0); }));
  }

  function taskRow(t) {
    const steps = t.steps || [], sd = steps.filter((s) => s.done).length;
    return `<li class="cb-task st-${t.status}" data-t="${t.id}">
      <button class="cb-st" data-cycle="${t.id}" aria-label="Cambiar estado (${ST[t.status]})"></button>
      <div class="cb-tb"><b>${esc(t.title)}${steps.length ? ` <span class="pct ${sd === steps.length ? 'full' : ''}">${Math.round(sd / steps.length * 100)}%</span>` : ''}</b><span class="small">${t.assignee ? `<span class="cb-who">${esc(ini(nameOf(t.project_id, t.assignee)))}</span>${esc(t.assignee === me() ? 'Tú' : nameOf(t.project_id, t.assignee).split(' ')[0])}` : '<span class="muted">Sin responsable</span>'}${t.due ? ` · <span class="${overdue(t) ? 'cb-late' : ''}">${fmtDue(t.due)}</span>` : ''}${steps.length ? ` · ${sd}/${steps.length} pasos` : ''}</span></div></li>`;
  }

  function renderProject(pid) {
    const p = P(pid), mem = data.members[pid] || [], owner = p.owner === me();
    let ts = data.tasks.filter((t) => t.project_id === pid);
    if (filter === 'mine') ts = ts.filter((t) => t.assignee === me());
    const groups = ['doing', 'todo', 'done'].map((s) => [s, ts.filter((t) => t.status === s).sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'))]);
    view.innerHTML = `<div class="cb-head"><button class="ghost-ic" id="cb-back" aria-label="Volver">‹</button><h2>${esc(p.name)}</h2><button class="ghost-ic" id="cb-more" aria-label="Opciones del proyecto">⋯</button></div>
      <div class="cb-members">${mem.map((m) => `<span class="cb-mem"><i>${esc(ini(m.name))}</i>${esc(m.user_id === me() ? 'Tú' : (m.name || 'Sin nombre').split(' ')[0])}${m.user_id === p.owner ? ' ★' : ''}</span>`).join('')}<button class="cb-inv" id="cb-invite">+ Invitar</button></div>
      <form class="cb-add" id="cb-add"><input id="cb-new-t" placeholder="Nueva tarea del proyecto…" maxlength="140" autocomplete="off"><button class="add-btn" aria-label="Agregar">+</button></form>
      <div class="seg small" style="margin:6px 0 4px"><button data-f="all" class="${filter === 'all' ? 'on' : ''}">Todas</button><button data-f="mine" class="${filter === 'mine' ? 'on' : ''}">Mías</button></div>
      ${groups.map(([s, list]) => list.length ? `<h3 class="cb-gh">${ST[s]} <span class="muted">${list.length}</span></h3><ul class="cb-list">${list.map(taskRow).join('')}</ul>` : '').join('') || `<p class="muted small" style="margin-top:16px">${filter === 'mine' ? 'No tienes tareas asignadas en este proyecto.' : 'Agrega la primera tarea y asígnala a alguien.'}</p>`}
      <p class="muted small" style="margin-top:18px">Toca el círculo para avanzar el estado y la tarea para ver detalles, pasos y comentarios.</p>`;
    $('#cb-back').addEventListener('click', () => { open = null; render(); });
    $('#cb-invite').addEventListener('click', () => invite(p));
    $('#cb-more').addEventListener('click', () => projectMenu(p, owner));
    $$('[data-f]', view).forEach((b) => b.addEventListener('click', () => { filter = b.dataset.f; render(); }));
    $('#cb-add').addEventListener('submit', async (e) => { e.preventDefault(); const title = $('#cb-new-t').value.trim(); if (!title) return; $('#cb-new-t').value = ''; const t = await createTask(pid, title); if (t) openTask(t.id); });
    bindRows(view);
  }
  function bindRows(root) {
    $$('[data-cycle]', root).forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); const t = data.tasks.find((x) => x.id === b.dataset.cycle); if (t) setStatus(t, t.status === 'todo' ? 'doing' : t.status === 'doing' ? 'done' : 'todo'); }));
    $$('[data-t]', root).forEach((li) => li.addEventListener('click', () => openTask(li.dataset.t)));
  }

  // ---------- acciones ----------
  async function newProject() {
    const name = (prompt('Nombre del proyecto (ej. Paper de geocronología, Informe de terreno)') || '').trim().slice(0, 60);
    if (!name) return;
    try {
      const id = uuid();
      chk(await db().from('collab_projects').insert({ id, name, owner: me() }));
      chk(await db().from('collab_members').insert({ project_id: id, user_id: me(), name: myName() }));
      open = id; await refresh(); D.toast('Proyecto creado. Invita a tu equipo con el código');
      const p = P(id); if (p) invite(p);
    } catch (e) { D.toast(e.message); }
  }
  function invite(p) {
    const text = `Te invito al proyecto "${p.name}" en Deltask para organizar las tareas juntos.\n\nÁbrelo aquí: ${LINK}?unirse=${p.invite_code}\n\nO entra a Deltask → Proyectos colaborativos → Unirme con código: ${p.invite_code.toUpperCase()}`;
    sheet(`<h2>Invitar a "${esc(p.name)}"</h2><p class="muted small">Quien reciba el link entra con su cuenta de matinavea-lab y queda en el proyecto. Cualquier miembro puede crear tareas y asignarlas.</p>
      <p class="cb-code">${esc(p.invite_code.toUpperCase())}</p>
      <a class="btn primary block" href="https://wa.me/?text=${encodeURIComponent(text)}" target="_blank" rel="noopener">Enviar por WhatsApp</a>
      <button type="button" class="btn ghost block" id="cb-copy" style="margin-top:8px">Copiar invitación</button>`, (root) => {
      $('#cb-copy', root).addEventListener('click', async () => { try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); D.toast('Invitación copiada'); } } catch (e) {} });
    });
  }
  async function joinFlow(code) {
    if (!D.user()) { try { localStorage.setItem('phi-collab-join', code); } catch (e) {} D.toast('Inicia sesión para unirte al proyecto'); D.authDialog('login'); return; }
    if (!code) code = (prompt('Código del proyecto (8 letras y números)') || '').trim();
    if (!code) return;
    try {
      const [inv] = chk(await db().rpc('get_collab_invite', { code })) || [];
      if (!inv) { D.toast('Ese código no corresponde a ningún proyecto'); return; }
      if (data.projects.some((p) => p.id === inv.id)) { open = inv.id; D.showTab('collab'); render(); return; }
      if (!confirm(`¿Unirte a "${inv.name}"${inv.owner_name ? `, de ${inv.owner_name}` : ''}? Son ${inv.members} ${inv.members === 1 ? 'persona' : 'personas'}.`)) return;
      const pid = chk(await db().rpc('join_collab', { code, display_name: myName() }));
      open = pid; D.showTab('collab'); await refresh(); D.toast(`Te uniste a "${inv.name}"`);
    } catch (e) { D.toast(e.message); }
  }
  function projectMenu(p, owner) {
    sheet(`<h2>${esc(p.name)}</h2>
      ${owner ? '<button type="button" class="btn ghost block" id="cb-ren">Cambiar nombre</button>' : ''}
      <button type="button" class="btn ghost block" id="cb-myname" style="margin-top:8px">Mi nombre en el proyecto</button>
      ${owner ? `<h3 class="cb-gh">Miembros</h3><ul class="cb-mlist">${(data.members[p.id] || []).filter((m) => m.user_id !== me()).map((m) => `<li><span>${esc(m.name || 'Sin nombre')}</span><button type="button" class="mini" data-rm="${m.user_id}">Quitar</button></li>`).join('') || '<li class="muted small">Todavía no hay más personas.</li>'}</ul>` : ''}
      <button type="button" class="btn ghost block danger" id="cb-leave" style="margin-top:14px">${owner ? 'Eliminar el proyecto para todos' : 'Salir del proyecto'}</button>`, (root, dlg) => {
      const rn = $('#cb-ren', root); if (rn) rn.addEventListener('click', async () => { const n = (prompt('Nombre del proyecto', p.name) || '').trim().slice(0, 60); if (!n) return; try { chk(await db().from('collab_projects').update({ name: n }).eq('id', p.id)); dlg.close(); refresh(); } catch (e) { D.toast(e.message); } });
      $('#cb-myname', root).addEventListener('click', async () => { const cur = nameOf(p.id, me()); const n = (prompt('Cómo te verán en este proyecto', cur) || '').trim().slice(0, 60); if (!n) return; try { chk(await db().from('collab_members').update({ name: n }).eq('project_id', p.id).eq('user_id', me())); dlg.close(); refresh(); } catch (e) { D.toast(e.message); } });
      $$('[data-rm]', root).forEach((b) => b.addEventListener('click', async () => { if (!confirm(`¿Quitar a ${nameOf(p.id, b.dataset.rm)} del proyecto?`)) return; try { chk(await db().from('collab_members').delete().eq('project_id', p.id).eq('user_id', b.dataset.rm)); dlg.close(); refresh(); } catch (e) { D.toast(e.message); } }));
      $('#cb-leave', root).addEventListener('click', async () => {
        try {
          if (owner) { if (prompt(`Se borrarán todas las tareas y comentarios para todos. Escribe el nombre del proyecto para confirmar: ${p.name}`) !== p.name) return; chk(await db().from('collab_projects').delete().eq('id', p.id)); }
          else { if (!confirm('¿Salir del proyecto? Dejarás de ver sus tareas.')) return; chk(await db().from('collab_members').delete().eq('project_id', p.id).eq('user_id', me())); }
          dlg.close(); open = null; refresh();
        } catch (e) { D.toast(e.message); }
      });
    });
  }
  async function createTask(pid, title) {
    const t = { id: uuid(), project_id: pid, title, notes: '', assignee: null, due: null, status: 'todo', steps: [], created_by: me(), created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
    try { chk(await db().from('collab_tasks').insert(t)); data.tasks.push(t); saveLocal(); render(); return t; } catch (e) { D.toast(e.message); return null; }
  }
  async function saveTask(t, patch) {
    const before = { ...t };
    Object.assign(t, patch, { updated_at: new Date().toISOString() });
    if (patch.status) t.done_at = patch.status === 'done' ? new Date().toISOString() : null;
    saveLocal(); render(); renderToday();
    try {
      const { id, project_id, created_by, created_at, ...rest } = t;
      chk(await db().from('collab_tasks').update(rest).eq('id', t.id));
      if (patch.assignee !== undefined && patch.assignee && patch.assignee !== before.assignee && patch.assignee !== me()) notify(t.id, 'assigned');
      if (patch.status === 'done' && before.status !== 'done') notify(t.id, 'done');
      if ('assignee' in patch || 'due' in patch || 'status' in patch) schedule(t.id);
    } catch (e) { Object.assign(t, before); saveLocal(); render(); renderToday(); D.toast(e.message); }
  }
  const setStatus = (t, s) => { saveTask(t, { status: s }); if (s === 'done') D.toast(`Lista: ${t.title}`); };

  // ---------- detalle de la tarea ----------
  async function openTask(tid) {
    const t = data.tasks.find((x) => x.id === tid); if (!t) return;
    const mem = data.members[t.project_id] || [];
    sheet(`<div class="sheet-head"><h2 style="font-size:15px" class="muted">${esc(P(t.project_id).name)}</h2></div>
      <textarea id="ct-title" class="ct-title" rows="2" maxlength="140">${esc(t.title)}</textarea>
      <div class="seg ct-st">${Object.entries(ST).map(([k, l]) => `<button type="button" data-s="${k}" class="${t.status === k ? 'on' : ''}">${l}</button>`).join('')}</div>
      <label>Responsable <select id="ct-who"><option value="">Sin responsable</option>${mem.map((m) => `<option value="${m.user_id}" ${t.assignee === m.user_id ? 'selected' : ''}>${esc(m.user_id === me() ? `Yo (${m.name || 'sin nombre'})` : m.name || 'Sin nombre')}</option>`).join('')}</select></label>
      <label>Fecha límite <input type="date" id="ct-due" value="${t.due || ''}"></label>
      <label>Notas <textarea id="ct-notes" rows="3" maxlength="2000" placeholder="Detalles, links, lo que haga falta">${esc(t.notes || '')}</textarea></label>
      <h3 class="cb-gh">Pasos</h3><ul class="ct-steps" id="ct-steps"></ul>
      <div class="sub-form"><input id="ct-step" placeholder="Agregar un paso…" maxlength="120"><button type="button" id="ct-step-add" aria-label="Agregar paso">+</button></div>
      <h3 class="cb-gh">Comentarios</h3><ul class="ct-comments" id="ct-comments"><li class="muted small">Cargando…</li></ul>
      <div class="sub-form"><input id="ct-comment" placeholder="Escribe un comentario…" maxlength="1000"><button type="button" id="ct-send" aria-label="Enviar comentario">➤</button></div>
      <p class="muted small" style="margin-top:10px">Creada por ${esc(nameOf(t.project_id, t.created_by))} · ${new Date(t.created_at).toLocaleDateString('es-CL')}</p>
      <div class="row-center" style="justify-content:space-between;margin-top:8px"><button type="button" class="btn ghost danger" id="ct-del">Eliminar</button><button type="button" class="btn primary" id="ct-ok">Listo</button></div>`, (root, dlg) => {
      const drawSteps = () => {
        $('#ct-steps', root).innerHTML = (t.steps || []).map((s, i) => `<li><label><input type="checkbox" data-si="${i}" ${s.done ? 'checked' : ''}><span>${esc(s.t)}</span></label><button type="button" class="ghost-ic" data-sx="${i}" aria-label="Quitar paso">×</button></li>`).join('') || '<li class="muted small">Divide la tarea en pasos si te ayuda.</li>';
        $$('[data-si]', root).forEach((c) => c.addEventListener('change', () => {
          const steps = t.steps.map((s, i) => (i === +c.dataset.si ? { ...s, done: c.checked } : s)), all = steps.every((s) => s.done);
          const patch = { steps };
          if (all && t.status !== 'done') patch.status = 'done'; else if (!all && t.status === 'done') patch.status = 'doing';
          saveTask(t, patch); if (patch.status === 'done') D.toast(`Lista: ${t.title}`);
          $$('[data-s]', root).forEach((x) => x.classList.toggle('on', x.dataset.s === t.status));
        }));
        $$('[data-sx]', root).forEach((b) => b.addEventListener('click', () => { saveTask(t, { steps: t.steps.filter((_, i) => i !== +b.dataset.sx) }); drawSteps(); }));
      };
      drawSteps();
      const addStep = () => { const v = $('#ct-step', root).value.trim(); if (!v) return; $('#ct-step', root).value = ''; saveTask(t, { steps: [...(t.steps || []), { t: v, done: false }] }); drawSteps(); };
      $('#ct-step-add', root).addEventListener('click', addStep);
      $('#ct-step', root).addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addStep(); } });
      $$('[data-s]', root).forEach((b) => b.addEventListener('click', () => { $$('[data-s]', root).forEach((x) => x.classList.toggle('on', x === b)); setStatus(t, b.dataset.s); }));
      $('#ct-who', root).addEventListener('change', (e) => saveTask(t, { assignee: e.target.value || null }));
      $('#ct-due', root).addEventListener('change', (e) => saveTask(t, { due: e.target.value || null }));
      const commitText = () => { const ti = $('#ct-title', root).value.trim(), no = $('#ct-notes', root).value; const patch = {}; if (ti && ti !== t.title) patch.title = ti.slice(0, 140); if (no !== (t.notes || '')) patch.notes = no; if (Object.keys(patch).length) saveTask(t, patch); };
      $('#ct-title', root).addEventListener('change', commitText); $('#ct-notes', root).addEventListener('change', commitText);
      $('#ct-ok', root).addEventListener('click', () => { commitText(); dlg.close(); });
      $('#ct-del', root).addEventListener('click', async () => { if (!confirm(`¿Eliminar «${t.title}» para todos?`)) return; try { chk(await db().from('collab_tasks').delete().eq('id', t.id)); data.tasks = data.tasks.filter((x) => x.id !== t.id); saveLocal(); dlg.close(); render(); renderToday(); } catch (e) { D.toast(e.message); } });
      const loadComments = async () => {
        try {
          const cs = chk(await db().from('collab_comments').select('id, user_id, body, created_at').eq('task_id', t.id).order('created_at'));
          $('#ct-comments', root).innerHTML = cs.map((c) => `<li><span class="cb-who">${esc(ini(nameOf(t.project_id, c.user_id)))}</span><div><b>${esc(c.user_id === me() ? 'Tú' : nameOf(t.project_id, c.user_id))}</b> <span class="muted small">${new Date(c.created_at).toLocaleString('es-CL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span><p>${esc(c.body)}</p></div></li>`).join('') || '<li class="muted small">Sin comentarios todavía.</li>';
        } catch (e) { $('#ct-comments', root).innerHTML = '<li class="muted small">Sin conexión para ver los comentarios.</li>'; }
      };
      loadComments();
      const send = async () => { const body = $('#ct-comment', root).value.trim(); if (!body) return; $('#ct-comment', root).value = ''; try { chk(await db().from('collab_comments').insert({ task_id: t.id, project_id: t.project_id, user_id: me(), body: body.slice(0, 1000) })); notify(t.id, 'comment', body); loadComments(); } catch (e) { D.toast(e.message); } };
      $('#ct-send', root).addEventListener('click', send);
      $('#ct-comment', root).addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); send(); } });
    });
  }

  // hoja genérica (se crea una vez)
  function sheet(html, bind) {
    let dlg = $('#collab-sheet');
    if (!dlg) { dlg = document.createElement('dialog'); dlg.id = 'collab-sheet'; dlg.className = 'sheet'; document.body.appendChild(dlg); dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); }); }
    dlg.innerHTML = `<form method="dialog" class="settings cb-sheet"><button class="sheet-x" value="close" aria-label="Cerrar">×</button>${html}</form>`;
    if (!dlg.open) dlg.showModal();
    bind && bind(dlg, dlg);
  }

  // ---------- en Hoy ----------
  function renderToday() {
    const box = $('#collab-today'); if (!box) return;
    const sel = D.selected();
    if (!D.user() || !showToday() || sel === 'inbox') { box.innerHTML = ''; return; }
    const today = D.dayKey();
    const list = data.tasks.filter((t) => t.assignee === me() && t.status !== 'done' && t.due && (sel === today ? t.due <= today : t.due === sel) && P(t.project_id));
    box.innerHTML = list.length ? `<h3 class="cb-gh" style="margin-top:14px">De tus proyectos <span class="muted">${list.length}</span></h3><ul class="cb-list">${list.map((t) => taskRow(t).replace('<div class="cb-tb">', `<div class="cb-tb"><span class="cb-pn">${esc(P(t.project_id).name)}</span>`)).join('')}</ul>` : '';
    bindRows(box);
  }

  // ---------- arranque ----------
  if (D.user()) loadLocal();
  const params = new URLSearchParams(location.search);
  const openFromUrl = (u) => { const q = new URL(u, location.href).searchParams; if (q.get('proyecto')) { open = q.get('proyecto'); D.showTab('collab'); refresh().then(() => { if (q.get('tarea')) openTask(q.get('tarea')); }); } };
  if (params.get('proyecto')) setTimeout(() => openFromUrl(location.href), 300);
  if (params.get('unirse')) { const code = params.get('unirse'); history.replaceState(null, '', location.pathname); setTimeout(() => { D.showTab('collab'); joinFlow(code); }, 600); }
  navigator.serviceWorker && navigator.serviceWorker.addEventListener('message', (e) => { if (e.data && e.data.open) openFromUrl(e.data.open); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && D.user() && Date.now() - loadedAt > 20000) refresh(true); });

  return {
    render, renderToday,
    show() { render(); refresh(true); },
    onLogin() { loadLocal(); refresh(true); let j = ''; try { j = localStorage.getItem('phi-collab-join') || ''; localStorage.removeItem('phi-collab-join'); } catch (e) {} if (j) joinFlow(j); },
    onLogout() { data = { projects: [], members: {}, tasks: [] }; open = null; render(); renderToday(); },
  };
};
