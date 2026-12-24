-- Compte et séances : description des tables telles qu'elles existent sur le projet, relevée le 24/12/2026.
-- Elles ont été créées avant que le SQL soit gardé dans le dépôt : ce fichier sert de référence, il n'est pas à relancer.

-- Une ligne par compte. data = réglages (snapshot() dans js/compte.js) :
--   mat (matériel), excl (exercices exclus), eq, theme, level, prog (programme en cours), tro (trophées),
--   but (minutes par semaine), ts (date de chaque réglage : le plus récent l'emporte à la fusion)
create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Une ligne par séance faite. data = la séance (bilanSave dans js/historique.js) :
--   id, date, updated_at, theme, level, dur (secondes), ex (noms), keys (clés des exercices), effort, energie, gene, note.
--   Une séance supprimée reste avec deleted = true, pour que les autres appareils la retirent aussi.
create table public.seances (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  data jsonb not null,
  created_at timestamptz not null default now()
);
create index seances_user_date on public.seances using btree (user_id, created_at desc);

-- Chacun ne lit et ne modifie que ses propres lignes
alter table public.profiles enable row level security;
alter table public.seances enable row level security;

create policy "lecture de sa ligne" on public.profiles for select to authenticated using ((select auth.uid()) = user_id);
create policy "creation de sa ligne" on public.profiles for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "modification de sa ligne" on public.profiles for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "suppression de sa ligne" on public.profiles for delete to authenticated using ((select auth.uid()) = user_id);

create policy "seances lecture" on public.seances for select to authenticated using ((select auth.uid()) = user_id);
create policy "seances ajout" on public.seances for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "seances modification" on public.seances for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "seances suppression" on public.seances for delete to authenticated using ((select auth.uid()) = user_id);

-- « Supprimer mon compte » : efface l'utilisateur, ses lignes suivent (on delete cascade)
create or replace function public.delete_my_account()
returns void language sql security definer set search_path to ''
as $function$ delete from auth.users where id = auth.uid(); $function$;
