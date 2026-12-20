import { Caveat_700Bold, useFonts } from '@expo-google-fonts/caveat';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { AuthProvider, useAuth } from '@/lib/auth';
import { colors, fonts } from '@/theme';

SplashScreen.preventAutoHideAsync();

function Navigator() {
  const { session, loading } = useAuth();
  const [fontsLoaded, fontError] = useFonts({ Caveat_700Bold });
  const ready = !loading && (fontsLoaded || !!fontError);

  useEffect(() => {
    if (ready) SplashScreen.hide();
  }, [ready]);

  if (!ready) return null;

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerShadowVisible: false,
        headerTintColor: colors.ink,
        headerTitleStyle: { fontFamily: fonts.hand, fontSize: 26 },
        headerBackTitle: 'Zurück',
        contentStyle: { backgroundColor: colors.background },
      }}>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="bot-setup" options={{ title: 'Gegen Bot' }} />
      <Stack.Screen name="bot" options={{ title: 'Partie gegen Bot' }} />
      <Stack.Screen name="datenschutz" options={{ title: 'Datenschutz' }} />
      <Stack.Protected guard={!!session}>
        <Stack.Screen name="online" options={{ title: 'Gegen Spieler' }} />
        <Stack.Screen name="game/[id]" options={{ title: 'Partie' }} />
        <Stack.Screen name="profile" options={{ title: 'Profil' }} />
      </Stack.Protected>
      <Stack.Protected guard={!session}>
        <Stack.Screen name="login" options={{ title: 'Anmelden' }} />
        <Stack.Screen name="register" options={{ title: 'Konto anlegen' }} />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar style="dark" />
      <Navigator />
    </AuthProvider>
  );
}
