-- Leonida · Scatti: l'admin segna la foto di chiunque come spoiler (1-5 = capitolo, 9 = per tutti) o toglie la sfocatura (0).
-- Si incolla tutto nel SQL Editor di Supabase e si preme Run. Si può rilanciare: non rompe niente.
-- (È lo stesso pezzo che sta in scatti-admin.sql: qui da solo, perché il resto è già attivo.)
create or replace function public.scatto_copri(p_email text, p_id uuid, p_spoiler int, p_codice text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not leonida_admin_ok(p_codice) then raise exception 'serve il codice admin'; end if;
  update scatti set spoiler = greatest(0, least(coalesce(p_spoiler, 0), 9)) where id = p_id;
end $$;
revoke all on function public.scatto_copri(text, uuid, int, text) from public;
grant execute on function public.scatto_copri(text, uuid, int, text) to anon;
