/**
 * What the site can wear after a strike, in the order the strikes bring them. Then the sky clears.
 * `live` gives the project pictures their lightning; without it they keep the calm drawings.
 * How to add one: design/MODES.md.
 */
export interface Outfit {
  id: string;
  name: string;
  live: boolean;
  stars?: boolean;
}
export const OUTFITS: Outfit[] = [
  { id: 'tesla', name: 'Tesla', live: true },
  { id: 'stardust', name: 'Stardust', live: false, stars: true },
];
