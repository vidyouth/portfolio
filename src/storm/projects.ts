import { seeded } from './bolt';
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
const Y = 'var(--s-yel)';
const K = 'var(--s-ink)';
const L = 'var(--s-lil)';
const M = 'var(--s-mag)';
const W = 'var(--s-wht)';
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
    line: 'A small model draws homes. A strict checker marks every one.', side: 'left', bg: W, fg: K, card: Y, cardFg: K,
    figure: ['13,485', 'floor plans converted, all passing the geometry check'],
    hint: 'A sample plan. My checker measures this same distance on every plan the model writes.',
    controls: '',
  },
  quill: {
    name: 'Quill',
    line: 'Ask your PDFs a question. Every answer shows its source.', side: 'right', bg: L, fg: K, card: K, cardFg: W,
    figure: ['12 → 4', 'passages found, then kept'],
    hint: '',
    controls: `<div class="keys">${btn('data-ask', 'Ask another question')}</div>`,
  },
  hackforge: {
    name: 'HackForge',
    line: 'A crew of AI agents that has to prove its work before moving on.', side: 'left', bg: K, fg: W, card: M, cardFg: 'var(--s-card-on, var(--s-ink))',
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

/** The torn edge that each poster arrives behind: long climb, short kickback, like a bolt on its side. */
export function jagEdge(colour: string, seed: number): string {
  const edge = (low: number, high: number) => {
    const rand = seeded(seed);
    let d = 'M0 60';
    for (let x = 0; x < 1000; ) {
      d += ` L${x.toFixed(0)} ${(low - rand() * 8).toFixed(0)}`;
      x += 70 + rand() * 90;
      d += ` L${x.toFixed(0)} ${(high + rand() * 10).toFixed(0)}`;
      x -= 10 + rand() * 22;
    }
    return `${d} L1000 60Z`;
  };
  return `<svg class="jag" viewBox="0 0 1000 58" preserveAspectRatio="none" aria-hidden="true"><path d="${edge(38, 2)}" style="fill:${colour}"/><path d="${edge(56, 22)}" style="fill:${K}"/></svg>`;
}
/** A project as a picture that you can play with. On the homepage it links to the project; on the project's own page it doesn't. */
export function playHtml(slug: string, kind: string, link: string): string {
  const x = POSTERS[slug];
  if (!x) return ''; // a new project without a scene yet
  const pale = x.cardFg !== W;
  const torn = x.bg === K ? (x.card === K || x.card === W ? Y : x.card) : x.bg;
  const body = `<section class="play ${x.side}${pale ? ' pale' : ''}" data-scene="${slug}" aria-label="${x.name}" style="--bg:${x.bg};--fg:${x.fg};--card:${x.card};--on:${x.cardFg}"><canvas aria-hidden="true"></canvas>${slug === 'vuln-triage' ? code : ''}${slug === 'intentbridge' ? dialog : ''}<div class="card"><p class="kind">${kind}</p><h2 class="line">${x.line}</h2><p class="figure"><b>${x.figure[0]}</b><span>${x.figure[1]}</span></p>${x.controls}<p class="say-it" aria-live="polite" data-say>${x.hint}</p>${link ? `<a class="btn" href="${link}">Open ${x.name}</a>` : ''}</div></section>`;
  return link ? `<div class="slotted" id="p-${slug}">${jagEdge(torn, slug.length * 13)}${body}</div>` : body;
}
