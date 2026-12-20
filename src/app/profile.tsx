import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { Body, Button, Card, Confirm, Field, Heading, Notice, Screen } from '@/components/ui';
import { deleteAccount, errorText, fetchProfile, setUsername, type Profile } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { space } from '@/theme';

export default function ProfileScreen() {
  const { session } = useAuth();
  const userId = session?.user.id;
  const [profile, setProfile] = useState<Profile | null>(null);
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState<'name' | 'delete' | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (!userId) return;
      let active = true;
      fetchProfile(userId)
        .then((p) => {
          if (!active) return;
          setProfile(p);
          setName(p?.username ?? '');
        })
        .catch((e) => active && setError(errorText(e)));
      return () => {
        active = false;
      };
    }, [userId]),
  );

  async function saveName() {
    setBusy('name');
    setError(null);
    setInfo(null);
    try {
      await setUsername(name.trim());
      setProfile((p) => (p ? { ...p, username: name.trim() } : p));
      setInfo('Spielername gespeichert.');
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(null);
    }
  }

  async function removeAccount() {
    setBusy('delete');
    setError(null);
    try {
      await deleteAccount();
      await supabase.auth.signOut({ scope: 'local' });
      // Die Navigation springt nach dem Abmelden automatisch zur Startseite.
    } catch (e) {
      setError(errorText(e));
      setConfirmDelete(false);
    } finally {
      setBusy(null);
    }
  }

  return (
    <Screen>
      <Card>
        <Heading>Statistik</Heading>
        <View style={{ flexDirection: 'row', gap: space.l }}>
          <Body testID="stat-wins">Siege: {profile?.wins ?? '–'}</Body>
          <Body testID="stat-losses">Niederlagen: {profile?.losses ?? '–'}</Body>
        </View>
        <Body soft>{session?.user.email}</Body>
      </Card>

      <Card>
        <Field testID="profile-name" label="Spielername" value={name} onChangeText={setName} maxLength={20} />
        <Button
          testID="profile-save"
          label="Spielername speichern"
          kind="secondary"
          busy={busy === 'name'}
          disabled={!profile || name.trim() === profile.username}
          onPress={saveName}
        />
      </Card>

      <Notice text={info} kind="info" />
      <Notice text={error} />

      <Button testID="profile-privacy" label="Datenschutzerklärung" kind="secondary" onPress={() => router.push('/datenschutz')} />
      <Button testID="profile-logout" label="Abmelden" kind="secondary" onPress={() => supabase.auth.signOut()} />
      <Button testID="profile-delete" label="Konto löschen" kind="danger" onPress={() => setConfirmDelete(true)} />

      <Confirm
        visible={confirmDelete}
        title="Konto endgültig löschen?"
        text="Dein Konto, dein Spielername, deine Statistik und alle deine Züge werden sofort gelöscht. Laufende Partien gewinnt dein Gegner. Das lässt sich nicht rückgängig machen."
        confirmLabel="Konto löschen"
        danger
        busy={busy === 'delete'}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={removeAccount}
      />
    </Screen>
  );
}
