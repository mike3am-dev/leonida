-- Leonida · Soffiate della banda (3.1, idea di Fra Daniotti, 5/12): consigli lasciati alla banda su una missione, un'attività o un luogo.
-- Si incolla tutto nel SQL Editor di Supabase e si preme Run. Si può rilanciare: non rompe niente.
-- Serve che prima siano state lanciate community.sql (profili, leonida_nick) e admin-codice.sql / scatti-admin.sql (leonida_admin_ok).

create table if not exists public.soffiate (
  id uuid primary key default gen_random_uuid(),
  autore text not null,                    -- email (non esce mai dalle funzioni)
  oggetto text not null default '',        -- id della voce della guida (missione, attività, luogo…); '' = generale
  testo text not null,
  spoiler int not null default 0,          -- capitolo della voce: coperta per chi non ci è ancora arrivato
  rivela boolean not null default false,   -- l'autore dice che racconta la storia: coperta per tutti, si legge col tocco
  creato timestamptz not null default now()
);
create table if not exists public.soffiate_utile (
  soffiata uuid not null references public.soffiate(id) on delete cascade,
  chi text not null,
  quando timestamptz not null default now(),
  primary key (soffiata, chi)
);
alter table public.soffiate enable row level security;
alter table public.soffiate_utile enable row level security;
create index if not exists soffiate_creato on public.soffiate (creato desc);

create or replace function public.soffiata_nuova(p_email text, p_oggetto text, p_testo text, p_spoiler int, p_rivela boolean)
returns uuid language plpgsql security definer set search_path = public as $$
declare e text := lower(trim(p_email)); t text := trim(coalesce(p_testo, '')); nuovo uuid;
begin
  if not exists (select 1 from profili where email = e) then raise exception 'entra prima con la tua email'; end if;
  if length(t) < 3 then raise exception 'soffiata vuota'; end if;
  if coalesce(p_oggetto, '') !~ '^[a-z0-9:-]{0,80}$' then raise exception 'voce non valida'; end if;
  if (select count(*) from soffiate where autore = e and creato > now() - interval '1 day') >= 30 then raise exception 'troppe soffiate oggi'; end if;
  insert into soffiate(autore, oggetto, testo, spoiler, rivela)
  values (e, coalesce(p_oggetto, ''), left(t, 600), greatest(0, least(coalesce(p_spoiler, 0), 9)), coalesce(p_rivela, false))
  returning id into nuovo;
  return nuovo;
end $$;

create or replace function public.soffiate_lista(p_email text)
returns table(id uuid, nick text, oggetto text, testo text, spoiler int, rivela boolean, creato timestamptz, mio boolean, utili int, utile boolean, utili_settimana int)
language sql security definer set search_path = public stable as $$
  select s.id, leonida_nick(s.autore), s.oggetto, s.testo, s.spoiler, s.rivela, s.creato,
         s.autore = lower(trim(p_email)),
         (select count(*)::int from soffiate_utile u where u.soffiata = s.id),
         exists (select 1 from soffiate_utile u where u.soffiata = s.id and u.chi = lower(trim(p_email))),
         (select count(*)::int from soffiate_utile u where u.soffiata = s.id and u.quando > now() - interval '7 days')
  from soffiate s
  order by s.creato desc limit 500;
$$;

-- 👍 Utile: si mette e si toglie; la propria non si vota
create or replace function public.soffiata_utile(p_email text, p_id uuid)
returns boolean language plpgsql security definer set search_path = public as $$
declare e text := lower(trim(p_email));
begin
  if not exists (select 1 from profili where email = e) then raise exception 'entra prima con la tua email'; end if;
  if exists (select 1 from soffiate where id = p_id and autore = e) then return false; end if;
  if exists (select 1 from soffiate_utile where soffiata = p_id and chi = e) then
    delete from soffiate_utile where soffiata = p_id and chi = e; return false;
  end if;
  insert into soffiate_utile(soffiata, chi) values (p_id, e); return true;
end $$;

-- cancella: l'autore la sua, l'admin tutte (con il codice admin)
create or replace function public.soffiata_cancella(p_email text, p_id uuid, p_codice text default null)
returns void language plpgsql security definer set search_path = public as $$
declare e text := lower(trim(p_email)); a text;
begin
  select autore into a from soffiate where id = p_id;
  if not found then return; end if;
  if a <> e and not leonida_admin_ok(p_codice) then raise exception 'non puoi cancellare questa soffiata'; end if;
  delete from soffiate where id = p_id;
end $$;

do $$ declare f text; begin
  foreach f in array array['soffiata_nuova(text,text,text,int,boolean)', 'soffiate_lista(text)', 'soffiata_utile(text,uuid)', 'soffiata_cancella(text,uuid,text)'] loop
    execute format('revoke all on function public.%s from public', f);
    execute format('grant execute on function public.%s to anon', f);
  end loop;
end $$;
