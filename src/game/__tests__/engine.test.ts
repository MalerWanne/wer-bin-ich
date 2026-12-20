import { botMove } from '../bot';
import { CATEGORIES } from '../data';
import { ask, guess, newLocalGame, resign, type Difficulty, type LocalGame } from '../engine';

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

describe('lokale Partie', () => {
  it('vergibt zwei verschiedene Figuren und ich beginne', () => {
    for (let seed = 1; seed < 50; seed++) {
      const g = newLocalGame('berufe', 'mittel', seeded(seed));
      expect(g.figures.me).not.toBe(g.figures.bot);
      expect(g.turn).toBe('me');
      expect(g.winner).toBeNull();
    }
  });

  it('beantwortet Fragen und wechselt den Zug', () => {
    const g0 = newLocalGame('tiere', 'mittel', seeded(3));
    const mine = CATEGORIES.tiere.figures.find((f) => f.id === g0.figures.me)!;
    const g1 = ask(g0, 'me', 'saeuger');
    expect(g1.moves.me).toEqual([{ kind: 'ask', questionId: 'saeuger', result: mine.yes.includes('saeuger') }]);
    expect(g1.turn).toBe('bot');
    expect(g0.moves.me).toEqual([]);
  });

  it('lehnt falsche Seite, Wiederholung und unbekannte Eingaben ab', () => {
    const g0 = newLocalGame('tiere', 'mittel', seeded(3));
    expect(() => ask(g0, 'bot', 'saeuger')).toThrow('nicht am Zug');
    expect(() => ask(g0, 'me', 'gibtsnicht')).toThrow('gibt es nicht');
    expect(() => guess(g0, 'me', 'berufe-arzt')).toThrow('gibt es nicht');
    const g2 = botMove(ask(g0, 'me', 'saeuger'), seeded(1));
    expect(() => ask(g2, 'me', 'saeuger')).toThrow('schon gestellt');
  });

  it('falscher Tipp kostet den Zug, richtiger Tipp gewinnt', () => {
    const g0 = newLocalGame('tiere', 'mittel', seeded(3));
    const wrong = guess(g0, 'me', g0.figures.bot);
    expect(wrong.winner).toBeNull();
    expect(wrong.turn).toBe('bot');
    const right = guess(g0, 'me', g0.figures.me);
    expect(right.winner).toBe('me');
    expect(() => ask(right, 'me', 'saeuger')).toThrow('vorbei');
  });

  it('Aufgeben lässt den Gegner gewinnen', () => {
    expect(resign(newLocalGame('tiere', 'leicht', seeded(2)), 'me').winner).toBe('bot');
  });
});

describe('Bot', () => {
  function soloTurns(difficulty: Difficulty, seed: number): number {
    const rng = seeded(seed);
    let g: LocalGame = { ...newLocalGame('historie', difficulty, rng), turn: 'bot' };
    let turns = 0;
    while (!g.winner) {
      g = { ...botMove(g, rng), turn: 'bot' };
      turns++;
      if (turns > 60) throw new Error('Bot wird nicht fertig');
    }
    expect(g.winner).toBe('bot');
    return turns;
  }
  const average = (d: Difficulty) => {
    let sum = 0;
    for (let seed = 1; seed <= 200; seed++) sum += soloTurns(d, seed);
    return sum / 200;
  };

  it('jede Stufe errät ihre Figur; schwerer ist schneller', () => {
    const leicht = average('leicht');
    const mittel = average('mittel');
    const schwer = average('schwer');
    expect(schwer).toBeLessThan(mittel);
    expect(mittel).toBeLessThan(leicht);
  });
});
