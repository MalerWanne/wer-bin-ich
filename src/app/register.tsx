import { router } from 'expo-router';
import { useState } from 'react';

import { Body, Button, Field, Notice, Screen } from '@/components/ui';
import { errorText, usernameAvailable } from '@/lib/api';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

const USERNAME = /^[A-Za-z0-9_äöüÄÖÜß]{3,20}$/;

export default function Register() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function signUp() {
    const name = username.trim();
    if (!USERNAME.test(name)) {
      setError('Der Spielername braucht 3 bis 20 Zeichen: Buchstaben, Ziffern oder Unterstrich.');
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('Bitte gib eine gültige E-Mail-Adresse ein.');
      return;
    }
    if (password.length < 8) {
      setError('Das Passwort braucht mindestens 8 Zeichen.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      if (!(await usernameAvailable(name))) {
        setError('Dieser Spielername ist schon vergeben.');
        return;
      }
      const { data, error: authError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { data: { username: name } },
      });
      if (authError) setError(errorText(authError));
      else if (!data.session) setSent(true);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <Screen>
        <Notice
          kind="info"
          text={`Fast geschafft: Wir haben eine E-Mail an ${email.trim()} geschickt. Tipp auf den Link darin und melde dich danach hier an.`}
        />
        <Button testID="register-to-login" label="Zur Anmeldung" onPress={() => router.replace('/login')} />
      </Screen>
    );
  }

  return (
    <Screen>
      <Field testID="register-username" label="Spielername (sehen andere Spieler)" value={username} onChangeText={setUsername} maxLength={20} />
      <Field
        testID="register-email"
        label="E-Mail-Adresse"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        textContentType="username"
        autoComplete="email"
      />
      <Field
        testID="register-password"
        label="Passwort (mindestens 8 Zeichen)"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        textContentType="newPassword"
        autoComplete="new-password"
      />
      <Notice text={error} />
      <Button testID="register-submit" label="Konto anlegen" busy={busy} disabled={!isSupabaseConfigured} onPress={signUp} />
      <Body soft>Mit dem Anlegen des Kontos akzeptierst du unsere Datenschutzerklärung.</Body>
      <Button testID="register-privacy" label="Datenschutzerklärung lesen" kind="quiet" onPress={() => router.push('/datenschutz')} />
    </Screen>
  );
}
