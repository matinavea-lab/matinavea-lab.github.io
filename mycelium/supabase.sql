-- Mycelium RP — proyectos de investigación cifrados de extremo a extremo.
-- El servidor solo guarda datos cifrados: nombres de proyectos, muestras, análisis, fotos y bitácora
-- se cifran en el teléfono con la llave del proyecto. La llave del proyecto se entrega a cada miembro
-- cifrada con su llave pública; su llave privada viaja cifrada con su contraseña.
-- Correr una vez en Supabase → SQL Editor → Run (si aparece el aviso, "Run and enable RLS").

-- Llaves públicas de cada persona (nombre visible para sus compañeros de proyecto)
create table if not exists public.myc_keys (
  user_id uuid primary key references auth.users(id) on delete cascade default auth.uid(),
  name text not null check (char_length(name) between 1 and 60),
  pub jsonb not null,
  priv_enc jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.myc_keys enable row level security;
drop policy if exists myc_keys_write on public.myc_keys;
create policy myc_keys_write on public.myc_keys for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create table if not exists public.myc_projects (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  meta_enc jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.myc_members (
  project_id uuid not null references public.myc_projects(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner', 'editor', 'reader')),
  key_enc jsonb not null,
  added_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  primary key (project_id, user_id)
);
create table if not exists public.myc_invites (
  token text primary key,
  project_id uuid not null references public.myc_projects(id) on delete cascade,
  role text not null default 'editor' check (role in ('editor', 'reader')),
  created_by uuid not null default auth.uid(),
  expires_at timestamptz not null default now() + interval '14 days'
);
create table if not exists public.myc_requests (
  project_id uuid not null references public.myc_projects(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null,
  created_at timestamptz not null default now(),
  primary key (project_id, user_id)
);
create table if not exists public.myc_items (
  id uuid primary key,
  project_id uuid not null references public.myc_projects(id) on delete cascade,
  kind text not null check (kind in ('sample', 'result', 'paper', 'plan', 'field', 'person', 'note')),
  data_enc jsonb,
  deleted boolean not null default false,
  updated_by uuid default auth.uid(),
  updated_at timestamptz not null default now()
);
create index if not exists myc_items_project_idx on public.myc_items (project_id, updated_at);
create table if not exists public.myc_log (
  id bigint generated always as identity primary key,
  project_id uuid not null references public.myc_projects(id) on delete cascade,
  user_id uuid not null default auth.uid(),
  data_enc jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists myc_log_project_idx on public.myc_log (project_id, created_at desc);

-- Ayudantes (security definer para evitar recursión en las políticas)
create or replace function public.myc_role(p uuid) returns text
language sql security definer stable set search_path = public as $$
  select role from public.myc_members where project_id = p and user_id = auth.uid();
$$;
create or replace function public.myc_can_edit(p uuid) returns boolean
language sql security definer stable set search_path = public as $$
  select coalesce(public.myc_role(p) in ('owner', 'editor'), false);
$$;
-- ¿Comparto algún proyecto con esta persona, o me pidió unirse a uno mío? (para ver su nombre y llave pública)
create or replace function public.myc_knows(u uuid) returns boolean
language sql security definer stable set search_path = public as $$
  select u = auth.uid()
    or exists (select 1 from public.myc_members a join public.myc_members b on a.project_id = b.project_id where a.user_id = auth.uid() and b.user_id = u)
    or exists (select 1 from public.myc_requests r join public.myc_members m on m.project_id = r.project_id and m.role = 'owner' where r.user_id = u and m.user_id = auth.uid());
$$;
drop policy if exists myc_keys_read on public.myc_keys;
create policy myc_keys_read on public.myc_keys for select to authenticated using (public.myc_knows(user_id));

alter table public.myc_projects enable row level security;
drop policy if exists myc_projects_read on public.myc_projects;
create policy myc_projects_read on public.myc_projects for select to authenticated using (public.myc_role(id) is not null or owner = auth.uid());
drop policy if exists myc_projects_ins on public.myc_projects;
create policy myc_projects_ins on public.myc_projects for insert to authenticated with check (owner = auth.uid());
drop policy if exists myc_projects_upd on public.myc_projects;
create policy myc_projects_upd on public.myc_projects for update to authenticated using (public.myc_can_edit(id)) with check (public.myc_can_edit(id));
drop policy if exists myc_projects_del on public.myc_projects;
create policy myc_projects_del on public.myc_projects for delete to authenticated using (owner = auth.uid());

alter table public.myc_members enable row level security;
drop policy if exists myc_members_read on public.myc_members;
create policy myc_members_read on public.myc_members for select to authenticated using (public.myc_role(project_id) is not null);
drop policy if exists myc_members_ins on public.myc_members;
create policy myc_members_ins on public.myc_members for insert to authenticated with check (
  public.myc_role(project_id) = 'owner'
  or (user_id = auth.uid() and role = 'owner' and exists (select 1 from public.myc_projects p where p.id = project_id and p.owner = auth.uid())));
drop policy if exists myc_members_upd on public.myc_members;
create policy myc_members_upd on public.myc_members for update to authenticated using (public.myc_role(project_id) = 'owner') with check (public.myc_role(project_id) = 'owner');
drop policy if exists myc_members_del on public.myc_members;
create policy myc_members_del on public.myc_members for delete to authenticated using (public.myc_role(project_id) = 'owner' or (user_id = auth.uid() and role <> 'owner'));

alter table public.myc_invites enable row level security;
drop policy if exists myc_invites_owner on public.myc_invites;
create policy myc_invites_owner on public.myc_invites for all to authenticated using (public.myc_role(project_id) = 'owner') with check (public.myc_role(project_id) = 'owner');

alter table public.myc_requests enable row level security;
drop policy if exists myc_requests_read on public.myc_requests;
create policy myc_requests_read on public.myc_requests for select to authenticated using (user_id = auth.uid() or public.myc_role(project_id) = 'owner');
drop policy if exists myc_requests_del on public.myc_requests;
create policy myc_requests_del on public.myc_requests for delete to authenticated using (user_id = auth.uid() or public.myc_role(project_id) = 'owner');

alter table public.myc_items enable row level security;
drop policy if exists myc_items_read on public.myc_items;
create policy myc_items_read on public.myc_items for select to authenticated using (public.myc_role(project_id) is not null);
drop policy if exists myc_items_ins on public.myc_items;
create policy myc_items_ins on public.myc_items for insert to authenticated with check (public.myc_can_edit(project_id));
drop policy if exists myc_items_upd on public.myc_items;
create policy myc_items_upd on public.myc_items for update to authenticated using (public.myc_can_edit(project_id)) with check (public.myc_can_edit(project_id));

alter table public.myc_log enable row level security;
drop policy if exists myc_log_read on public.myc_log;
create policy myc_log_read on public.myc_log for select to authenticated using (public.myc_role(project_id) is not null);
drop policy if exists myc_log_ins on public.myc_log;
create policy myc_log_ins on public.myc_log for insert to authenticated with check (user_id = auth.uid() and public.myc_can_edit(project_id));

-- Unirse con un link: deja una solicitud que el dueño aprueba (ahí le entrega la llave cifrada)
create or replace function public.myc_request_join(t text) returns uuid
language plpgsql security definer set search_path = public as $$
declare inv public.myc_invites;
begin
  select * into inv from public.myc_invites where token = t and expires_at > now();
  if inv is null then raise exception 'La invitación no existe o venció'; end if;
  if exists (select 1 from public.myc_members where project_id = inv.project_id and user_id = auth.uid()) then return inv.project_id; end if;
  insert into public.myc_requests (project_id, user_id, role) values (inv.project_id, auth.uid(), inv.role)
    on conflict (project_id, user_id) do nothing;
  return inv.project_id;
end $$;
revoke all on function public.myc_request_join(text) from public;
grant execute on function public.myc_request_join(text) to authenticated;

-- Fotos y archivos cifrados (carpeta = id del proyecto)
insert into storage.buckets (id, name, public) values ('myc', 'myc', false) on conflict (id) do nothing;
drop policy if exists myc_files_read on storage.objects;
create policy myc_files_read on storage.objects for select to authenticated using (bucket_id = 'myc' and public.myc_role(((storage.foldername(name))[1])::uuid) is not null);
drop policy if exists myc_files_ins on storage.objects;
create policy myc_files_ins on storage.objects for insert to authenticated with check (bucket_id = 'myc' and public.myc_can_edit(((storage.foldername(name))[1])::uuid));
drop policy if exists myc_files_del on storage.objects;
create policy myc_files_del on storage.objects for delete to authenticated using (bucket_id = 'myc' and public.myc_can_edit(((storage.foldername(name))[1])::uuid));

-- Permisos para que la app pueda usar las tablas (las reglas RLS de arriba siguen decidiendo qué filas ve cada uno)
grant select, insert, update, delete on public.myc_keys, public.myc_projects, public.myc_members, public.myc_invites, public.myc_requests, public.myc_items, public.myc_log to authenticated;
grant usage on sequence public.myc_log_id_seq to authenticated;
grant execute on function public.myc_role(uuid), public.myc_can_edit(uuid), public.myc_knows(uuid) to authenticated;
