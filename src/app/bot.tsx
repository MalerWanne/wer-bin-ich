import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

import { GameBoard } from '@/components/GameBoard';
import { Screen } from '@/components/ui';
import { botMove } from '@/game/bot';
import { CATEGORIES, findFigure, isCategoryId } from '@/game/data';
import { ask, guess, newLocalGame, resign, type Difficulty, type LocalGame } from '@/game/engine';
import { recordBotResult } from '@/lib/api';
import { useAuth } from '@/lib/auth';

const LEVELS: Difficulty[] = ['leicht', 'mittel', 'schwer'];

export default function BotGame() {
  const params = useLocalSearchParams<{ category?: string; difficulty?: string }>();
  const categoryId = isCategoryId(params.category) ? params.category : 'tiere';
  const difficulty = LEVELS.includes(params.difficulty as Difficulty) ? (params.difficulty as Difficulty) : 'mittel';
  const { session } = useAuth();

  const [game, setGame] = useState<LocalGame>(() => newLocalGame(categoryId, difficulty));
  const [error, setError] = useState<string | null>(null);
  const recorded = useRef(false);

  useEffect(() => {
    if (game.winner || game.turn !== 'bot') return;
    const timer = setTimeout(() => setGame((g) => (g.winner || g.turn !== 'bot' ? g : botMove(g))), 1100);
    return () => clearTimeout(timer);
  }, [game]);

  useEffect(() => {
    if (!game.winner || recorded.current || !session) return;
    recorded.current = true;
    recordBotResult(game.winner === 'me').catch(() => {
      // Die Statistik ist nicht spielentscheidend; die Partie bleibt gültig.
    });
  }, [game.winner, session]);

  function play(action: (g: LocalGame) => LocalGame) {
    try {
      setError(null);
      setGame(action(game));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Das hat nicht geklappt.');
    }
  }

  return (
    <Screen>
      <GameBoard
        category={CATEGORIES[categoryId]}
        myMoves={game.moves.me}
        theirMoves={game.moves.bot}
        myTurn={game.turn === 'me'}
        opponentName="Bot"
        error={error}
        result={
          game.winner
            ? {
                won: game.winner === 'me',
                myFigure: findFigure(game.figures.me),
                theirFigure: findFigure(game.figures.bot),
              }
            : null
        }
        onAsk={(questionId) => play((g) => ask(g, 'me', questionId))}
        onGuess={(figureId) => play((g) => guess(g, 'me', figureId))}
        onResign={() => play((g) => resign(g, 'me'))}
        onAgain={() => {
          recorded.current = false;
          setError(null);
          setGame(newLocalGame(categoryId, difficulty));
        }}
        onExit={() => router.dismissTo('/')}
      />
    </Screen>
  );
}
