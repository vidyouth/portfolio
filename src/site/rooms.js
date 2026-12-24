/** True in the copy made by scripts/preview.mjs, which has one HTML file and no server. */
export const PREVIEW = !!import.meta.env?.PUBLIC_PREVIEW;

// Which room of the building each project has. The order is the route through the building
// and matches ROOMS in scripts/building/build.py.
export const ROUTE = ['name', 'referrai', 'rectifyclip', 'logpulse', 'vuln-triage', 'intentbridge', 'floorplan-rlvr', 'quill', 'hackforge'];

/**
 * `art`: the side of the room the artwork is on. `ground`: the colour behind the flat version of it.
 * `says` and `fact`: the words under the room. The numbers are copied from the write-ups, so update them here too.
 */
export const ROOMS = {
  name: { art: 'left', ground: '#F3F5F8' },
  referrai: {
    art: 'right', ground: '#FFFFFF',
    says: 'A referral and commission platform that explains its machine-learning scores.',
    fact: ['0', 'overdrafts when withdrawals arrive at once'],
  },
  rectifyclip: {
    art: 'left', ground: '#AEBDF2',
    says: 'Does straightening a tilted photo of a building help frozen CLIP models read it?',
    fact: ['46,934', 'rows in the tilt test'],
  },
  logpulse: {
    art: 'right', ground: '#0C1230',
    says: 'Finds anomalies in system logs and groups them into incidents.',
    fact: ['0.92', 'AUC for rating severity early'],
  },
  'vuln-triage': {
    art: 'left', ground: '#0C1230',
    says: 'Flags vulnerable C and C++ functions and explains which lines are at fault.',
    fact: ['3,125', 'function pairs in the dataset'],
  },
  intentbridge: {
    art: 'right', ground: '#D9F24A',
    says: 'Turns a vague prompt into a precise one by asking for what is missing.',
    fact: ['89.5%', 'accuracy at detecting intent'],
  },
  'floorplan-rlvr': {
    art: 'left', ground: '#AEBDF2',
    says: 'A small language model that writes floor plans, scored by building-code checks.',
    fact: ['13,485', 'floor plans converted for it'],
  },
  quill: {
    art: 'right', ground: '#1B2FE6',
    says: 'Answers questions about your PDFs and cites where each answer came from.',
    fact: ['4 of 12', 'passages found are kept for the answer'],
  },
  hackforge: {
    art: 'left', ground: '#1B2FE6',
    says: 'Agents, skills and hooks that turn Claude Code into a gated build pipeline.',
    fact: ['48', 'tests on the safety hooks'],
  },
};

/** Column and row of a room, counted from the top left. The route runs right, then back left, then right. */
export function place(slug) {
  const i = ROUTE.indexOf(slug),
    row = Math.floor(i / 3);
  return { i, row, col: row === 1 ? 2 - (i % 3) : i % 3 };
}
