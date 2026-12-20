-- Wer bin ich? – Schema, Row Level Security und Spielfunktionen.
-- Kann mehrfach ausgeführt werden.

-- ---------------------------------------------------------------- Tabellen

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null check (username ~ '^[A-Za-z0-9_äöüÄÖÜß]{3,20}$'),
  wins integer not null default 0,
  losses integer not null default 0,
  created_at timestamptz not null default now()
);
create unique index if not exists profiles_username_lower on public.profiles (lower(username));

create table if not exists public.figures (
  id text primary key,
  category text not null,
  yes text[] not null default '{}'
);

create table if not exists public.questions (
  category text not null,
  id text not null,
  primary key (category, id)
);

create table if not exists public.games (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  status text not null default 'waiting' check (status in ('waiting', 'active', 'finished')),
  is_private boolean not null default false,
  invite_code text unique,
  player1 uuid references public.profiles (id) on delete set null,
  player2 uuid references public.profiles (id) on delete set null,
  turn uuid,
  winner uuid,
  p1_figure text,
  p2_figure text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists games_player1 on public.games (player1);
create index if not exists games_player2 on public.games (player2);
create index if not exists games_waiting on public.games (category, created_at) where status = 'waiting';

-- Geheime Figuren: kein Client darf diese Tabelle lesen.
create table if not exists public.game_secrets (
  game_id uuid not null references public.games (id) on delete cascade,
  player_id uuid not null references public.profiles (id) on delete cascade,
  figure_id text not null references public.figures (id),
  primary key (game_id, player_id)
);

create table if not exists public.moves (
  id bigint generated always as identity primary key,
  game_id uuid not null references public.games (id) on delete cascade,
  player_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('ask', 'guess')),
  question_id text,
  figure_id text,
  result boolean not null,
  created_at timestamptz not null default now()
);
create index if not exists moves_game on public.moves (game_id, id);

-- ---------------------------------------------------- Row Level Security

alter table public.profiles enable row level security;
alter table public.figures enable row level security;
alter table public.questions enable row level security;
alter table public.games enable row level security;
alter table public.game_secrets enable row level security;
alter table public.moves enable row level security;

-- Clients schreiben nie direkt; alles läuft über die Funktionen unten.
revoke all on public.profiles, public.figures, public.questions, public.games, public.game_secrets, public.moves
  from anon, authenticated;
grant select on public.profiles, public.figures, public.questions, public.games, public.moves to authenticated;

drop policy if exists "profiles lesbar für Angemeldete" on public.profiles;
create policy "profiles lesbar für Angemeldete" on public.profiles
  for select to authenticated using (true);

drop policy if exists "figures lesbar für Angemeldete" on public.figures;
create policy "figures lesbar für Angemeldete" on public.figures
  for select to authenticated using (true);

drop policy if exists "questions lesbar für Angemeldete" on public.questions;
create policy "questions lesbar für Angemeldete" on public.questions
  for select to authenticated using (true);

drop policy if exists "games nur für Teilnehmer" on public.games;
create policy "games nur für Teilnehmer" on public.games
  for select to authenticated using ((select auth.uid()) in (player1, player2));

drop policy if exists "moves nur für Teilnehmer" on public.moves;
create policy "moves nur für Teilnehmer" on public.moves
  for select to authenticated using (
    exists (
      select 1 from public.games g
      where g.id = moves.game_id and (select auth.uid()) in (g.player1, g.player2)
    )
  );

-- game_secrets: bewusst keine Policy -> für Clients unsichtbar.

-- ------------------------------------------------------ Profil bei Anmeldung

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  wanted text := new.raw_user_meta_data ->> 'username';
begin
  if wanted is null
     or wanted !~ '^[A-Za-z0-9_äöüÄÖÜß]{3,20}$'
     or exists (select 1 from public.profiles where lower(username) = lower(wanted)) then
    wanted := 'Spieler' || substr(replace(new.id::text, '-', ''), 1, 8);
  end if;
  insert into public.profiles (id, username) values (new.id, wanted);
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------- Hilfsfunktionen

create or replace function public._uid()
returns uuid language plpgsql stable security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Bitte melde dich an.';
  end if;
  return uid;
end $$;

create or replace function public._check_category(p_category text)
returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.figures where category = p_category) then
    raise exception 'Diese Kategorie gibt es nicht.';
  end if;
end $$;

create or replace function public._start_game(p_game uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  g public.games;
  picked text[];
begin
  select * into g from public.games where id = p_game;
  select array_agg(id) into picked
  from (select id from public.figures where category = g.category order by random() limit 2) f;
  insert into public.game_secrets (game_id, player_id, figure_id)
  values (g.id, g.player1, picked[1]), (g.id, g.player2, picked[2]);
  update public.games
  set status = 'active', turn = g.player1, updated_at = now()
  where id = g.id;
end $$;

create or replace function public._finish_game(p_game uuid, p_winner uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  g public.games;
  loser uuid;
begin
  select * into g from public.games where id = p_game;
  loser := case when g.player1 = p_winner then g.player2 else g.player1 end;
  update public.games
  set status = 'finished',
      winner = p_winner,
      turn = null,
      p1_figure = (select figure_id from public.game_secrets where game_id = g.id and player_id = g.player1),
      p2_figure = (select figure_id from public.game_secrets where game_id = g.id and player_id = g.player2),
      updated_at = now()
  where id = g.id;
  update public.profiles set wins = wins + 1 where id = p_winner;
  update public.profiles set losses = losses + 1 where id = loser;
end $$;

-- --------------------------------------------------- Funktionen für Clients

create or replace function public.username_available(p_name text)
returns boolean language sql stable security definer set search_path = '' as $$
  select p_name ~ '^[A-Za-z0-9_äöüÄÖÜß]{3,20}$'
     and not exists (select 1 from public.profiles where lower(username) = lower(p_name));
$$;

create or replace function public.set_username(p_name text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := public._uid();
begin
  if p_name is null or p_name !~ '^[A-Za-z0-9_äöüÄÖÜß]{3,20}$' then
    raise exception 'Der Spielername braucht 3 bis 20 Zeichen: Buchstaben, Ziffern oder Unterstrich.';
  end if;
  if exists (select 1 from public.profiles where lower(username) = lower(p_name) and id <> uid) then
    raise exception 'Dieser Spielername ist schon vergeben.';
  end if;
  update public.profiles set username = p_name where id = uid;
end $$;

create or replace function public.record_bot_result(p_won boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := public._uid();
begin
  if p_won then
    update public.profiles set wins = wins + 1 where id = uid;
  else
    update public.profiles set losses = losses + 1 where id = uid;
  end if;
end $$;

create or replace function public.create_game(p_category text, p_private boolean)
returns public.games language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := public._uid();
  g public.games;
  code text;
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
begin
  perform public._check_category(p_category);

  -- Eine offene Partie derselben Art wird wiederverwendet statt gestapelt.
  select * into g from public.games
  where player1 = uid and status = 'waiting' and category = p_category and is_private = coalesce(p_private, false)
  limit 1;
  if found then
    return g;
  end if;

  if coalesce(p_private, false) then
    loop
      code := '';
      for i in 1..6 loop
        code := code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
      end loop;
      exit when not exists (select 1 from public.games where invite_code = code);
    end loop;
  end if;

  insert into public.games (category, is_private, invite_code, player1)
  values (p_category, coalesce(p_private, false), code, uid)
  returning * into g;
  return g;
end $$;

create or replace function public.quick_match(p_category text)
returns public.games language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := public._uid();
  g public.games;
begin
  perform public._check_category(p_category);

  select * into g from public.games
  where status = 'waiting' and not is_private and category = p_category
    and player1 is not null and player1 <> uid
  order by created_at
  limit 1
  for update skip locked;

  if found then
    update public.games set player2 = uid where id = g.id;
    perform public._start_game(g.id);
    select * into g from public.games where id = g.id;
    return g;
  end if;

  return public.create_game(p_category, false);
end $$;

create or replace function public.join_by_code(p_code text)
returns public.games language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := public._uid();
  g public.games;
begin
  select * into g from public.games
  where invite_code = upper(trim(coalesce(p_code, ''))) and status = 'waiting'
  for update;
  if not found then
    raise exception 'Diesen Code gibt es nicht oder die Partie läuft schon.';
  end if;
  if g.player1 = uid then
    raise exception 'Das ist dein eigener Code. Gib ihn der Person, gegen die du spielen willst.';
  end if;
  update public.games set player2 = uid where id = g.id;
  perform public._start_game(g.id);
  select * into g from public.games where id = g.id;
  return g;
end $$;

create or replace function public._my_active_game(p_game uuid, uid uuid)
returns public.games language plpgsql security definer set search_path = '' as $$
declare
  g public.games;
begin
  select * into g from public.games where id = p_game for update;
  if not found or uid not in (g.player1, g.player2) then
    raise exception 'Diese Partie gibt es nicht.';
  end if;
  if g.status = 'waiting' then
    raise exception 'Die Partie hat noch nicht begonnen.';
  end if;
  if g.status = 'finished' then
    raise exception 'Die Partie ist schon vorbei.';
  end if;
  if g.turn is distinct from uid then
    raise exception 'Du bist nicht am Zug.';
  end if;
  return g;
end $$;

create or replace function public.ask_question(p_game uuid, p_question text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := public._uid();
  g public.games := public._my_active_game(p_game, uid);
  answer boolean;
begin
  if not exists (select 1 from public.questions where category = g.category and id = p_question) then
    raise exception 'Diese Frage gibt es nicht.';
  end if;
  if exists (
    select 1 from public.moves
    where game_id = g.id and player_id = uid and kind = 'ask' and question_id = p_question
  ) then
    raise exception 'Diese Frage hast du schon gestellt.';
  end if;

  select p_question = any (f.yes) into answer
  from public.game_secrets s join public.figures f on f.id = s.figure_id
  where s.game_id = g.id and s.player_id = uid;

  insert into public.moves (game_id, player_id, kind, question_id, result)
  values (g.id, uid, 'ask', p_question, answer);
  update public.games
  set turn = case when g.player1 = uid then g.player2 else g.player1 end, updated_at = now()
  where id = g.id;
  return answer;
end $$;

create or replace function public.make_guess(p_game uuid, p_figure text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := public._uid();
  g public.games := public._my_active_game(p_game, uid);
  correct boolean;
begin
  if not exists (select 1 from public.figures where category = g.category and id = p_figure) then
    raise exception 'Diese Figur gibt es nicht.';
  end if;

  select s.figure_id = p_figure into correct
  from public.game_secrets s
  where s.game_id = g.id and s.player_id = uid;

  insert into public.moves (game_id, player_id, kind, figure_id, result)
  values (g.id, uid, 'guess', p_figure, correct);

  if correct then
    perform public._finish_game(g.id, uid);
  else
    update public.games
    set turn = case when g.player1 = uid then g.player2 else g.player1 end, updated_at = now()
    where id = g.id;
  end if;
  return correct;
end $$;

create or replace function public.resign(p_game uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := public._uid();
  g public.games;
begin
  select * into g from public.games where id = p_game for update;
  if not found or uid not in (g.player1, g.player2) then
    raise exception 'Diese Partie gibt es nicht.';
  end if;
  if g.status = 'waiting' then
    delete from public.games where id = g.id;
  elsif g.status = 'active' then
    perform public._finish_game(g.id, case when g.player1 = uid then g.player2 else g.player1 end);
  end if;
end $$;

-- Konto löschen: laufende Partien gehen an den Gegner, danach werden der Nutzer
-- und alle seine Daten entfernt (Profil, Züge und Geheimnisse per Fremdschlüssel).
create or replace function public.delete_account()
returns void language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := public._uid();
  g record;
begin
  for g in
    select id, player1, player2 from public.games
    where status = 'active' and uid in (player1, player2)
    for update
  loop
    perform public._finish_game(g.id, case when g.player1 = uid then g.player2 else g.player1 end);
  end loop;
  delete from public.games where status = 'waiting' and player1 = uid;
  delete from auth.users where id = uid;
  delete from public.games where player1 is null and player2 is null;
end $$;

-- ----------------------------------------------------------- Berechtigungen

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function
  public.set_username(text),
  public.record_bot_result(boolean),
  public.create_game(text, boolean),
  public.quick_match(text),
  public.join_by_code(text),
  public.ask_question(uuid, text),
  public.make_guess(uuid, text),
  public.resign(uuid),
  public.delete_account()
to authenticated;
grant execute on function public.username_available(text) to anon, authenticated;

-- ----------------------------------------------------------------- Realtime

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'games'
    ) then
      alter publication supabase_realtime add table public.games;
    end if;
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'moves'
    ) then
      alter publication supabase_realtime add table public.moves;
    end if;
  end if;
end $$;
