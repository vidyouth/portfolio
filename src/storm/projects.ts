/** What each poster says beside its artwork. Facts come from src/content/projects. */
export interface Poster {
  name: string;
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
    name: 'ReferrAI', side: 'right', bg: Y, fg: K, card: K, cardFg: W,
    figure: ['149', 'tests, and 149 tips on this discharge'],
    hint: 'Point at a tip. Commission runs back along the branch it came from.',
    controls: '',
  },
  rectifyclip: {
    name: 'RectifyCLIP', side: 'left', bg: L, fg: K, card: K, cardFg: W,
    figure: ['<span data-read>0.614</span>', 'accuracy at this tilt'],
    hint: '',
    controls: `<div class="keys" role="group" aria-label="Camera tilt">${btn('data-deg="0"', '0°')}${btn('data-deg="5"', '5°')}${btn('data-deg="35"', '35°')}</div><div class="keys">${btn('data-flat', 'Straighten it')}</div>`,
  },
  logpulse: {
    name: 'LogPulse', side: 'right', bg: K, fg: W, card: Y, cardFg: K,
    figure: ['0.92', 'AUC for rating severity in the first five minutes'],
    hint: '',
    controls: `<div class="keys" role="group" aria-label="Filter the static">${btn('data-step="0"', '883,778 errors', true)}${btn('data-step="1"', '52,007 clues')}${btn('data-step="2"', '991 incidents')}</div>`,
  },
  'vuln-triage': {
    name: 'Vuln Triage', side: 'right', bg: M, fg: K, card: K, cardFg: W,
    figure: ['3,125', 'labelled pairs in the dataset I built'],
    hint: 'An example function, written for this page.',
    controls: `<div class="keys">${btn('data-run', 'Strike again')}${btn('data-patch', 'Patch it')}</div>`,
  },
  intentbridge: {
    name: 'IntentBridge', side: 'right', bg: K, fg: W, card: L, cardFg: K,
    figure: ['89.5%', 'accuracy at spotting intent, in cross-validation'],
    hint: '',
    controls: '',
  },
  'floorplan-rlvr': {
    name: 'Floor Plans', side: 'right', bg: Y, fg: K, card: K, cardFg: W,
    figure: ['13,485', 'floor plans converted, all passing the geometry check'],
    hint: 'A sample plan. My checker measures this same distance on every plan the model writes.',
    controls: '',
  },
  quill: {
    name: 'Quill', side: 'left', bg: L, fg: K, card: K, cardFg: W,
    figure: ['12 → 4', 'passages found, then kept'],
    hint: '',
    controls: `<div class="keys">${btn('data-ask', 'Ask another question')}</div>`,
  },
  hackforge: {
    name: 'HackForge', side: 'left', bg: K, fg: W, card: Y, cardFg: K,
    figure: ['8', 'agents, held in line by 48 tests'],
    hint: 'Put your hand on the glass.',
    controls: '',
  },
};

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
