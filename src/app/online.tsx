import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { CategoryPicker } from '@/components/CategoryPicker';
import { Body, Button, Card, Field, Heading, Notice, Screen } from '@/components/ui';
import { CATEGORIES } from '@/game/data';
import type { CategoryId } from '@/game/types';
import {
  createPrivateGame,
  errorText,
  fetchMyGames,
  fetchUsernames,
  joinByCode,
  quickMatch,
  type GameRow,
} from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { colors, space } from '@/theme';

export default function Online() {
  const { session } = useAuth();
  const me = session?.user.id;
  const [category, setCategory] = useState<CategoryId>('tiere');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState<'quick' | 'private' | 'join' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [games, setGames] = useState<GameRow[]>([]);
  const [names, setNames] = useState<Record<string, string>>({});

  useFocusEffect(
    useCallback(() => {
      let active = true;
      async function load() {
        try {
          const list = await fetchMyGames();
          const ids = [...new Set(list.flatMap((g) => [g.player1, g.player2]).filter((x): x is string => !!x))];
          const usernames = await fetchUsernames(ids);
          if (!active) return;
          setGames(list);
          setNames(usernames);
        } catch (e) {
          if (active) setError(errorText(e));
        }
      }
      load();
      const timer = setInterval(load, 8000);
      return () => {
        active = false;
        clearInterval(timer);
      };
    }, []),
  );

  async function start(kind: 'quick' | 'private' | 'join', action: () => Promise<GameRow>) {
    setBusy(kind);
    setError(null);
    try {
      const game = await action();
      router.push({ pathname: '/game/[id]', params: { id: game.id } });
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(null);
    }
  }

  function statusText(g: GameRow) {
    if (g.status === 'waiting') return g.is_private ? `Wartet auf Mitspieler – Code ${g.invite_code}` : 'Sucht einen Gegner';
    if (g.status === 'finished') return g.winner === me ? 'Gewonnen' : 'Verloren';
    return g.turn === me ? 'Du bist dran' : 'Gegner ist dran';
  }

  const open = games.filter((g) => g.status !== 'finished');
  const done = games.filter((g) => g.status === 'finished').slice(0, 5);

  return (
    <Screen>
      <Heading>Neue Partie</Heading>
      <CategoryPicker value={category} onChange={setCategory} />
      <Button
        testID="online-quick"
        label="Zufälligen Gegner suchen"
        busy={busy === 'quick'}
        disabled={!!busy}
        onPress={() => start('quick', () => quickMatch(category))}
      />
      <Button
        testID="online-private"
        label="Freund einladen"
        kind="secondary"
        busy={busy === 'private'}
        disabled={!!busy}
        onPress={() => start('private', () => createPrivateGame(category))}
      />

      <Card>
        <Field
          testID="online-code"
          label="Du hast einen Einladungscode?"
          value={code}
          onChangeText={(t) => setCode(t.toUpperCase())}
          autoCapitalize="characters"
          maxLength={6}
          placeholder="z. B. K7M2QX"
        />
        <Button
          testID="online-join"
          label="Partie beitreten"
          kind="secondary"
          busy={busy === 'join'}
          disabled={!!busy || code.trim().length < 6}
          onPress={() => start('join', () => joinByCode(code))}
        />
      </Card>

      <Notice text={error} />

      <Heading>Deine Partien</Heading>
      {open.length + done.length === 0 ? <Body soft>Noch keine Partien. Such dir oben einen Gegner.</Body> : null}
      {[...open, ...done].map((g) => {
        const opponentId = g.player1 === me ? g.player2 : g.player1;
        const opponent = opponentId ? (names[opponentId] ?? 'Gegner') : g.status === 'waiting' ? 'Noch niemand' : 'Gelöschter Spieler';
        return (
          <Pressable
            key={g.id}
            testID={`game-${g.id}`}
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/game/[id]', params: { id: g.id } })}
            style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              padding: space.m,
              flexDirection: 'row',
              alignItems: 'center',
              gap: space.m,
              borderLeftWidth: 6,
              borderLeftColor: g.status === 'active' && g.turn === me ? colors.note : 'transparent',
            }}>
            <Text style={{ fontSize: 30 }}>{CATEGORIES[g.category]?.emoji ?? '❓'}</Text>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 17, fontWeight: '700', color: colors.ink }}>{opponent}</Text>
              <Text style={{ fontSize: 15, color: colors.inkSoft }}>{statusText(g)}</Text>
            </View>
          </Pressable>
        );
      })}
    </Screen>
  );
}
