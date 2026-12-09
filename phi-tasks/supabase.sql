-- Phi Tasks: cuenta, respaldo cifrado y avisos programados del pomodoro.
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
