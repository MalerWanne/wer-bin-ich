import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { GameBoard } from '@/components/GameBoard';
import { StickyNote } from '@/components/StickyNote';
import { Body, Button, Heading, Notice, Screen } from '@/components/ui';
import { CATEGORIES, findFigure } from '@/game/data';
import {
  askQuestion,
  errorText,
  fetchGame,
  fetchMoves,
  fetchUsernames,
  makeGuess,
  resignGame,
  toMove,
  type GameRow,
  type MoveRow,
} from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { colors, fonts, space } from '@/theme';

export default function OnlineGame() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const me = session?.user.id;

  const [game, setGame] = useState<GameRow | null>(null);
  const [moves, setMoves] = useState<MoveRow[]>([]);
  const [opponentName, setOpponentName] = useState('Gegner');
  const [state, setState] = useState<'loading' | 'ready' | 'gone'>('loading');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const alive = useRef(true);

  const load = useCallback(async () => {
    if (!id || !me) return;
    try {
      const [g, m] = await Promise.all([fetchGame(id), fetchMoves(id)]);
      if (!alive.current) return;
      if (!g) {
        setState('gone');
        return;
      }
      const opponentId = g.player1 === me ? g.player2 : g.player1;
      if (opponentId) {
        const names = await fetchUsernames([opponentId]);
        if (alive.current) setOpponentName(names[opponentId] ?? 'Gegner');
      } else if (g.status !== 'waiting' && alive.current) {
        setOpponentName('Gelöschter Spieler');
      }
      if (!alive.current) return;
      setGame(g);
      setMoves(m);
      setState('ready');
    } catch (e) {
      if (alive.current) setError(errorText(e));
    }
  }, [id, me]);

  useEffect(() => {
    alive.current = true;
    const first = setTimeout(load, 0);
    // Realtime meldet Änderungen sofort; der Timer fängt verpasste Meldungen ab.
    const channel = supabase
      .channel(`game-${id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'games', filter: `id=eq.${id}` }, load)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'moves', filter: `game_id=eq.${id}` }, load)
      .subscribe();
    const timer = setInterval(load, 5000);
    return () => {
      alive.current = false;
      clearTimeout(first);
      clearInterval(timer);
      supabase.removeChannel(channel);
    };
  }, [id, load]);

  async function act(action: () => Promise<unknown>, after?: () => void) {
    setBusy(true);
    setError(null);
    try {
      await action();
      after?.();
    } catch (e) {
      setError(errorText(e));
    } finally {
      await load();
      if (alive.current) setBusy(false);
    }
  }

  if (state === 'gone') {
    return (
      <Screen>
        <Heading>Diese Partie gibt es nicht mehr</Heading>
        <Body soft>Sie wurde abgebrochen, bevor ein Gegner dazukam.</Body>
        <Button label="Zurück zur Übersicht" onPress={() => router.dismissTo('/online')} />
      </Screen>
    );
  }

  if (state === 'loading' || !game || !me) {
    return (
      <Screen>
        <Notice text={error} />
        {error ? <Button label="Noch einmal versuchen" onPress={load} /> : <ActivityIndicator color={colors.primary} size="large" />}
      </Screen>
    );
  }

  const category = CATEGORIES[game.category];

  if (game.status === 'waiting') {
    return (
      <Screen>
        <View style={{ alignItems: 'center', gap: space.l, paddingVertical: space.l }}>
          <StickyNote text="?" />
          <Heading>{game.is_private ? 'Lade jemanden ein' : 'Suche einen Gegner …'}</Heading>
          {game.is_private ? (
            <>
              <Body style={{ textAlign: 'center' }}>Gib diesen Code weiter. Sobald er eingegeben wird, geht es los.</Body>
              <Text testID="invite-code" selectable style={{ fontFamily: fonts.hand, fontSize: 56, letterSpacing: 6, color: colors.ink }}>
                {game.invite_code}
              </Text>
            </>
          ) : (
            <Body soft style={{ textAlign: 'center' }}>
              Kategorie {category.name}. Du kannst die App schließen – die Partie wartet in „Deine Partien“ auf dich.
            </Body>
          )}
        </View>
        <Notice text={error} />
        <Button
          testID="cancel-game"
          label="Partie abbrechen"
          kind="secondary"
          busy={busy}
          onPress={() => act(() => resignGame(game.id), () => router.dismissTo('/online'))}
        />
      </Screen>
    );
  }

  const amPlayer1 = game.player1 === me;
  const finished = game.status === 'finished';

  return (
    <Screen>
      <GameBoard
        category={category}
        myMoves={moves.filter((m) => m.player_id === me).map(toMove)}
        theirMoves={moves.filter((m) => m.player_id !== me).map(toMove)}
        myTurn={game.turn === me}
        opponentName={opponentName}
        busy={busy}
        error={error}
        result={
          finished
            ? {
                won: game.winner === me,
                myFigure: findFigure(amPlayer1 ? game.p1_figure : game.p2_figure),
                theirFigure: findFigure(amPlayer1 ? game.p2_figure : game.p1_figure),
              }
            : null
        }
        onAsk={(questionId) => act(() => askQuestion(game.id, questionId))}
        onGuess={(figureId) => act(() => makeGuess(game.id, figureId))}
        onResign={() => act(() => resignGame(game.id))}
        onExit={() => router.dismissTo('/')}
      />
    </Screen>
  );
}
