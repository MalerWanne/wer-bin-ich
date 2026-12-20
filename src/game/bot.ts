import { CATEGORIES } from './data';
import { answer, ask, askedQuestionIds, candidates, guess, pick, type LocalGame } from './engine';

/**
 * Ein Zug des Bots.
 * - Tippt, sobald nur noch eine Figur in Frage kommt (oder keine Frage mehr weiterhilft).
 * - schwer: Frage, die die verbleibenden Figuren am gleichmäßigsten teilt.
 * - mittel: zufällige Frage, die mindestens eine Figur ausschließt.
 * - leicht: zufällige noch nicht gestellte Frage.
 */
export function botMove(game: LocalGame, rng: () => number = Math.random): LocalGame {
  const category = CATEGORIES[game.categoryId];
  const moves = game.moves.bot;
  const left = candidates(category, moves);
  const asked = askedQuestionIds(moves);
  const open = category.questions.filter((q) => !asked.has(q.id));

  const yesCount = (questionId: string) => left.filter((f) => answer(f, questionId)).length;
  const useful = open.filter((q) => {
    const yes = yesCount(q.id);
    return yes > 0 && yes < left.length;
  });

  if (left.length <= 1 || useful.length === 0) {
    return guess(game, 'bot', pick(left, rng).id);
  }

  if (game.difficulty === 'leicht') return ask(game, 'bot', pick(open, rng).id);
  if (game.difficulty === 'mittel') return ask(game, 'bot', pick(useful, rng).id);

  const half = left.length / 2;
  const best = [...useful].sort((a, b) => Math.abs(yesCount(a.id) - half) - Math.abs(yesCount(b.id) - half))[0];
  return ask(game, 'bot', best.id);
}
