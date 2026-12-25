create table if not exists public.coq_backup(
  cle text not null, jour date not null default current_date,
  donnees jsonb not null, maj timestamptz not null default now(),
  primary key(cle,jour));
alter table public.coq_backup enable row level security;
revoke all on public.coq_backup from anon, authenticated;
create or replace function public.coq_backup_ecrire(p_cle text, p_donnees jsonb)
returns int language plpgsql security definer set search_path=public as $$
begin
  if p_cle is null or length(p_cle)<16 or length(p_cle)>64 then raise exception 'cle invalide'; end if;
  if pg_column_size(p_donnees)>3000000 then raise exception 'trop gros'; end if;
  insert into coq_backup(cle,jour,donnees,maj) values(p_cle,current_date,p_donnees,now())
  on conflict(cle,jour) do update set donnees=excluded.donnees, maj=now();
  delete from coq_backup where cle=p_cle and jour<current_date-30;
  return 1;
end $$;
create or replace function public.coq_backup_liste(p_cle text)
returns table(jour date, maj timestamptz, joueurs int, parties int)
language sql security definer set search_path=public as $$
  select b.jour, b.maj, coalesce((b.donnees->>'joueurs')::int,0), coalesce((b.donnees->>'parties')::int,0)
  from coq_backup b where length(p_cle)>=16 and b.cle=p_cle order by b.jour desc limit 31 $$;
create or replace function public.coq_backup_lire(p_cle text, p_jour date)
returns jsonb language sql security definer set search_path=public as $$
  select donnees from coq_backup where length(p_cle)>=16 and cle=p_cle and jour=p_jour $$;
revoke all on function public.coq_backup_ecrire(text,jsonb), public.coq_backup_liste(text), public.coq_backup_lire(text,date) from public;
grant execute on function public.coq_backup_ecrire(text,jsonb), public.coq_backup_liste(text), public.coq_backup_lire(text,date) to anon, authenticated;
