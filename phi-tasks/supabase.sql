-- Deltask: cuenta, respaldo cifrado y avisos programados del pomodoro.
-- Pegar completo en Supabase → SQL Editor → Run. Se puede volver a ejecutar sin perder datos.

-- Respaldo cifrado (misma tabla que Sigma Fit)
alter table public.app_backups drop constraint if exists app_backups_app_check;
alter table public.app_backups add constraint app_backups_app_check check (app in ('sigma-fit', 'phi-tasks'));

-- Avisos que el servidor debe enviar a una hora exacta (fin del pomodoro, aunque el teléfono esté bloqueado)
create table if not exists public.scheduled_pushes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  app text not null default 'phi',
  send_at timestamptz not null,
  title text not null check (char_length(title) <= 80),
  body text not null default '' check (char_length(body) <= 200),
  tag text not null default 'pomodoro',
  created_at timestamptz not null default now()
);
create index if not exists scheduled_pushes_due_idx on public.scheduled_pushes(send_at);
alter table public.scheduled_pushes enable row level security;
drop policy if exists scheduled_own on public.scheduled_pushes;
create policy scheduled_own on public.scheduled_pushes for all using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.scheduled_pushes from anon;
grant select, insert, update, delete on public.scheduled_pushes to authenticated;

-- Clave interna para que solo la tarea programada pueda pedir los avisos pendientes
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create table if not exists private.cron_secret (id int primary key default 1 check (id = 1), secret text not null);
alter table private.cron_secret enable row level security;
insert into private.cron_secret (secret) values (replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')) on conflict (id) do nothing;

-- Entrega los avisos vencidos (con los teléfonos donde enviarlos) y los marca como enviados
create or replace function public.due_pushes(secret text)
returns table (endpoint text, p256dh text, auth_key text, title text, body text, tag text, sub_id uuid)
language plpgsql security definer set search_path = public, private as $$
begin
  if secret is distinct from (select c.secret from private.cron_secret c where c.id = 1) then
    raise exception 'no autorizado';
  end if;
  return query
    with due as (
      delete from public.scheduled_pushes sp where sp.send_at <= now() + interval '20 seconds' returning sp.*
    )
    select s.endpoint, s.p256dh, s.auth, d.title, d.body, d.tag, s.id
    from due d join public.push_subscriptions s on s.user_id = d.user_id and s.app = d.app
    where d.send_at > now() - interval '30 minutes';
end $$;
revoke all on function public.due_pushes(text) from public;
grant execute on function public.due_pushes(text) to anon, authenticated;

-- Tarea cada minuto: llama a la función de avisos con la clave interna
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.unschedule(jobid) from cron.job where jobname = 'avisos-programados';
select cron.schedule('avisos-programados', '* * * * *', $cron$
  select net.http_post(
    url := 'https://vlkozhwajjfdrqrermzt.supabase.co/functions/v1/quick-handler',
    headers := jsonb_build_object('Content-Type', 'application/json', 'apikey', 'sb_publishable_GOLZZ8gigevPvxHzzG081g_oUQZpNnQ', 'Authorization', 'Bearer sb_publishable_GOLZZ8gigevPvxHzzG081g_oUQZpNnQ'),
    body := jsonb_build_object('type', 'cron', 'secret', (select secret from private.cron_secret where id = 1))
  ) where exists (select 1 from public.scheduled_pushes where send_at <= now() + interval '20 seconds');
$cron$);

-- ============================================================
-- Proyectos colaborativos (como los gastos compartidos de Phinance)
-- Solo los miembros de cada proyecto ven sus tareas y comentarios.
-- ============================================================
create table if not exists public.collab_projects (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 60),
  owner uuid not null references auth.users(id) on delete cascade default auth.uid(),
  invite_code text not null unique default substr(md5(random()::text || clock_timestamp()::text), 1, 8),
  created_at timestamptz not null default now()
);
create table if not exists public.collab_members (
  project_id uuid not null references public.collab_projects(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  name text not null default '' check (char_length(name) <= 60),
  joined_at timestamptz not null default now(),
  primary key (project_id, user_id)
);
create table if not exists public.collab_tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.collab_projects(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 140),
  notes text not null default '' check (char_length(notes) <= 2000),
  assignee uuid references auth.users(id) on delete set null,
  due date,
  status text not null default 'todo' check (status in ('todo', 'doing', 'done')),
  steps jsonb not null default '[]'::jsonb check (jsonb_array_length(steps) <= 60),
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  done_at timestamptz
);
create index if not exists collab_tasks_project_idx on public.collab_tasks(project_id);
create table if not exists public.collab_comments (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.collab_tasks(id) on delete cascade,
  project_id uuid not null references public.collab_projects(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists collab_comments_task_idx on public.collab_comments(task_id);

create or replace function public.is_collab_member(p uuid) returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from public.collab_members where project_id = p and user_id = auth.uid());
$$;

alter table public.collab_projects enable row level security;
alter table public.collab_members enable row level security;
alter table public.collab_tasks enable row level security;
alter table public.collab_comments enable row level security;

drop policy if exists cp_read on public.collab_projects;
create policy cp_read on public.collab_projects for select using (owner = auth.uid() or public.is_collab_member(id));
drop policy if exists cp_insert on public.collab_projects;
create policy cp_insert on public.collab_projects for insert with check (owner = auth.uid());
drop policy if exists cp_update on public.collab_projects;
create policy cp_update on public.collab_projects for update using (owner = auth.uid()) with check (owner = auth.uid());
drop policy if exists cp_delete on public.collab_projects;
create policy cp_delete on public.collab_projects for delete using (owner = auth.uid());

drop policy if exists cm_read on public.collab_members;
create policy cm_read on public.collab_members for select using (public.is_collab_member(project_id));
-- solo el dueño se agrega a sí mismo al crear; el resto entra con el código (join_collab)
drop policy if exists cm_insert on public.collab_members;
create policy cm_insert on public.collab_members for insert with check (user_id = auth.uid() and exists (select 1 from public.collab_projects p where p.id = project_id and p.owner = auth.uid()));
drop policy if exists cm_update on public.collab_members;
create policy cm_update on public.collab_members for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists cm_delete on public.collab_members;
create policy cm_delete on public.collab_members for delete using (user_id = auth.uid() or exists (select 1 from public.collab_projects p where p.id = project_id and p.owner = auth.uid()));

drop policy if exists ct_all on public.collab_tasks;
create policy ct_all on public.collab_tasks for all using (public.is_collab_member(project_id)) with check (public.is_collab_member(project_id));

drop policy if exists cc_read on public.collab_comments;
create policy cc_read on public.collab_comments for select using (public.is_collab_member(project_id));
drop policy if exists cc_insert on public.collab_comments;
create policy cc_insert on public.collab_comments for insert with check (user_id = auth.uid() and public.is_collab_member(project_id) and exists (select 1 from public.collab_tasks t where t.id = task_id and t.project_id = collab_comments.project_id));
drop policy if exists cc_delete on public.collab_comments;
create policy cc_delete on public.collab_comments for delete using (user_id = auth.uid());

-- Ver un proyecto por su código antes de unirse (nombre y cuántos son, sin tareas)
create or replace function public.get_collab_invite(code text)
returns table (id uuid, name text, members int, owner_name text)
language sql security definer stable set search_path = public as $$
  select p.id, p.name, (select count(*)::int from public.collab_members m where m.project_id = p.id),
         coalesce((select m.name from public.collab_members m where m.project_id = p.id and m.user_id = p.owner), '')
  from public.collab_projects p where p.invite_code = lower(trim(code));
$$;
create or replace function public.join_collab(code text, display_name text)
returns uuid language plpgsql security definer set search_path = public as $$
declare pid uuid;
begin
  if auth.uid() is null then raise exception 'Inicia sesión primero'; end if;
  select id into pid from public.collab_projects where invite_code = lower(trim(code));
  if pid is null then raise exception 'Código no válido'; end if;
  if (select count(*) from public.collab_members where project_id = pid) >= 30 then raise exception 'El proyecto está lleno (30 personas)'; end if;
  insert into public.collab_members (project_id, user_id, name) values (pid, auth.uid(), left(coalesce(display_name, ''), 60))
  on conflict (project_id, user_id) do update set name = excluded.name;
  return pid;
end $$;

-- Teléfonos a los que avisar por una tarea (lo usa la función de avisos con la sesión de quien actúa)
create or replace function public.collab_targets(tid uuid, kind text)
returns table (endpoint text, p256dh text, auth_key text, sub_id uuid)
language plpgsql security definer stable set search_path = public as $$
declare t public.collab_tasks;
begin
  select * into t from public.collab_tasks where id = tid;
  if t.id is null or not public.is_collab_member(t.project_id) then return; end if;
  return query
    select s.endpoint, s.p256dh, s.auth, s.id
    from public.push_subscriptions s
    where s.app = 'phi' and s.user_id <> auth.uid()
      and s.user_id in (select m.user_id from public.collab_members m where m.project_id = t.project_id)
      and (
        (kind = 'assigned' and s.user_id = t.assignee)
        or kind = 'done'
        or (kind = 'comment' and (s.user_id = t.assignee or s.user_id = t.created_by
             or s.user_id in (select c.user_id from public.collab_comments c where c.task_id = t.id)))
      );
end $$;

-- Recordatorios de fecha límite para el responsable: el día antes y el mismo día, a las 9:00 de Chile
create or replace function public.collab_schedule_due(tid uuid)
returns void language plpgsql security definer set search_path = public as $$
declare t public.collab_tasks; pname text; at1 timestamptz; at2 timestamptz;
begin
  select * into t from public.collab_tasks where id = tid;
  if t.id is null or not public.is_collab_member(t.project_id) then return; end if;
  delete from public.scheduled_pushes where tag = 'collab-' || t.id::text;
  if t.assignee is null or t.due is null or t.status = 'done' then return; end if;
  select name into pname from public.collab_projects where id = t.project_id;
  at1 := ((t.due - 1)::timestamp + time '09:00') at time zone 'America/Santiago';
  at2 := (t.due::timestamp + time '09:00') at time zone 'America/Santiago';
  if at1 > now() then insert into public.scheduled_pushes (user_id, app, send_at, title, body, tag) values (t.assignee, 'phi', at1, left(pname, 80), left('Vence mañana: ' || t.title, 200), 'collab-' || t.id::text); end if;
  if at2 > now() then insert into public.scheduled_pushes (user_id, app, send_at, title, body, tag) values (t.assignee, 'phi', at2, left(pname, 80), left('Vence hoy: ' || t.title, 200), 'collab-' || t.id::text); end if;
end $$;

revoke all on function public.get_collab_invite(text), public.join_collab(text, text), public.collab_targets(uuid, text), public.collab_schedule_due(uuid), public.is_collab_member(uuid) from public, anon;
grant execute on function public.get_collab_invite(text), public.join_collab(text, text), public.collab_targets(uuid, text), public.collab_schedule_due(uuid), public.is_collab_member(uuid) to authenticated;
revoke all on public.collab_projects, public.collab_members, public.collab_tasks, public.collab_comments from anon;
grant select, insert, update, delete on public.collab_projects, public.collab_members, public.collab_tasks, public.collab_comments to authenticated;
