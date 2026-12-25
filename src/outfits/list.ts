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
  sky?: 'stars' | 'planet';
  /** A scene of its own takes the place of the cover and the project pages: src/outfits/worlds.js. */
  world?: boolean;
}
/** What the site is called without one. */
export const CLEAR_SKY = 'Clear Sky';
export const OUTFITS: Outfit[] = [
  { id: 'tesla', name: 'Tesla', live: true },
  { id: 'stardust', name: 'Stardust', live: false, sky: 'stars' },
  { id: 'city', name: 'City', live: false, world: true },
  { id: 'posters', name: 'Posters', live: false, world: true },
  { id: 'comic', name: 'Comic', live: false, world: true },
  { id: 'orbit', name: 'Orbit', live: false, sky: 'planet' },
  { id: 'pinball', name: 'Pinball', live: false, world: true },
];
