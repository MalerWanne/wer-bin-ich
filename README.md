# Wer bin ich?

Ratespiel für iPhone und Android (Expo, React Native, TypeScript) mit Supabase für Login und Online-Partien.

## Starten

```bash
npm install
cp .env.example .env   # Supabase-URL und Public-Key eintragen
npx expo start
```

Ohne `.env` läuft die App trotzdem: Partien gegen den Bot funktionieren, Anmeldung und Online-Partien nicht.

## Prüfen

```bash
npm test                       # Spielregeln, Bot, Spieldaten
npm run typecheck
npx expo lint
supabase/tests/run_local.sh    # Datenbank-Regeln gegen ein lokales Wegwerf-Postgres
```

## Datenbank

`supabase/migrations/0001_init.sql` (Tabellen, Row Level Security, Spielfunktionen) und danach
`0002_seed.sql` (Figuren und Fragen) im SQL-Editor des Supabase-Projekts ausführen.
`0002_seed.sql` wird mit `npm run seed` aus `src/game/data` erzeugt.

## Aufbau

- `src/game` – Spieldaten, Regeln, Bot (ohne UI, getestet)
- `src/app` – Screens (Expo Router)
- `src/lib` – Supabase-Client, Anmeldung, Server-Aufrufe
- `docs/superpowers` – Entwurf und Umsetzungsplan
