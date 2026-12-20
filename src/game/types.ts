export type CategoryId = 'tiere' | 'berufe' | 'maerchen' | 'historie';

export interface Question {
  id: string;
  text: string;
}

export interface Figure {
  id: string;
  name: string;
  emoji: string;
  /** IDs der Fragen, die für diese Figur mit „Ja" beantwortet werden. */
  yes: string[];
}

export interface Category {
  id: CategoryId;
  name: string;
  emoji: string;
  questions: Question[];
  figures: Figure[];
}

export interface Move {
  kind: 'ask' | 'guess';
  questionId?: string;
  figureId?: string;
  result: boolean;
}

/** Kurzschreibweise für die Datendateien: [id, name, emoji, "frage1 frage2 …"] */
export type FigureRow = [string, string, string, string];

export function buildCategory(
  id: CategoryId,
  name: string,
  emoji: string,
  questions: [string, string][],
  figures: FigureRow[],
): Category {
  return {
    id,
    name,
    emoji,
    questions: questions.map(([qid, text]) => ({ id: qid, text })),
    figures: figures.map(([fid, fname, femoji, yes]) => ({
      id: `${id}-${fid}`,
      name: fname,
      emoji: femoji,
      yes: yes.split(' ').filter(Boolean),
    })),
  };
}
