-- 1.20.0 : rappels de séance (Web Push). Appliqué sur le projet le 21/12/2026 avec l'accord de Thomas.
-- Les clés VAPID et le secret de la tâche sont dans le vault (rappels_vapid_public, rappels_vapid_prive, rappels_cron), jamais dans le dépôt.
create extension if not exists pg_cron;
create extension if not exists pg_net;

create table public.rappels (
  endpoint text primary key check (endpoint like 'https://%' and length(endpoint) < 1200),
  p256dh text not null check (length(p256dh) < 200),
  auth text not null check (length(auth) < 100),
  jours smallint[] not null default '{}',
  minute smallint not null check (minute between 0 and 1439),
  tz text not null default 'Europe/Paris' check (length(tz) < 64),
  actif boolean not null default true,
  fait_le date,
  envoye_le date,
  cree_le timestamptz not null default now(),
  maj_le timestamptz not null default now()
);
alter table public.rappels enable row level security;   -- aucune policy : seules les fonctions (service role) y accèdent
revoke all on public.rappels from anon, authenticated;
grant select, insert, update, delete on public.rappels to service_role;

create or replace function public.rappels_config()
returns table(nom text, valeur text)
language sql security definer set search_path = ''
as $$ select name::text, decrypted_secret::text from vault.decrypted_secrets where name in ('rappels_vapid_public','rappels_vapid_prive','rappels_cron') $$;
revoke all on function public.rappels_config() from public, anon, authenticated;
grant execute on function public.rappels_config() to service_role;

-- Toutes les 15 minutes : la fonction envoi-rappels envoie les rappels dus
select cron.schedule('rappels-seances', '*/15 * * * *', $$ select net.http_post(
  url := 'https://hixtbrwowdwakgfgfudy.supabase.co/functions/v1/envoi-rappels',
  headers := jsonb_build_object('Content-Type','application/json','x-cle',(select decrypted_secret from vault.decrypted_secrets where name='rappels_cron')),
  body := '{}'::jsonb, timeout_milliseconds := 20000) $$);
