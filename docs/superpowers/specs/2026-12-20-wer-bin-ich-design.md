# Wer bin ich? – Entwurf

## Wozu
Das Partyspiel „Wer bin ich?" als App für iPhone und Android: Man bekommt eine geheime Figur,
stellt Ja/Nein-Fragen und errät, wer man ist – gegen einen Bot oder online gegen einen Menschen.
Ziel ist eine App, die die Prüfung in App Store und Play Store besteht.

## Ziele
- Partie gegen Bot (leicht, mittel, schwer), ohne Internet-Gegner spielbar.
- Partie gegen Spieler: zufälliger Gegner oder Freund per Einladungscode; Züge zeitversetzt möglich.
- Kategorien: Tiere, Berufe, Märchenfiguren, historische Personen.
- Login mit E-Mail und Passwort, Profil mit Spielername, Statistik (Siege/Niederlagen).
- Datenschutzerklärung verlinkt, Konto löschen in der App, Demo-Konto für Prüfer.
- Sprache: Deutsch.

## Nicht-Ziele
- Frei eingetippte Fragen, KI im Hintergrund, Chat, Käufe, Werbung, Push-Nachrichten.
- Lebende Prominente und geschützte Charaktere.

## Darf nicht passieren
- Ein Spieler kann seine eigene geheime Figur aus der Datenbank auslesen.
- Laufende Kosten ohne Zustimmung.

## Spielregeln
- Jeder Spieler bekommt eine zufällige Figur aus der gewählten Kategorie (beide verschieden).
- Abwechselnd ein Zug: eine Frage aus der Liste stellen (Antwort Ja/Nein kommt sofort) oder einen Tipp abgeben.
- Jede Frage ist pro Spieler nur einmal stellbar. Falscher Tipp: Zug vorbei.
- Wer seine Figur zuerst richtig tippt, gewinnt. Aufgeben ist möglich (Gegner gewinnt).

## Wege, es zu bauen
1. **Fragenliste mit Eigenschaftstabelle (gewählt):** Jede Figur hat Ja/Nein-Eigenschaften, jede Frage
   gehört zu einer Eigenschaft. Kostenlos im Betrieb, Bots einfach, keine falschen Antworten.
2. Freie Fragen mit KI: näher am Partyspiel, aber laufende Kosten pro Frage. Verworfen.
3. Gegner antwortet von Hand: braucht beide gleichzeitig online, Fehlantworten möglich. Verworfen.

## Technik (meine Entscheidungen)
- Expo (React Native, TypeScript), expo-router, eine Codebasis.
- Spiellogik als reine TypeScript-Funktionen mit Tests (Jest). Figuren und Fragen als Daten im Code;
  daraus wird das SQL für die Datenbank erzeugt (eine Quelle).
- Bot-Partien laufen komplett auf dem Gerät; nur das Ergebnis geht in die Statistik.
- Online-Partien: Supabase. Geheime Figuren liegen in einer Tabelle ohne Lesezugriff für Clients;
  Fragen, Tipps, Beitreten laufen über Datenbank-Funktionen, die Regeln und Zugfolge prüfen.
  Row Level Security auf jeder Tabelle. Aktualisierung per Supabase Realtime.
- Konto löschen: Datenbank-Funktion, die den Nutzer samt Daten entfernt.
- Bilder: zunächst Emoji-Symbole pro Figur.

## Offen für den Bauenden
- Genaue Figuren- und Fragenlisten (Richtwert: 20 Figuren und 14–18 Fragen je Kategorie; jede Figur
  muss durch die Fragen eindeutig bestimmbar sein – per Test abgesichert).
- Gestaltung der Screens.
