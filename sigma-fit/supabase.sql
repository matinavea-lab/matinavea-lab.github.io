-- Sigma Fit: esquema del servidor (mismo proyecto de Supabase que Phinance).
-- Pegar completo en Supabase → SQL Editor → Run. Se puede volver a ejecutar sin perder datos.

-- ---------- Respaldo personal cifrado, uno por app ----------
create table if not exists public.app_backups (
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  app text not null check (app in ('sigma-fit')),
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, app)
);
alter table public.app_backups enable row level security;
drop policy if exists app_backups_own on public.app_backups;
create policy app_backups_own on public.app_backups for all using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.app_backups from anon;
grant select, insert, update, delete on public.app_backups to authenticated;

-- ---------- Perfiles públicos (comunidad) ----------
create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade default auth.uid(),
  username text not null unique check (username ~ '^[a-z0-9._]{3,20}$'),
  display_name text not null default '' check (char_length(display_name) <= 40),
  bio text not null default '' check (char_length(bio) <= 160),
  show_stats boolean not null default true,
  stats jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles for select to authenticated using (true);
drop policy if exists profiles_write on public.profiles;
create policy profiles_write on public.profiles for insert with check (user_id = auth.uid());
drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists profiles_delete on public.profiles;
create policy profiles_delete on public.profiles for delete using (user_id = auth.uid());
revoke all on public.profiles from anon;
grant select, insert, update, delete on public.profiles to authenticated;

-- ---------- Seguir personas ----------
create table if not exists public.follows (
  follower uuid not null references public.profiles(user_id) on delete cascade default auth.uid(),
  followee uuid not null references public.profiles(user_id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower, followee),
  check (follower <> followee)
);
create index if not exists follows_followee_idx on public.follows(followee);
alter table public.follows enable row level security;
drop policy if exists follows_read on public.follows;
create policy follows_read on public.follows for select to authenticated using (true);
drop policy if exists follows_insert on public.follows;
create policy follows_insert on public.follows for insert with check (follower = auth.uid());
drop policy if exists follows_delete on public.follows;
create policy follows_delete on public.follows for delete using (follower = auth.uid());
revoke all on public.follows from anon;
grant select, insert, delete on public.follows to authenticated;

-- ---------- Rutinas publicadas ----------
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(user_id) on delete cascade default auth.uid(),
  title text not null check (char_length(title) between 1 and 60),
  body text not null default '' check (char_length(body) <= 500),
  routine jsonb not null,
  copies int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists posts_user_idx on public.posts(user_id, created_at desc);
alter table public.posts enable row level security;
drop policy if exists posts_read on public.posts;
create policy posts_read on public.posts for select to authenticated using (true);
drop policy if exists posts_insert on public.posts;
create policy posts_insert on public.posts for insert with check (user_id = auth.uid());
drop policy if exists posts_update on public.posts;
create policy posts_update on public.posts for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists posts_delete on public.posts;
create policy posts_delete on public.posts for delete using (user_id = auth.uid());
revoke all on public.posts from anon;
grant select, insert, update, delete on public.posts to authenticated;

create table if not exists public.post_likes (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(user_id) on delete cascade default auth.uid(),
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);
alter table public.post_likes enable row level security;
drop policy if exists likes_read on public.post_likes;
create policy likes_read on public.post_likes for select to authenticated using (true);
drop policy if exists likes_insert on public.post_likes;
create policy likes_insert on public.post_likes for insert with check (user_id = auth.uid());
drop policy if exists likes_delete on public.post_likes;
create policy likes_delete on public.post_likes for delete using (user_id = auth.uid());
revoke all on public.post_likes from anon;
grant select, insert, delete on public.post_likes to authenticated;

create table if not exists public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(user_id) on delete cascade default auth.uid(),
  body text not null check (char_length(body) between 1 and 300),
  created_at timestamptz not null default now()
);
create index if not exists comments_post_idx on public.post_comments(post_id, created_at);
alter table public.post_comments enable row level security;
drop policy if exists comments_read on public.post_comments;
create policy comments_read on public.post_comments for select to authenticated using (true);
drop policy if exists comments_insert on public.post_comments;
create policy comments_insert on public.post_comments for insert with check (user_id = auth.uid());
drop policy if exists comments_delete on public.post_comments;
-- borra quien escribió el comentario o el dueño de la rutina
create policy comments_delete on public.post_comments for delete using (
  user_id = auth.uid() or exists (select 1 from public.posts p where p.id = post_id and p.user_id = auth.uid()));
revoke all on public.post_comments from anon;
grant select, insert, delete on public.post_comments to authenticated;

-- Contar cuántas veces copiaron una rutina (sin dar permiso para editar la publicación)
create or replace function public.count_copy(pid uuid)
returns void language sql security definer set search_path = public as $$
  update public.posts set copies = copies + 1 where id = pid and user_id <> auth.uid();
$$;
revoke all on function public.count_copy(uuid) from public, anon;
grant execute on function public.count_copy(uuid) to authenticated;

-- ---------- Avisos push de la comunidad ----------
-- Usa la tabla push_subscriptions de Phinance, marcando cada teléfono con su app.
alter table public.push_subscriptions add column if not exists app text not null default 'delta';

-- Teléfonos (de Sigma Fit) a los que avisar, solo si quien llama de verdad hizo la acción:
-- follow: te siguió · like: le dio me gusta a tu rutina · comment: comentó tu rutina · copy: copió tu rutina
create or replace function public.social_targets(target uuid, kind text, ref uuid)
returns table (sub_id uuid, endpoint text, p256dh text, auth_key text)
language sql stable security definer set search_path = public as $$
  select s.id, s.endpoint, s.p256dh, s.auth
  from public.push_subscriptions s
  where s.user_id = target and s.app = 'sigma' and target <> auth.uid()
    and case kind
      when 'follow' then exists (select 1 from public.follows f where f.follower = auth.uid() and f.followee = target)
      when 'like' then exists (select 1 from public.post_likes l join public.posts p on p.id = l.post_id where l.user_id = auth.uid() and p.id = ref and p.user_id = target)
      when 'comment' then exists (select 1 from public.post_comments c join public.posts p on p.id = c.post_id where c.user_id = auth.uid() and p.id = ref and p.user_id = target)
      when 'copy' then exists (select 1 from public.posts p where p.id = ref and p.user_id = target)
      else false end;
$$;
revoke all on function public.social_targets(uuid, text, uuid) from public, anon;
grant execute on function public.social_targets(uuid, text, uuid) to authenticated;

-- Opiniones: Sigma Fit también puede recibir reseñas
alter table public.app_reviews drop constraint if exists app_reviews_app_check;
alter table public.app_reviews add constraint app_reviews_app_check check (app in ('delta-finance', 'phi-tasks', 'sigma-fit', 'thinmap'));

-- Foto de perfil (pequeña, en formato de texto) visible en la comunidad
alter table public.profiles add column if not exists avatar text check (avatar is null or char_length(avatar) <= 60000);

-- Sigma Fit: códigos de traspaso a la dirección nueva (se puede correr más de una vez)
-- Guarda datos CIFRADOS en el teléfono; la llave nunca llega al servidor. Vencen a los 7 días.
create table if not exists public.sigma_transfer (
  id text primary key check (length(id) = 16),
  body text not null check (length(body) < 8000000),
  created_at timestamptz not null default now()
);
alter table public.sigma_transfer enable row level security;
revoke all on public.sigma_transfer from anon, authenticated;

create or replace function public.sigma_transfer_put(tid text, tbody text) returns void
language plpgsql security definer set search_path = public as $$
begin
  delete from sigma_transfer where created_at < now() - interval '7 days';
  insert into sigma_transfer(id, body) values (tid, tbody);
end $$;

create or replace function public.sigma_transfer_get(tid text) returns text
language sql security definer set search_path = public as $$
  select body from sigma_transfer where id = tid and created_at > now() - interval '7 days';
$$;

revoke all on function public.sigma_transfer_put(text, text) from public;
revoke all on function public.sigma_transfer_get(text) from public;
grant execute on function public.sigma_transfer_put(text, text) to anon, authenticated;
grant execute on function public.sigma_transfer_get(text) to anon, authenticated;

-- Sigma Fit: sugerencias de ejercicios que faltan (se puede correr más de una vez)
create table if not exists public.sigma_suggestions (
  id bigint generated always as identity primary key,
  name text not null check (length(name) between 3 and 80),
  muscle text not null default '' check (length(muscle) <= 20),
  note text not null default '' check (length(note) <= 300),
  user_id uuid,
  created_at timestamptz not null default now()
);
alter table public.sigma_suggestions enable row level security;
revoke all on public.sigma_suggestions from anon, authenticated;

-- quiénes reciben el aviso (tú). Ver el paso 2 abajo.
create table if not exists public.sigma_admins (user_id uuid primary key);
alter table public.sigma_admins enable row level security;
revoke all on public.sigma_admins from anon, authenticated;

create or replace function public.sigma_suggest(sname text, smuscle text, snote text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from sigma_suggestions where created_at > now() - interval '1 day') >= 100 then
    raise exception 'Demasiadas sugerencias por hoy, intenta mañana';
  end if;
  insert into sigma_suggestions(name, muscle, note, user_id) values (left(trim(sname), 80), left(coalesce(smuscle, ''), 20), left(coalesce(snote, ''), 300), auth.uid());
  insert into scheduled_pushes(user_id, app, send_at, title, body, tag)
    select a.user_id, 'sigma', now(), 'Sugerencia de ejercicio', left('“' || trim(sname) || '”' || case when coalesce(smuscle, '') <> '' then ' · ' || smuscle else '' end, 200), 'sigma-sug'
    from sigma_admins a;
end $$;
revoke all on function public.sigma_suggest(text, text, text) from public;
grant execute on function public.sigma_suggest(text, text, text) to anon, authenticated;

-- PASO 2 (solo una vez): agrégate como administrador. Cambia el correo por el tuyo y corre esta línea:
-- insert into public.sigma_admins select id from auth.users where email = 'TU_CORREO@ejemplo.com' on conflict do nothing;
