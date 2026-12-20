import type { Category, CategoryId, Figure } from '../types';
import { berufe } from './berufe';
import { historie } from './historie';
import { maerchen } from './maerchen';
import { tiere } from './tiere';

export const CATEGORIES: Record<CategoryId, Category> = { tiere, berufe, maerchen, historie };
export const CATEGORY_LIST: Category[] = [tiere, berufe, maerchen, historie];

export function isCategoryId(value: unknown): value is CategoryId {
  return typeof value === 'string' && value in CATEGORIES;
}

export function findFigure(figureId: string | null | undefined): Figure | undefined {
  if (!figureId) return undefined;
  for (const category of CATEGORY_LIST) {
    const figure = category.figures.find((f) => f.id === figureId);
    if (figure) return figure;
  }
  return undefined;
}
