-- CGCh 2026: avisos push antes de cada charla de "Mi agenda" (sin cuenta).
-- Pegar completo en Supabase → SQL Editor → Run. Se puede volver a ejecutar.
-- Usa la tarea de cada minuto y la función quick-handler que ya existen (avisos de Deltask): no hay que desplegar nada nuevo.

-- Avisos pendientes de cada teléfono. Nadie puede leer esta tabla desde la app: solo la función cgch_sync escribe en ella.
create table if not exists public.cgch_pushes (
  id bigserial primary key,
  device uuid not null,
  endpoint text not null,
  p256dh text not null,
  auth text not null,
  send_at timestamptz not null,
  title text not null check (char_length(title) <= 80),
  body text not null default '' check (char_length(body) <= 200),
  tag text not null default 'cgch' check (char_length(tag) <= 40)
);
create index if not exists cgch_pushes_due_idx on public.cgch_pushes(send_at);
create index if not exists cgch_pushes_device_idx on public.cgch_pushes(device);
alter table public.cgch_pushes enable row level security;
revoke all on public.cgch_pushes from anon, authenticated;
revoke all on sequence public.cgch_pushes_id_seq from anon, authenticated;

-- El teléfono manda su lista completa de avisos; se reemplaza la anterior.
-- dev es un identificador aleatorio que solo conoce ese teléfono.
create or replace function public.cgch_sync(dev uuid, ep text, k text, a text, items jsonb)
returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if ep is null or ep !~ '^https://' or char_length(ep) > 600 or char_length(k) > 200 or char_length(a) > 100 then
    raise exception 'suscripción no válida';
  end if;
  if jsonb_typeof(items) <> 'array' or jsonb_array_length(items) > 300 then
    raise exception 'lista no válida';
  end if;
  delete from public.cgch_pushes where device = dev or endpoint = ep;
  insert into public.cgch_pushes (device, endpoint, p256dh, auth, send_at, title, body, tag)
    select dev, ep, k, a, (i->>'at')::timestamptz, left(coalesce(i->>'title', 'CGCh 2026'), 80), left(coalesce(i->>'body', ''), 200), left(coalesce(i->>'tag', 'cgch'), 40)
    from jsonb_array_elements(items) i
    where (i->>'at')::timestamptz > now() and (i->>'at')::timestamptz < timestamptz '2026-12-19 00:00-03';
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.cgch_sync(uuid, text, text, text, jsonb) from public;
grant execute on function public.cgch_sync(uuid, text, text, text, jsonb) to anon, authenticated;

-- La función de avisos programados ahora también entrega los del congreso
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
    ), cg as (
      delete from public.cgch_pushes c where c.send_at <= now() + interval '20 seconds' returning c.*
    )
    select s.endpoint, s.p256dh, s.auth, d.title, d.body, d.tag, s.id
      from due d join public.push_subscriptions s on s.user_id = d.user_id and s.app = d.app
      where d.send_at > now() - interval '30 minutes'
    union all
    select g.endpoint, g.p256dh, g.auth, g.title, g.body, g.tag, null::uuid
      from cg g where g.send_at > now() - interval '15 minutes';
end $$;
revoke all on function public.due_pushes(text) from public;
grant execute on function public.due_pushes(text) to anon, authenticated;

-- Tarea de cada minuto: ahora también se activa cuando hay avisos del congreso
select cron.unschedule(jobid) from cron.job where jobname = 'avisos-programados';
select cron.schedule('avisos-programados', '* * * * *', $cron$
  select net.http_post(
    url := 'https://vlkozhwajjfdrqrermzt.supabase.co/functions/v1/quick-handler',
    headers := jsonb_build_object('Content-Type', 'application/json', 'apikey', 'sb_publishable_GOLZZ8gigevPvxHzzG081g_oUQZpNnQ', 'Authorization', 'Bearer sb_publishable_GOLZZ8gigevPvxHzzG081g_oUQZpNnQ'),
    body := jsonb_build_object('type', 'cron', 'secret', (select secret from private.cron_secret where id = 1))
  ) where exists (select 1 from public.scheduled_pushes where send_at <= now() + interval '20 seconds')
       or exists (select 1 from public.cgch_pushes where send_at <= now() + interval '20 seconds');
$cron$);
