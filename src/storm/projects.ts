/** What each poster says beside its artwork. Facts come from src/content/projects. */
export interface Poster {
  name: string;
  /** What it is, in one breath. */
  line: string;
  /** Where the text card sits on a wide screen. */
  side: 'left' | 'right';
  bg: string;
  fg: string;
  card: string;
  cardFg: string;
  /** Large figure and what it counts. */
  figure: [string, string];
  hint: string;
  controls: string;
}
const Y = '#ffe600';
const K = '#0b0a10';
const L = '#b9a2ff';
const M = '#ff2e93';
const W = '#ffffff';
const btn = (attr: string, label: string, on = false) => `<button type="button" ${attr} aria-pressed="${on}">${label}</button>`;

export const POSTERS: Record<string, Poster> = {
  referrai: {
    name: 'ReferrAI',
    line: 'It pays the right person for a referral, and explains every score.', side: 'right', bg: Y, fg: K, card: K, cardFg: W,
    figure: ['149', 'tests. Count the tips: there are 149'],
    hint: 'Point at a tip. Commission runs back along the branch it came from.',
    controls: '',
  },
  rectifyclip: {
    name: 'RectifyCLIP',
    line: 'Tilt the camera and AI misreads the building. Can straightening the photo fix it?', side: 'left', bg: L, fg: K, card: K, cardFg: W,
    figure: ['73.5%', 'of the lost accuracy comes back when a 5° tilt is straightened'],
    hint: '',
    controls: `<div class="keys" role="group" aria-label="Camera tilt">${btn('data-deg="0"', '0°')}${btn('data-deg="5"', '5°')}${btn('data-deg="35"', '35°')}</div><div class="keys">${btn('data-flat', 'Straighten it')}</div>`,
  },
  logpulse: {
    name: 'LogPulse',
    line: 'Reads millions of log lines and shows you the few that matter.', side: 'right', bg: K, fg: W, card: W, cardFg: K,
    figure: ['0.92', 'AUC for rating severity in the first five minutes'],
    hint: '',
    controls: `<div class="keys" role="group" aria-label="Filter the static">${btn('data-step="0"', '883,778 errors', true)}${btn('data-step="1"', '52,007 clues')}${btn('data-step="2"', '991 incidents')}</div>`,
  },
  'vuln-triage': {
    name: 'Vuln Triage',
    line: 'Finds the dangerous line in C code and says what is wrong with it.', side: 'right', bg: M, fg: K, card: K, cardFg: W,
    figure: ['3,125', 'labelled pairs in the dataset I built'],
    hint: 'An example function, written for this page.',
    controls: `<div class="keys">${btn('data-run', 'Strike again')}${btn('data-patch', 'Patch it')}</div>`,
  },
  intentbridge: {
    name: 'IntentBridge',
    line: 'Turns a vague request into a clear one by asking what is missing.', side: 'right', bg: K, fg: W, card: L, cardFg: K,
    figure: ['89.5%', 'accuracy at spotting intent, in cross-validation'],
    hint: '',
    controls: '',
  },
  'floorplan-rlvr': {
    name: 'Floor Plans',
    line: 'A small model draws homes. A strict checker marks every one.', side: 'right', bg: W, fg: K, card: Y, cardFg: K,
    figure: ['13,485', 'floor plans converted, all passing the geometry check'],
    hint: 'A sample plan. My checker measures this same distance on every plan the model writes.',
    controls: '',
  },
  quill: {
    name: 'Quill',
    line: 'Ask your PDFs a question. Every answer shows its source.', side: 'left', bg: L, fg: K, card: K, cardFg: W,
    figure: ['12 → 4', 'passages found, then kept'],
    hint: '',
    controls: `<div class="keys">${btn('data-ask', 'Ask another question')}</div>`,
  },
  hackforge: {
    name: 'HackForge',
    line: 'A crew of AI agents that has to prove its work before moving on.', side: 'left', bg: K, fg: W, card: M, cardFg: K,
    figure: ['8', 'agents, held in line by 48 tests'],
    hint: 'Put your hand on the glass.',
    controls: '',
  },
};

/** The colour that leads on a project's own page. */
export const hue = (slug: string) => { const { bg, card } = POSTERS[slug]!; return bg === K || bg === W ? card : bg; };

const CODE = [
  ['', 'int save_name(const char *src) {'],
  ['', '  char buf[16];'],
  ['', '  int n = strlen(src);'],
  ['data-fix', '  if (n >= 16) return -1;'],
  ['data-bug', '  memcpy(buf, src, n + 1);'],
  ['', '  return store(buf);'],
  ['', '}'],
];
export const code = `<pre class="code" aria-label="Example C function">${CODE.map(([a, t], i) => `<span ${a}><i>${i + 1}</i>${t!.replace(/</g, '&lt;')}</span>`).join('')}</pre>`;
export const dialog = `<div class="dialog"><p data-out>help me write something for my boss</p><div><p data-q></p><div class="keys" data-chips></div></div></div>`;
