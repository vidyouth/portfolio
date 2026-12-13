import { expect, it } from 'vitest';
import { DEFAULT_LENS, lensFromSearch, orderForLens } from '../../src/lib/lens';

it('reads the lens from the query string with a safe fallback', () => {
  expect(lensFromSearch('?lens=fullstack')).toBe('fullstack');
  expect(lensFromSearch('?lens=../../etc')).toBe(DEFAULT_LENS);
  expect(lensFromSearch('')).toBe(DEFAULT_LENS);
});

it('puts projects for the lens first, then by order', () => {
  const items = [
    { id: 'a', lenses: ['fullstack'] as const, order: 1 },
    { id: 'b', lenses: ['ml-research'] as const, order: 2 },
    { id: 'c', lenses: ['ml-research'] as const, order: 1 },
  ].map((x) => ({ ...x, lenses: [...x.lenses] }));
  expect(orderForLens(items, 'ml-research').map((x) => x.id)).toEqual(['c', 'b', 'a']);
});
