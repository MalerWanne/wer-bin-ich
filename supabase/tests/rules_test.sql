-- Prüft Regeln und Zugriffsschutz. Bricht beim ersten Fehler ab.
\set ON_ERROR_STOP on

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.com', '{"username":"Anna"}'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.com', '{"username":"anna"}'),
  ('00000000-0000-0000-0000-00000000000c', 'c@example.com', '{"username":"Cem"}');

create function pg_temp.login(p uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', coalesce(p::text, ''), false);
end $$;

create function pg_temp.fails(p_sql text, p_like text) returns void language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then
    if sqlerrm not like p_like then
      raise exception 'Falscher Fehler für [%]: %', p_sql, sqlerrm;
    end if;
    return;
  end;
  raise exception 'Kein Fehler für [%]', p_sql;
end $$;

do $$
declare
  a constant uuid := '00000000-0000-0000-0000-00000000000a';
  b constant uuid := '00000000-0000-0000-0000-00000000000b';
  c constant uuid := '00000000-0000-0000-0000-00000000000c';
  g public.games;
  g2 public.games;
  secret_a text;
  secret_b text;
  q text;
  ans boolean;
  n int;
begin
  -- Profile: doppelter Name (Groß/Klein) bekommt Ersatznamen
  assert (select username from profiles where id = a) = 'Anna';
  assert (select username from profiles where id = b) like 'Spieler%';
  assert not username_available('ANNA');
  assert username_available('Berta');
  assert not username_available('x');

  set role authenticated;

  -- nicht angemeldet
  perform pg_temp.login(null);
  perform pg_temp.fails($q$select create_game('tiere', false)$q$, 'Bitte melde dich an.');

  -- Name ändern
  perform pg_temp.login(b);
  perform pg_temp.fails($q$select set_username('Anna')$q$, '%schon vergeben%');
  perform pg_temp.fails($q$select set_username('a b')$q$, '%3 bis 20 Zeichen%');
  perform set_username('Berta');

  -- direkte Schreibzugriffe sind gesperrt
  perform pg_temp.fails($q$update profiles set wins = 99$q$, '%permission denied%');
  perform pg_temp.fails($q$insert into games (category) values ('tiere')$q$, '%permission denied%');
  perform pg_temp.fails($q$select * from game_secrets$q$, '%permission denied%');
  perform pg_temp.fails($q$select _finish_game(gen_random_uuid(), gen_random_uuid())$q$, '%permission denied%');
  perform pg_temp.fails($q$select _start_game(gen_random_uuid())$q$, '%permission denied%');

  -- private Partie mit Code
  perform pg_temp.login(a);
  perform pg_temp.fails($q$select create_game('gibtsnicht', true)$q$, '%Kategorie gibt es nicht%');
  g := create_game('tiere', true);
  assert g.status = 'waiting' and length(g.invite_code) = 6;
  assert (create_game('tiere', true)).id = g.id, 'offene Partie wird wiederverwendet';
  perform pg_temp.fails(format('select join_by_code(%L)', g.invite_code), '%eigener Code%');
  perform pg_temp.fails($q$select join_by_code('XXXXXX')$q$, '%Code gibt es nicht%');
  perform pg_temp.fails(format('select ask_question(%L, %L)', g.id, 'saeuger'), '%noch nicht begonnen%');

  perform pg_temp.login(b);
  g := join_by_code(lower(g.invite_code) || ' ');
  assert g.status = 'active' and g.turn = a and g.player2 = b;
  assert g.p1_figure is null and g.p2_figure is null, 'Figuren bleiben bis zum Ende geheim';

  -- Dritte sehen die Partie nicht
  perform pg_temp.login(c);
  select count(*) into n from games; assert n = 0;
  perform pg_temp.fails(format('select ask_question(%L, %L)', g.id, 'saeuger'), '%Partie gibt es nicht%');
  perform pg_temp.fails(format('select resign(%L)', g.id), '%Partie gibt es nicht%');

  reset role;
  select figure_id into secret_a from game_secrets where game_id = g.id and player_id = a;
  select figure_id into secret_b from game_secrets where game_id = g.id and player_id = b;
  assert secret_a <> secret_b;
  set role authenticated;

  -- Zugfolge
  perform pg_temp.login(b);
  perform pg_temp.fails(format('select ask_question(%L, %L)', g.id, 'saeuger'), 'Du bist nicht am Zug.');
  perform pg_temp.login(a);
  perform pg_temp.fails(format('select ask_question(%L, %L)', g.id, 'studium'), '%Frage gibt es nicht%');
  perform pg_temp.fails(format('select make_guess(%L, %L)', g.id, 'berufe-arzt'), '%Figur gibt es nicht%');
  ans := ask_question(g.id, 'saeuger');
  reset role;
  assert ans = (select 'saeuger' = any (yes) from figures where id = secret_a);
  set role authenticated;
  perform pg_temp.fails(format('select ask_question(%L, %L)', g.id, 'vogel'), 'Du bist nicht am Zug.');

  perform pg_temp.login(b);
  assert not make_guess(g.id, secret_a), 'falscher Tipp';
  perform pg_temp.login(a);
  perform pg_temp.fails(format('select ask_question(%L, %L)', g.id, 'saeuger'), '%schon gestellt%');
  select count(*) into n from moves where game_id = g.id; assert n = 2, 'beide sehen alle Züge';
  assert make_guess(g.id, secret_a), 'richtiger Tipp';

  select * into g from games where id = g.id;
  assert g.status = 'finished' and g.winner = a and g.turn is null;
  assert g.p1_figure = secret_a and g.p2_figure = secret_b, 'Auflösung am Ende';
  assert (select wins from profiles where id = a) = 1;
  assert (select losses from profiles where id = b) = 1;
  perform pg_temp.fails(format('select ask_question(%L, %L)', g.id, 'vogel'), '%schon vorbei%');

  -- Schnellspiel: A wartet, B stößt dazu, C eröffnet neu
  perform pg_temp.login(a);
  g := quick_match('berufe');
  assert g.status = 'waiting';
  assert (quick_match('berufe')).id = g.id, 'kein zweites Wartespiel';
  perform pg_temp.login(b);
  g2 := quick_match('berufe');
  assert g2.id = g.id and g2.status = 'active';
  perform pg_temp.login(c);
  g2 := quick_match('berufe');
  assert g2.id <> g.id and g2.status = 'waiting';
  perform resign(g2.id);
  select count(*) into n from games where id = g2.id; assert n = 0, 'Wartespiel wird beim Aufgeben gelöscht';

  -- Bot-Statistik
  perform record_bot_result(true);
  perform record_bot_result(false);
  assert (select wins from profiles where id = c) = 1 and (select losses from profiles where id = c) = 1;

  -- Konto löschen mitten in der Partie: Gegner gewinnt
  perform pg_temp.login(a);
  perform delete_account();
  reset role;
  assert not exists (select 1 from auth.users where id = a);
  assert not exists (select 1 from profiles where id = a);
  assert not exists (select 1 from moves where player_id = a);
  assert not exists (select 1 from game_secrets where player_id = a);
  select * into g from games where id = g.id;
  assert g.status = 'finished' and g.winner = b and g.player1 is null;
  assert (select wins from profiles where id = b) = 1;

  -- letzter Teilnehmer weg -> Partie verschwindet
  set role authenticated;
  perform pg_temp.login(b);
  perform delete_account();
  reset role;
  assert (select count(*) from games) = 0;
  assert (select count(*) from moves) = 0;

  raise notice 'ALLE REGELTESTS BESTANDEN';
end $$;
