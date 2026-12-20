# Wer bin ich? Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ratespiel „Wer bin ich?" für iOS und Android, gegen Bot (lokal) oder Mensch (online über Supabase), store-tauglich.

**Architecture:** Reine TypeScript-Spiellogik (`src/game`) mit Tests; Bot-Partien laufen komplett auf dem Gerät. Online-Partien laufen über Postgres-Funktionen (security definer) in Supabase, die Regeln prüfen; geheime Figuren liegen in einer Tabelle ohne Client-Zugriff. Ein gemeinsames `GameBoard` zeigt beide Partiearten.

**Tech Stack:** Expo (aktuelles SDK), expo-router, TypeScript, Jest (jest-expo), @supabase/supabase-js, AsyncStorage, EAS.

**Spec:** `docs/superpowers/specs/2026-12-20-wer-bin-ich-design.md`

## Global Constraints
- Sprache der App: Deutsch. Keine lebenden Prominenten, keine geschützten Charaktere.
- Keine kostenpflichtigen Dienste ohne Rückfrage. Keine KI, kein Chat, keine Käufe, keine Werbung.
- `.env` nie ins Git. Nur `EXPO_PUBLIC_SUPABASE_URL` und `EXPO_PUBLIC_SUPABASE_KEY` (Public-Key) im Client.
- Row Level Security auf jeder Tabelle. Kein Client darf `game_secrets` lesen.
- Je Kategorie ca. 20 Figuren, 14–18 Fragen; jede Figur durch ihre Antworten eindeutig.

## Review Focus
1. Doppeltipp / Zug, wenn man nicht dran ist → Server lehnt ab, App zeigt Meldung, kein kaputter Zustand (Task 5 SQL-Prüfungen, Task 7 Fehleranzeige).
2. Netzwerkfehler während eines Zugs → Fehlermeldung, erneut versuchen möglich (Task 7).
3. Registrierung mit vergebenem Spielernamen oder unbestätigter E-Mail → verständliche Meldung (Task 6).
4. Gegner löscht Konto mitten in der Partie → Partie endet, Gegner gewinnt, App stürzt bei fehlendem Profil nicht ab (Task 5 `delete_account`, Task 7).
5. Eigener Einladungscode eingeben / unbekannter Code → Meldung statt Partie gegen sich selbst (Task 5 `join_by_code`).

---

## Dateien
- `src/game/types.ts` – Typen. `src/game/data/{tiere,berufe,maerchen,historie}.ts`, `src/game/data/index.ts` – Inhalte.
- `src/game/engine.ts` – Antworten, Kandidaten, lokaler Partiezustand. `src/game/bot.ts` – Botzüge.
- `scripts/gen-seed.ts` → `supabase/migrations/0002_seed.sql`; `supabase/migrations/0001_init.sql` – Schema, RLS, Funktionen.
- `src/lib/supabase.ts`, `src/lib/auth.tsx`, `src/lib/api.ts` – Client, Sitzung, RPC-Aufrufe.
- `src/components/GameBoard.tsx` + kleine UI-Bausteine, `src/theme.ts`.
- `app/_layout.tsx`, `app/(auth)/{login,register}.tsx`, `app/(app)/{index,bot,online,profile}.tsx`, `app/(app)/game/[id].tsx`.

### Task 1: Projekt anlegen
- [ ] Expo-Projekt (TypeScript, expo-router) im Repo-Wurzelordner anlegen, Jest mit `jest-expo` einrichten, `.gitignore` enthält `.env*` (außer `.env.example`).
- [ ] `npx tsc --noEmit` und `npm test` laufen grün. Commit.

### Task 2: Spieldaten und Regeln
**Produces:**
```ts
type CategoryId = 'tiere' | 'berufe' | 'maerchen' | 'historie';
interface Question { id: string; text: string }
interface Figure { id: string; name: string; emoji: string; yes: string[] } // Frage-IDs mit Antwort „Ja"
interface Category { id: CategoryId; name: string; emoji: string; questions: Question[]; figures: Figure[] }
const CATEGORIES: Record<CategoryId, Category>;
interface Move { kind: 'ask' | 'guess'; questionId?: string; figureId?: string; result: boolean }
function answer(figure: Figure, questionId: string): boolean;
function candidates(category: Category, moves: Move[]): Figure[]; // Figuren, die zu allen bisherigen Antworten/Fehltipps passen
```
- [ ] Tests zuerst: jede Figur-ID global eindeutig; jedes `yes` verweist auf existierende Fragen; keine zwei Figuren einer Kategorie mit gleichem `yes`-Satz; 18–22 Figuren und 14–18 Fragen je Kategorie; `candidates` schließt nach Antworten und Fehltipps korrekt aus.
- [ ] Daten und Funktionen schreiben, Tests grün. Commit.

### Task 3: Lokale Partie und Bot
**Produces:**
```ts
type Difficulty = 'leicht' | 'mittel' | 'schwer';
type Side = 'me' | 'bot';
interface LocalGame { categoryId: CategoryId; difficulty: Difficulty; figures: Record<Side, string>; moves: Record<Side, Move[]>; turn: Side; winner: Side | null }
function newLocalGame(categoryId: CategoryId, difficulty: Difficulty, rng?: () => number): LocalGame;
function ask(game: LocalGame, side: Side, questionId: string): LocalGame;   // wirft bei falschem Zug/Wiederholung
function guess(game: LocalGame, side: Side, figureId: string): LocalGame;
function botMove(game: LocalGame, rng?: () => number): LocalGame;
```
Bot: tippt, sobald genau 1 Kandidat übrig ist. `schwer` wählt die Frage, die die Kandidaten am gleichmäßigsten teilt; `mittel` wählt zufällig unter Fragen, die überhaupt etwas ausschließen; `leicht` wählt zufällig unter allen ungestellten Fragen.
- [ ] Tests: beide Figuren verschieden; Zug wechselt; Wiederholung und falsche Seite werfen; richtiger Tipp setzt `winner`; jeder Bot beendet eine Solo-Simulation in endlich vielen Zügen, `schwer` im Schnitt in weniger Zügen als `leicht` (fester Seed).
- [ ] Implementieren, grün. Commit.

### Task 4: Oberfläche und Bot-Partie
`GameBoard`-Props: `category`, `myMoves`, `theirMoves`, `myTurn`, `opponentName`, `result: null | { won: boolean; myFigure: Figure; theirFigure?: Figure }`, `busy`, `onAsk(questionId)`, `onGuess(figureId)`, `onResign()`.
- [ ] Theme, Startseite (Bot / Online / Profil), Bot-Auswahl (Kategorie, Stufe), Bot-Partie mit `GameBoard`; Bot zieht mit kurzer Verzögerung.
- [ ] Im Browser (Expo Web) eine komplette Bot-Partie durchspielen. Commit.

### Task 5: Supabase-Schema
Tabellen: `profiles(id, username unique, wins, losses)`, `figures(id, category, yes text[])`, `questions(category, id)`, `games(id, category, status waiting|active|finished, is_private, invite_code, player1, player2, turn, winner, p1_figure, p2_figure, created_at, updated_at)`, `game_secrets(game_id, player_id, figure_id)`, `moves(id, game_id, player_id, kind, question_id, figure_id, result, created_at)`.
RLS: `profiles`, `figures`, `questions` lesbar für angemeldete Nutzer; `games` und `moves` nur für Teilnehmer lesbar; `game_secrets` ohne Policy; keine Schreib-Policies.
Funktionen (nur für `authenticated` ausführbar): `create_game(p_category, p_private) → games`, `join_by_code(p_code) → games`, `quick_match(p_category) → games`, `ask_question(p_game, p_question) → boolean`, `make_guess(p_game, p_figure) → boolean`, `resign(p_game)`, `record_bot_result(p_won)`, `set_username(p_name)`, `delete_account()`. Trigger legt Profil bei Registrierung an (Spielername aus Metadaten). `p1_figure/p2_figure` werden erst beim Ende gefüllt. `games` und `moves` in Realtime-Publikation.
- [ ] `0001_init.sql` schreiben; `scripts/gen-seed.ts` erzeugt `0002_seed.sql` aus `CATEGORIES`.
- [ ] SQL lokal gegen ein Postgres prüfen, falls verfügbar (Regeln aus Review Focus 1, 4, 5 als SQL-Testskript). Commit.

### Task 6: Login und Profil
- [ ] Supabase-Client mit AsyncStorage-Sitzung, `AuthProvider`, Weiterleitung nach Login-Status; Login, Registrierung (E-Mail, Passwort, Spielername), Profil (Name ändern, Statistik, Abmelden). Deutsche Fehlermeldungen. Bot-Ergebnisse per `record_bot_result`. Commit.

### Task 7: Online-Partie
- [ ] Lobby: Schnellspiel je Kategorie, private Partie mit Code, Code eingeben, Liste eigener Partien. Partie-Screen lädt `games` + `moves`, abonniert Realtime, nutzt `GameBoard`; Serverfehler als Meldung. Commit.

### Task 8: Store-Vorprüfung
- [ ] Datenschutzerklärung (öffentliche URL + Link in Login und Profil), „Konto löschen" mit Bestätigung, Demo-Konto. Liste bestanden/offen/Blocker.

### Task 9: EAS
- [ ] `eas build:configure`, Builds, `eas submit` – jeweils erst nach Rückfrage zu Zugangsdaten.
