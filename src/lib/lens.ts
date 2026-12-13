/** Role-based "lenses". The same list lives in worker/validate.ts; a test keeps them in sync. */
export const LENSES = ['ml-research', 'ai-engineering', 'fullstack'] as const;
export type Lens = (typeof LENSES)[number];
export const DEFAULT_LENS: Lens = 'ml-research';

export const LENS_META: Record<Lens, { label: string; headline: string }> = {
  'ml-research': { label: 'ML research', headline: 'LLM post-training, retrieval and robustness research, measured honestly.' },
  'ai-engineering': { label: 'AI engineering', headline: 'LLM agents and RAG systems that check their own work.' },
  fullstack: { label: 'Full-stack', headline: 'Full-stack products with FastAPI, PostgreSQL and React, tested end to end.' },
};

export function isLens(value: unknown): value is Lens {
  return typeof value === 'string' && (LENSES as readonly string[]).includes(value);
}

/** Reads ?lens= from a URL or search string; anything unknown falls back to the default. */
export function lensFromSearch(search: string | URLSearchParams): Lens {
  const params = typeof search === 'string' ? new URLSearchParams(search) : search;
  const value = params.get('lens');
  return isLens(value) ? value : DEFAULT_LENS;
}

export const resumePdfPath = (lens: Lens) => `/resume/vidyuth-baraneetharan-${lens}.pdf`;

/** Sorts items for a lens: items tagged with the lens first, then by their own order. */
export function orderForLens<T extends { lenses: readonly Lens[]; order?: number | undefined }>(
  items: readonly T[],
  lens: Lens,
): T[] {
  return [...items].sort((a, b) => {
    const aw = a.lenses.includes(lens) ? 0 : 1;
    const bw = b.lenses.includes(lens) ? 0 : 1;
    return aw - bw || (a.order ?? 99) - (b.order ?? 99);
  });
}
