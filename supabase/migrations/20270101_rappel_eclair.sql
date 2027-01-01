-- 1.48.0 : rappel de l'éclair du jour, dans la même ligne que les rappels de séance (une ligne par appareil).
-- eclair_ignores compte les rappels restés sans éclair depuis le dernier pris : à cinq, l'envoi s'arrête de lui-même.
alter table public.rappels
  add column if not exists eclair_actif boolean not null default false,
  add column if not exists eclair_minute smallint not null default 1140 check (eclair_minute between 0 and 1439),
  add column if not exists eclair_pris_le date,
  add column if not exists eclair_envoye_le date,
  add column if not exists eclair_ignores smallint not null default 0;
