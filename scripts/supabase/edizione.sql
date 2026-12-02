-- Leonida · 2/12: la Banda vede anche l'edizione del gioco di ognuno (riga grigia: «✦ Ultimate», «GTA+»).
-- Si incolla nel SQL Editor di Supabase e si preme Run. Si può rilanciare: non rompe niente.
create or replace function public.banda(p_email text)
returns table(nick text, sei_tu boolean, aggiornato timestamptz, progressi jsonb)
language sql security definer set search_path = public as $$
  select
    coalesce(nullif(trim(p.dati->'state'->'settings'->>'nick'), ''), 'Giocatore ' || upper(left(md5(p.email), 4))),
    p.email = lower(trim(p_email)),
    p.aggiornato,
    jsonb_build_object(
      'missions',     coalesce(p.dati->'state'->'missions', '{}'::jsonb),
      'collectibles', coalesce(p.dati->'state'->'collectibles', '{}'::jsonb),
      'trophies',     coalesce(p.dati->'state'->'trophies', '{}'::jsonb),
      'activities',   coalesce(p.dati->'state'->'activities', '{}'::jsonb),
      'checks',       coalesce(p.dati->'state'->'checks', '{}'::jsonb),
      'counters',     coalesce(p.dati->'state'->'counters', '{}'::jsonb),
      'owned',        coalesce(p.dati->'state'->'owned', '{}'::jsonb),
      'myVehicles',   coalesce(p.dati->'state'->'myVehicles', '{}'::jsonb),
      'discovered',   coalesce(p.dati->'state'->'discovered', '{}'::jsonb),
      'playHours',    coalesce(p.dati->'state'->'playHours', '0'::jsonb),
      'crime',        coalesce(p.dati->'state'->>'crime', ''),
      'edition',      coalesce(p.dati->'state'->'edition', '{}'::jsonb))
  from profili p
  where coalesce(p.dati->'state'->'settings'->>'banda', 'true') <> 'false'
  order by p.aggiornato desc
  limit 200;
$$;
revoke all on function public.banda(text) from public;
grant execute on function public.banda(text) to anon;
