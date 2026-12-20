import type { CategoryId, Move } from '@/game/types';

import { supabase } from './supabase';

export interface GameRow {
  id: string;
  category: CategoryId;
  status: 'waiting' | 'active' | 'finished';
  is_private: boolean;
  invite_code: string | null;
  player1: string | null;
  player2: string | null;
  turn: string | null;
  winner: string | null;
  p1_figure: string | null;
  p2_figure: string | null;
  created_at: string;
  updated_at: string;
}

export interface MoveRow {
  id: number;
  game_id: string;
  player_id: string;
  kind: 'ask' | 'guess';
  question_id: string | null;
  figure_id: string | null;
  result: boolean;
}

export interface Profile {
  id: string;
  username: string;
  wins: number;
  losses: number;
}

const TRANSLATIONS: [RegExp, string][] = [
  [/invalid login credentials/i, 'E-Mail oder Passwort stimmt nicht.'],
  [/email not confirmed/i, 'Bitte bestätige zuerst deine E-Mail-Adresse. Der Link steht in der E-Mail, die wir dir geschickt haben.'],
  [/already registered|already been registered/i, 'Für diese E-Mail-Adresse gibt es schon ein Konto.'],
  [/password should be at least|weak.?password/i, 'Das Passwort ist zu kurz oder zu einfach. Nimm mindestens 8 Zeichen.'],
  [/valid email|invalid format|email address .* is invalid/i, 'Bitte gib eine gültige E-Mail-Adresse ein.'],
  [/rate limit|too many requests|only request this after/i, 'Zu viele Versuche. Bitte warte kurz und versuch es dann noch einmal.'],
  [/failed to fetch|network request failed|networkerror|load failed|timeout/i, 'Keine Verbindung zum Server. Prüf dein Internet und versuch es noch einmal.'],
  [/jwt|not authenticated|refresh token/i, 'Deine Anmeldung ist abgelaufen. Bitte melde dich neu an.'],
];

/** Macht aus jedem Fehler eine deutsche Meldung, die man anzeigen kann. */
export function errorText(error: unknown): string {
  const message =
    typeof error === 'string'
      ? error
      : error && typeof error === 'object' && 'message' in error
        ? String((error as { message: unknown }).message)
        : '';
  for (const [pattern, text] of TRANSLATIONS) if (pattern.test(message)) return text;
  // Meldungen aus unseren Datenbank-Funktionen sind schon deutsch.
  if (/[äöüß]|^(Du|Die|Diese|Dieser|Das|Bitte|Der) /.test(message)) return message;
  return 'Das hat nicht geklappt. Bitte versuch es noch einmal.';
}

async function rpc<T>(name: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(name, args);
  if (error) throw new Error(errorText(error));
  return data as T;
}

export const recordBotResult = (won: boolean) => rpc<void>('record_bot_result', { p_won: won });
export const createPrivateGame = (category: CategoryId) =>
  rpc<GameRow>('create_game', { p_category: category, p_private: true });
export const quickMatch = (category: CategoryId) => rpc<GameRow>('quick_match', { p_category: category });
export const joinByCode = (code: string) => rpc<GameRow>('join_by_code', { p_code: code });
export const askQuestion = (gameId: string, questionId: string) =>
  rpc<boolean>('ask_question', { p_game: gameId, p_question: questionId });
export const makeGuess = (gameId: string, figureId: string) =>
  rpc<boolean>('make_guess', { p_game: gameId, p_figure: figureId });
export const resignGame = (gameId: string) => rpc<void>('resign', { p_game: gameId });
export const setUsername = (name: string) => rpc<void>('set_username', { p_name: name });
export const usernameAvailable = (name: string) => rpc<boolean>('username_available', { p_name: name });
export const deleteAccount = () => rpc<void>('delete_account');

export async function fetchProfile(id: string): Promise<Profile | null> {
  const { data, error } = await supabase.from('profiles').select('id, username, wins, losses').eq('id', id).maybeSingle();
  if (error) throw new Error(errorText(error));
  return data;
}

export async function fetchUsernames(ids: string[]): Promise<Record<string, string>> {
  if (ids.length === 0) return {};
  const { data, error } = await supabase.from('profiles').select('id, username').in('id', ids);
  if (error) throw new Error(errorText(error));
  return Object.fromEntries((data ?? []).map((p) => [p.id, p.username]));
}

export async function fetchMyGames(): Promise<GameRow[]> {
  const { data, error } = await supabase.from('games').select('*').order('updated_at', { ascending: false }).limit(30);
  if (error) throw new Error(errorText(error));
  return (data ?? []) as GameRow[];
}

export async function fetchGame(id: string): Promise<GameRow | null> {
  const { data, error } = await supabase.from('games').select('*').eq('id', id).maybeSingle();
  if (error) throw new Error(errorText(error));
  return data as GameRow | null;
}

export async function fetchMoves(gameId: string): Promise<MoveRow[]> {
  const { data, error } = await supabase.from('moves').select('*').eq('game_id', gameId).order('id');
  if (error) throw new Error(errorText(error));
  return (data ?? []) as MoveRow[];
}

export function toMove(row: MoveRow): Move {
  return {
    kind: row.kind,
    questionId: row.question_id ?? undefined,
    figureId: row.figure_id ?? undefined,
    result: row.result,
  };
}
