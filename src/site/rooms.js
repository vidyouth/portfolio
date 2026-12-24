/** True in the copy made by scripts/preview.mjs, which has one HTML file and no server. */
export const PREVIEW = !!import.meta.env?.PUBLIC_PREVIEW;

// Which room of the building each project has. The order is the route through the building
// and matches ROOMS in scripts/building/build.py.
export const ROUTE = ['name', 'referrai', 'rectifyclip', 'logpulse', 'vuln-triage', 'intentbridge', 'floorplan-rlvr', 'quill', 'hackforge'];

/** `art`: the side of the room the artwork is on. `ground`: the colour behind the flat version of it. */
export const ROOMS = {
  name: { art: 'left', ground: '#F3F5F8' },
  referrai: { art: 'right', ground: '#FFFFFF' },
  rectifyclip: { art: 'left', ground: '#AEBDF2' },
  logpulse: { art: 'right', ground: '#0C1230' },
  'vuln-triage': { art: 'left', ground: '#0C1230' },
  intentbridge: { art: 'right', ground: '#D9F24A' },
  'floorplan-rlvr': { art: 'left', ground: '#AEBDF2' },
  quill: { art: 'right', ground: '#1B2FE6' },
  hackforge: { art: 'left', ground: '#1B2FE6' },
};

/** Column and row of a room, counted from the top left. The route runs right, then back left, then right. */
export function place(slug) {
  const i = ROUTE.indexOf(slug),
    row = Math.floor(i / 3);
  return { i, row, col: row === 1 ? 2 - (i % 3) : i % 3 };
}
