/**
 * Datenschutzerklärung – eine Quelle für den Screen in der App und für die
 * öffentliche Seite (scripts/gen-privacy.ts erzeugt daraus public/datenschutz.html).
 *
 * VERANTWORTLICH muss vor der Einreichung ausgefüllt werden.
 */
export const VERANTWORTLICH = {
  name: '',
  anschrift: '',
  email: '',
};

export const PRIVACY_URL = process.env.EXPO_PUBLIC_PRIVACY_URL ?? '';

const offen = (wert: string, was: string) => wert || `[${was} eintragen]`;

export const PRIVACY_UPDATED = '20. Dezember 2026';

export const PRIVACY_SECTIONS: { title: string; text: string }[] = [
  {
    title: 'Wer ist verantwortlich?',
    text: `${offen(VERANTWORTLICH.name, 'Name')}\n${offen(VERANTWORTLICH.anschrift, 'Anschrift')}\nE-Mail: ${offen(VERANTWORTLICH.email, 'E-Mail-Adresse')}`,
  },
  {
    title: 'Spielen ohne Konto',
    text: 'Partien gegen den Bot laufen vollständig auf deinem Gerät. Dabei werden keine personenbezogenen Daten an uns übertragen.',
  },
  {
    title: 'Welche Daten wir mit Konto speichern',
    text: 'Wenn du ein Konto anlegst, speichern wir deine E-Mail-Adresse, dein Passwort (nur als Hash, nie im Klartext), deinen Spielernamen, deine Statistik (Siege und Niederlagen) sowie deine Online-Partien mit den gestellten Fragen und Tipps. Dein Spielername und deine Statistik sind für andere angemeldete Spieler sichtbar. Deine E-Mail-Adresse sieht niemand außer dir.',
  },
  {
    title: 'Wozu wir die Daten nutzen',
    text: 'Ausschließlich, um dir die Anmeldung und Online-Partien zu ermöglichen (Art. 6 Abs. 1 lit. b DSGVO). Es gibt keine Werbung, kein Tracking und keine Analyse deines Verhaltens. Wir geben keine Daten zu Werbezwecken weiter.',
  },
  {
    title: 'Wo die Daten liegen',
    text: 'Konto- und Spieldaten liegen bei unserem Auftragsverarbeiter Supabase (Supabase Inc.). Beim Zugriff verarbeitet Supabase technisch notwendige Verbindungsdaten wie die IP-Adresse.',
  },
  {
    title: 'Wie lange wir speichern',
    text: 'Bis du dein Konto löschst. Das geht jederzeit direkt in der App unter Profil → Konto löschen. Dabei werden dein Konto, dein Profil, deine Statistik und deine Züge sofort und endgültig gelöscht.',
  },
  {
    title: 'Deine Rechte',
    text: 'Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung, Datenübertragbarkeit und Widerspruch. Schreib dafür an die oben genannte E-Mail-Adresse. Du kannst dich außerdem bei einer Datenschutz-Aufsichtsbehörde beschweren.',
  },
];
