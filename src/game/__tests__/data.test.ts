import { CATEGORY_LIST } from '../data';
import { answer, candidates } from '../engine';

describe('Spieldaten', () => {
  it('hat global eindeutige Figuren-IDs', () => {
    const ids = CATEGORY_LIST.flatMap((c) => c.figures.map((f) => f.id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(CATEGORY_LIST.map((c) => [c.id, c] as const))('%s: Umfang und Verweise stimmen', (_id, c) => {
    expect(c.figures.length).toBeGreaterThanOrEqual(18);
    expect(c.figures.length).toBeLessThanOrEqual(22);
    expect(c.questions.length).toBeGreaterThanOrEqual(14);
    expect(c.questions.length).toBeLessThanOrEqual(18);
    const qids = new Set(c.questions.map((q) => q.id));
    expect(qids.size).toBe(c.questions.length);
    for (const f of c.figures) {
      for (const y of f.yes) expect([f.id, qids.has(y)]).toEqual([f.id, true]);
      expect(new Set(f.yes).size).toBe(f.yes.length);
    }
  });

  it.each(CATEGORY_LIST.map((c) => [c.id, c] as const))('%s: jede Figur ist eindeutig bestimmbar', (_id, c) => {
    const keys = c.figures.map((f) => [...f.yes].sort().join(','));
    const dupes = keys.filter((k, i) => keys.indexOf(k) !== i);
    expect(dupes).toEqual([]);
  });

  it.each(CATEGORY_LIST.map((c) => [c.id, c] as const))('%s: jede Frage trifft auf mindestens eine Figur zu', (_id, c) => {
    for (const q of c.questions) {
      expect([q.id, c.figures.some((f) => answer(f, q.id))]).toEqual([q.id, true]);
    }
  });
});

describe('candidates', () => {
  const tiere = CATEGORY_LIST[0];
  it('gibt ohne Züge alle Figuren zurück', () => {
    expect(candidates(tiere, [])).toHaveLength(tiere.figures.length);
  });
  it('schließt nach Antworten aus', () => {
    const left = candidates(tiere, [
      { kind: 'ask', questionId: 'vogel', result: true },
      { kind: 'ask', questionId: 'fliegen', result: false },
    ]);
    expect(left.map((f) => f.id).sort()).toEqual(['tiere-huhn', 'tiere-pinguin']);
  });
  it('schließt Fehltipps aus', () => {
    const left = candidates(tiere, [
      { kind: 'ask', questionId: 'vogel', result: true },
      { kind: 'ask', questionId: 'fliegen', result: false },
      { kind: 'guess', figureId: 'tiere-huhn', result: false },
    ]);
    expect(left.map((f) => f.id)).toEqual(['tiere-pinguin']);
  });
});
