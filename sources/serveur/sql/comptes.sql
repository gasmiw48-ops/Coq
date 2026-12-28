-- LES COMPTES DU JEU DU COQ
-- Tout passe par la fonction Supabase « coq-comptes » : aucune de ces tables ne se lit depuis un téléphone.
-- Le mot de passe n'est jamais écrit : on garde seulement son empreinte (PBKDF2, avec un sel différent pour chacun).

create table if not exists public.coq_comptes(
  id uuid primary key default gen_random_uuid(),
  cle text not null unique check (char_length(cle) between 2 and 20),
  nom text not null check (char_length(nom) between 2 and 16),
  mdp text not null check (char_length(mdp) between 40 and 300),
  coul text check (coul is null or coul ~ '^#[0-9A-Fa-f]{6}$'),
  photo text check (photo is null or char_length(photo)<300),
  canal text not null unique,
  chef boolean not null default false,
  ou text,
  vu timestamptz not null default now(),
  cree timestamptz not null default now()
);
comment on table public.coq_comptes is 'Les joueurs qui ont un compte. mdp : une empreinte, jamais le mot de passe. Seule la fonction coq-comptes y a accès.';

create table if not exists public.coq_sessions(
  h text primary key,
  compte uuid not null references public.coq_comptes(id) on delete cascade,
  cree timestamptz not null default now(),
  vu timestamptz not null default now()
);
create index if not exists coq_sessions_compte on public.coq_sessions(compte);
comment on table public.coq_sessions is 'Un téléphone connecté : l’empreinte de son jeton.';

create table if not exists public.coq_codes(
  h text primary key,
  genre text not null check (genre in ('mdp','chef')),
  compte uuid references public.coq_comptes(id) on delete cascade,
  fin timestamptz not null
);
create index if not exists coq_codes_compte on public.coq_codes(compte);
comment on table public.coq_codes is 'Codes à usage unique : nouveau mot de passe (donné par le chef), ou devenir chef.';

create table if not exists public.coq_freins(
  cle text primary key,
  n integer not null default 0,
  debut timestamptz not null default now()
);
comment on table public.coq_freins is 'Compte les essais, pour bloquer celui qui cherche un mot de passe au hasard.';

create table if not exists public.coq_resultats(
  partie text not null check (char_length(partie) between 4 and 40),
  compte uuid not null references public.coq_comptes(id) on delete cascade,
  mode text not null check (mode in ('c','l','f')),
  fin timestamptz not null default now(),
  nj smallint not null, place smallint not null,
  coq_ok smallint not null default 0, coq_ko smallint not null default 0,
  manches_g smallint not null default 0, manches smallint not null default 0,
  points integer not null default 0, exploits text not null default '',
  colles smallint not null default 0, rates smallint not null default 0,
  mini smallint, maxi smallint, xp integer not null default 0,
  primary key(partie,compte)
);
create index if not exists coq_resultats_compte on public.coq_resultats(compte,fin desc);
comment on table public.coq_resultats is 'Une ligne par joueur qui a un compte et par partie en ligne terminée.';

alter table public.coq_comptes enable row level security;
alter table public.coq_sessions enable row level security;
alter table public.coq_codes enable row level security;
alter table public.coq_freins enable row level security;
alter table public.coq_resultats enable row level security;
revoke all on public.coq_comptes,public.coq_sessions,public.coq_codes,public.coq_freins,public.coq_resultats from anon,authenticated;

-- ce que le propriétaire du compte reçoit (jamais l'empreinte du mot de passe)
create or replace function public.coq_c_moi(c public.coq_comptes) returns jsonb language sql stable set search_path='' as $$
  select jsonb_build_object('id',c.id,'nom',c.nom,'photo',c.photo,'coul',c.coul,'canal',c.canal,'chef',c.chef,'cree',c.cree,
    'xp',(select coalesce(sum(r.xp),0) from public.coq_resultats r where r.compte=c.id)) $$;

-- un essai de plus ; répond le nombre de secondes à attendre, 0 si c'est permis
create or replace function public.coq_c_frein(p_cle text,p_max int,p_secondes int) returns int language plpgsql set search_path='' as $$
declare r public.coq_freins;
begin
  delete from public.coq_freins where debut<now()-interval '1 day';
  insert into public.coq_freins as f(cle,n,debut) values(p_cle,1,now())
    on conflict(cle) do update set n=case when f.debut<now()-make_interval(secs=>p_secondes) then 1 else f.n+1 end,
                                   debut=case when f.debut<now()-make_interval(secs=>p_secondes) then now() else f.debut end
    returning * into r;
  if r.n<=p_max then return 0; end if;
  return greatest(1,ceil(extract(epoch from r.debut+make_interval(secs=>p_secondes)-now())))::int;
end $$;
create or replace function public.coq_c_frein_oter(p_cle text) returns void language sql set search_path='' as $$ delete from public.coq_freins where cle=p_cle $$;

-- un téléphone se connecte ; au plus douze à la fois, et un téléphone oublié six mois est déconnecté
create or replace function public.coq_c_session(p_compte uuid,p_h text) returns jsonb language plpgsql set search_path='' as $$
declare c public.coq_comptes;
begin
  delete from public.coq_sessions where vu<now()-interval '180 days';
  delete from public.coq_sessions where compte=p_compte and h in (select s.h from public.coq_sessions s where s.compte=p_compte order by s.vu desc offset 11);
  insert into public.coq_sessions(h,compte) values(p_h,p_compte);
  update public.coq_comptes set vu=now() where id=p_compte returning * into c;
  return public.coq_c_moi(c);
end $$;

create or replace function public.coq_c_creer(p_cle text,p_nom text,p_mdp text,p_coul text,p_canal text,p_h text) returns jsonb language plpgsql set search_path='' as $$
declare i uuid;
begin
  insert into public.coq_comptes(cle,nom,mdp,coul,canal) values(p_cle,p_nom,p_mdp,p_coul,p_canal) on conflict(cle) do nothing returning id into i;
  if i is null then return null; end if;
  return public.coq_c_session(i,p_h);
end $$;

-- pour vérifier un mot de passe : la seule fonction qui rend l'empreinte, au serveur du jeu seulement
create or replace function public.coq_c_lire(p_cle text) returns jsonb language sql stable set search_path='' as $$
  select jsonb_build_object('id',id,'nom',nom,'mdp',mdp) from public.coq_comptes where cle=p_cle $$;
create or replace function public.coq_c_lire_id(p_id uuid) returns jsonb language sql stable set search_path='' as $$
  select jsonb_build_object('id',id,'nom',nom,'mdp',mdp,'photo',photo,'chef',chef,'canal',canal) from public.coq_comptes where id=p_id $$;

-- qui est derrière ce jeton ; p_ou : où il est (null : on ne change rien, '' : nulle part)
create or replace function public.coq_c_qui(p_h text,p_ou text) returns jsonb language plpgsql set search_path='' as $$
declare i uuid; c public.coq_comptes;
begin
  update public.coq_sessions set vu=now() where h=p_h returning compte into i;
  if i is null then return null; end if;
  update public.coq_comptes set vu=now(), ou=case when p_ou is null then ou when p_ou='' then null else left(p_ou,8) end where id=i returning * into c;
  return public.coq_c_moi(c);
end $$;
create or replace function public.coq_c_sortir(p_h text) returns void language sql set search_path='' as $$ delete from public.coq_sessions where h=p_h $$;
create or replace function public.coq_c_sortir_tout(p_compte uuid,p_sauf text) returns void language sql set search_path='' as $$ delete from public.coq_sessions where compte=p_compte and h<>coalesce(p_sauf,'') $$;

-- changer son nom, sa couleur, sa photo ou son mot de passe ; répond faux si le nom est déjà pris
create or replace function public.coq_c_changer(p_id uuid,p jsonb) returns boolean language plpgsql set search_path='' as $$
begin
  update public.coq_comptes set
    cle=case when p?'cle' then p->>'cle' else cle end, nom=case when p?'nom' then p->>'nom' else nom end,
    coul=case when p?'coul' then p->>'coul' else coul end, photo=case when p?'photo' then p->>'photo' else photo end,
    mdp=case when p?'mdp' then p->>'mdp' else mdp end, chef=case when p?'chef' then (p->>'chef')::boolean else chef end
  where id=p_id;
  return found;
exception when unique_violation then return false;
end $$;
create or replace function public.coq_c_supprimer(p_id uuid) returns text language sql set search_path='' as $$ delete from public.coq_comptes where id=p_id returning coalesce(photo,'') $$;

create or replace function public.coq_c_code(p_h text,p_genre text,p_compte uuid,p_minutes int) returns void language plpgsql set search_path='' as $$
begin
  delete from public.coq_codes where fin<now() or (genre=p_genre and compte is not distinct from p_compte);
  insert into public.coq_codes(h,genre,compte,fin) values(p_h,p_genre,p_compte,now()+make_interval(mins=>p_minutes));
end $$;
create or replace function public.coq_c_code_prendre(p_h text,p_genre text,p_compte uuid) returns boolean language plpgsql set search_path='' as $$
begin
  delete from public.coq_codes where h=p_h and genre=p_genre and fin>now() and compte is not distinct from p_compte;
  return found;
end $$;

-- tout le monde : le nom, la photo, l'XP, et s'il est là en ce moment
create or replace function public.coq_c_liste() returns jsonb language sql stable set search_path='' as $$
  select coalesce(jsonb_agg(x order by x.la desc,x.vu desc),'[]'::jsonb) from (
    select c.id,c.nom,c.photo,c.coul,c.vu,c.vu>now()-interval '100 seconds' as la,case when c.vu>now()-interval '100 seconds' then c.ou end as ou,
      coalesce(sum(r.xp),0)::int as xp,count(r.partie)::int as parties,(count(*) filter (where r.place=1))::int as victoires
    from public.coq_comptes c left join public.coq_resultats r on r.compte=c.id group by c.id order by c.vu desc limit 200) x $$;

-- la fiche d'un joueur : ses totaux, contre qui il joue, ses dernières parties
create or replace function public.coq_c_fiche(p_id uuid) returns jsonb language sql stable set search_path='' as $$
  select jsonb_build_object('id',c.id,'nom',c.nom,'photo',c.photo,'coul',c.coul,'cree',c.cree,'la',c.vu>now()-interval '100 seconds','vu',c.vu,
    'stats',(select jsonb_build_object('parties',count(*),'victoires',count(*) filter (where place=1),'podiums',count(*) filter (where place<=2 and nj>2),
        'coqOk',coalesce(sum(coq_ok),0),'coqKo',coalesce(sum(coq_ko),0),'manches',coalesce(sum(manches),0),'manchesG',coalesce(sum(manches_g),0),'points',coalesce(sum(points),0),
        'colles',coalesce(sum(colles),0),'rates',coalesce(sum(rates),0),'mini',min(mini),'maxi',max(maxi),'xp',coalesce(sum(xp),0)) from public.coq_resultats where compte=c.id),
    'contre',(select coalesce(jsonb_agg(d),'[]'::jsonb) from (select o.id,o.nom,o.photo,o.coul,count(*)::int as parties,(count(*) filter (where a.place<b.place))::int as devant
        from public.coq_resultats a join public.coq_resultats b on b.partie=a.partie and b.compte<>a.compte join public.coq_comptes o on o.id=b.compte
        where a.compte=c.id group by o.id order by count(*) desc,o.nom limit 12) d),
    'dernieres',(select coalesce(jsonb_agg(d),'[]'::jsonb) from (select mode,fin,nj,place,coq_ok,coq_ko,manches,points,xp from public.coq_resultats where compte=c.id order by fin desc limit 8) d))
  from public.coq_comptes c where c.id=p_id $$;

-- une partie en ligne est finie : une ligne par compte. La même partie ne compte jamais deux fois
create or replace function public.coq_c_ranger(p jsonb) returns int language plpgsql set search_path='' as $$
declare n int;
begin
  insert into public.coq_resultats(partie,compte,mode,fin,nj,place,coq_ok,coq_ko,manches_g,manches,points,exploits,colles,rates,mini,maxi,xp)
    select x.partie,x.compte,x.mode,coalesce(x.fin,now()),x.nj,x.place,x.coq_ok,x.coq_ko,x.manches_g,x.manches,x.points,coalesce(x.exploits,''),x.colles,x.rates,x.mini,x.maxi,x.xp
    from jsonb_to_recordset(p) as x(partie text,compte uuid,mode text,fin timestamptz,nj int,place int,coq_ok int,coq_ko int,manches_g int,manches int,points int,exploits text,colles int,rates int,mini int,maxi int,xp int)
    where exists(select 1 from public.coq_comptes c where c.id=x.compte)
    on conflict do nothing;
  get diagnostics n=row_count; return n;
end $$;

-- ces fonctions n'obéissent qu'au serveur du jeu
do $$ declare f record; begin
  for f in select p.oid::regprocedure as s from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname like 'coq\_c\_%' loop
    execute format('revoke all on function %s from public,anon,authenticated',f.s); execute format('grant execute on function %s to service_role',f.s);
  end loop; end $$;

-- les photos de profil : un dossier public, des noms au hasard, petites images seulement (Supabase Storage)
do $$ begin if to_regclass('storage.buckets') is not null then
  insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('coq-photos','coq-photos',true,204800,array['image/jpeg','image/webp']) on conflict (id) do nothing;
end if; end $$;
