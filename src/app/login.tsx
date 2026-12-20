import { router } from 'expo-router';
import { useState } from 'react';

import { Body, Button, Field, Notice, Screen } from '@/components/ui';
import { errorText } from '@/lib/api';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signIn() {
    if (!email.trim() || !password) {
      setError('Bitte gib E-Mail-Adresse und Passwort ein.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (authError) setError(errorText(authError));
      // Bei Erfolg leitet die Navigation automatisch zur Startseite.
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Body>Mit einem Konto spielst du online gegen andere und sammelst deine Statistik. Gegen den Bot geht es auch ohne.</Body>
      {!isSupabaseConfigured ? (
        <Notice text="Die Anmeldung ist in dieser Version noch nicht eingerichtet." />
      ) : null}
      <Field
        testID="login-email"
        label="E-Mail-Adresse"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        textContentType="username"
        autoComplete="email"
      />
      <Field
        testID="login-password"
        label="Passwort"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        textContentType="password"
        autoComplete="current-password"
        onSubmitEditing={signIn}
      />
      <Notice text={error} />
      <Button testID="login-submit" label="Anmelden" busy={busy} disabled={!isSupabaseConfigured} onPress={signIn} />
      <Button testID="login-register" label="Neues Konto anlegen" kind="secondary" onPress={() => router.push('/register')} />
      <Button label="Datenschutz" kind="quiet" onPress={() => router.push('/datenschutz')} />
    </Screen>
  );
}
