/**
 * What the site can wear, in the order the picker shows them.
 * `live` gives the project pictures their lightning; without it they keep the calm drawings.
 * How to add one: design/MODES.md.
 */
export interface Outfit {
  id: string;
  name: string;
  live: boolean;
  /** What stands behind every page. */
  sky?: 'planet';
  /** A scene of its own takes the place of the cover and the project pages: src/outfits/worlds.js. */
  world?: boolean;
  /** It wears the paper and type of Original, so every page but the homepage is the same. */
  paper?: boolean;
}
/** What the site is called without one. */
export const ORIGINAL = 'Original';
/** What a first visitor sees. */
export const FIRST: string = import.meta.env?.PUBLIC_FIRST ?? 'house'; // a preview can open in another one
export const OUTFITS: Outfit[] = [
  { id: 'house', name: 'House', live: false, world: true, paper: true },
  { id: 'zoom', name: 'Zoom', live: false, world: true, paper: true },
  { id: 'tesla', name: 'Tesla', live: true },
  { id: 'city', name: 'City', live: false, world: true },
  { id: 'posters', name: 'Posters', live: false, world: true },
  { id: 'comic', name: 'Comic', live: false, world: true },
  { id: 'orbit', name: 'Orbit', live: false, sky: 'planet' },
  { id: 'pinball', name: 'Pinball', live: false, world: true },
];
