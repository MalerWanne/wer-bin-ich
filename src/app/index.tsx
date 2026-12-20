import { router } from 'expo-router';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { StickyNote } from '@/components/StickyNote';
import { Body, Button, Screen } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { colors, space } from '@/theme';

export default function Home() {
  const { session } = useAuth();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <Screen>
        <View style={{ alignItems: 'center', paddingVertical: space.xl, gap: space.l }}>
          <StickyNote text="Wer bin ich?" size={210} />
          <Body style={{ textAlign: 'center', maxWidth: 320 }}>
            Du bekommst eine geheime Figur. Stell Ja-Nein-Fragen und finde heraus, wer du bist – schneller als dein
            Gegner.
          </Body>
        </View>
        <Button testID="home-bot" label="Gegen Bot spielen" onPress={() => router.push('/bot-setup')} />
        <Button
          testID="home-online"
          label="Gegen Spieler spielen"
          kind="secondary"
          onPress={() => router.push(session ? '/online' : '/login')}
        />
        <View style={{ flex: 1 }} />
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: space.m, flexWrap: 'wrap' }}>
          {session ? (
            <Button testID="home-profile" label="Profil" kind="quiet" onPress={() => router.push('/profile')} />
          ) : (
            <Button testID="home-login" label="Anmelden" kind="quiet" onPress={() => router.push('/login')} />
          )}
          <Button testID="home-privacy" label="Datenschutz" kind="quiet" onPress={() => router.push('/datenschutz')} />
        </View>
      </Screen>
    </SafeAreaView>
  );
}
