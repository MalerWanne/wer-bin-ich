import { CATEGORIES } from './data';
import type { Category, CategoryId, Figure, Move } from './types';

export type Difficulty = 'leicht' | 'mittel' | 'schwer';
export type Side = 'me' | 'bot';

export interface LocalGame {
  categoryId: CategoryId;
  difficulty: Difficulty;
  figures: Record<Side, string>;
  moves: Record<Side, Move[]>;
  turn: Side;
  winner: Side | null;
}

export function answer(figure: Figure, questionId: string): boolean {
  return figure.yes.includes(questionId);
}

/** Figuren, die zu allen bisherigen Antworten und Fehltipps passen. */
export function candidates(category: Category, moves: Move[]): Figure[] {
  return category.figures.filter((figure) =>
    moves.every((move) =>
      move.kind === 'ask'
        ? answer(figure, move.questionId!) === move.result
        : move.result || move.figureId !== figure.id,
    ),
  );
}

export function askedQuestionIds(moves: Move[]): Set<string> {
  return new Set(moves.filter((m) => m.kind === 'ask').map((m) => m.questionId!));
}

export function pick<T>(items: T[], rng: () => number): T {
  return items[Math.min(items.length - 1, Math.floor(rng() * items.length))];
}

export function newLocalGame(
  categoryId: CategoryId,
  difficulty: Difficulty,
  rng: () => number = Math.random,
): LocalGame {
  const figures = CATEGORIES[categoryId].figures;
  const mine = pick(figures, rng);
  const theirs = pick(
    figures.filter((f) => f.id !== mine.id),
    rng,
  );
  return {
    categoryId,
    difficulty,
    figures: { me: mine.id, bot: theirs.id },
    moves: { me: [], bot: [] },
    turn: 'me',
    winner: null,
  };
}

function other(side: Side): Side {
  return side === 'me' ? 'bot' : 'me';
}

function assertCanMove(game: LocalGame, side: Side) {
  if (game.winner) throw new Error('Die Partie ist schon vorbei.');
  if (game.turn !== side) throw new Error('Du bist nicht am Zug.');
}

export function ask(game: LocalGame, side: Side, questionId: string): LocalGame {
  assertCanMove(game, side);
  const category = CATEGORIES[game.categoryId];
  if (!category.questions.some((q) => q.id === questionId)) throw new Error('Diese Frage gibt es nicht.');
  if (askedQuestionIds(game.moves[side]).has(questionId)) throw new Error('Diese Frage wurde schon gestellt.');
  const figure = category.figures.find((f) => f.id === game.figures[side])!;
  const move: Move = { kind: 'ask', questionId, result: answer(figure, questionId) };
  return {
    ...game,
    moves: { ...game.moves, [side]: [...game.moves[side], move] },
    turn: other(side),
  };
}

export function guess(game: LocalGame, side: Side, figureId: string): LocalGame {
  assertCanMove(game, side);
  const category = CATEGORIES[game.categoryId];
  if (!category.figures.some((f) => f.id === figureId)) throw new Error('Diese Figur gibt es nicht.');
  const correct = game.figures[side] === figureId;
  const move: Move = { kind: 'guess', figureId, result: correct };
  return {
    ...game,
    moves: { ...game.moves, [side]: [...game.moves[side], move] },
    turn: correct ? game.turn : other(side),
    winner: correct ? side : null,
  };
}

export function resign(game: LocalGame, side: Side): LocalGame {
  if (game.winner) return game;
  return { ...game, winner: other(side) };
}
