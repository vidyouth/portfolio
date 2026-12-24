// Results for each project, with the numbers exactly as the project reports them.
// A view is one set of bars; the buttons switch between views.

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const pct = (label, value, hot) => ({ label, value, show: value + '%', hot });
const num = (label, value, hot, d = 3) => ({ label, value, show: value.toFixed(d), hot });
const configs = (vals, hot = 2) =>
  ['Zero-shot (A0)', 'Plain retrieval (A2)', 'Full system (A4)', 'Analyzer + plain retrieval (A5)'].map((l, i) => num(l, vals[i], i === hot));

export const RESULTS = {
  logpulse: {
    title: 'Strong on planted failures, weak on real OpenStack logs',
    views: [
      {
        name: 'Planted failure',
        max: 1,
        bars: [num('Combined detectors, F1', 0.819, true), num('Best single detector, F1', 0.655)],
        note: 'The alarm fired 21.1 minutes before the first labelled failure, and 18 harmless spikes were ignored.',
      },
      {
        name: 'Real OpenStack',
        max: 1,
        bars: [num('Combined detectors, F1', 0.028, true)],
        note: 'Here the combination did not beat the best single detector. The project traces this to a gap in how the logs are labelled.',
      },
      {
        name: 'BGL supercomputer',
        max: 100,
        bars: [
          pct('Alert bursts detected', 99.1, true),
          pct('Root-cause rack correct', 96.1, true),
          pct('Alert windows flagged', 94.4, true),
          pct('High-severity ratings correct', 93, true),
          pct('Precision on flagged windows', 52.7),
        ],
        note: 'Measured on 4,747,647 log lines. About half of the flagged windows had a labelled alert, which is the weak spot.',
      },
      {
        name: 'Noise to incidents',
        log: true,
        max: 883778,
        bars: [
          { label: 'Error lines', value: 883778, show: '883,778' },
          { label: 'Clues', value: 52007, show: '52,007' },
          { label: 'Incidents to look at', value: 991, show: '991', hot: true },
        ],
        note: 'Bar lengths use a log scale. On a normal scale, the incidents bar would be too small to see.',
      },
    ],
  },
  rectifyclip: {
    title: 'Straightening the photo helps a little, until the tilt is severe',
    views: [
      {
        name: '5° tilt',
        tilt: 5,
        max: 1,
        bars: [num('Original photo', 0.614), num('Tilted', 0.584), num('Straightened', 0.606, true)],
        note: 'At a mild tilt, straightening recovers 73.5% of the lost accuracy (p = 0.0001).',
      },
      {
        name: '35° tilt',
        tilt: 35,
        max: 1,
        bars: [num('Original photo', 0.614), num('Tilted', 0.489), num('Straightened', 0.485, true)],
        note: 'At a severe tilt it gives no benefit. Training a small classifier on tilted photos beat straightening by 0.055 to 0.090.',
      },
    ],
    foot: 'Accuracy of CLIP ViT-B/32 with a single prompt. The small gain at mild tilt did not hold with stronger models.',
  },
  'vuln-triage': {
    title: 'The full system did not beat the simpler one',
    views: [
      { name: 'Accuracy', max: 1, bars: configs([0.515, 0.55, 0.565, 0.57]) },
      { name: 'Precision', max: 1, bars: configs([0.538, 0.679, 0.676, 0.684]) },
      { name: 'F1', max: 1, bars: configs([0.302, 0.297, 0.365, 0.377]) },
      { name: 'Both of a pair right', max: 1, bars: configs([0.09, 0.14, 0.15, 0.17]) },
      {
        name: 'VD-S',
        max: 1,
        bars: configs([0.99, 0.99, 0.95, 0.95]),
        note: 'VD-S counts missed vulnerabilities at a low false-alarm rate, so lower is better.',
      },
    ],
    foot: 'Choosing examples by analyzer warning (A4) made no measurable difference compared with plain retrieval (A5), p = 1.0. Tested on 100 function pairs, which limits how small a difference could be seen.',
  },
  intentbridge: {
    title: 'Good at spotting intent, but the raw prompts scored higher',
    views: [
      {
        name: 'Spotting intent',
        max: 100,
        bars: [
          pct('IntentBridge, cross-validation', 89.5, true),
          pct('IntentBridge, 25 unseen prompts', 76, true),
          pct('Claude, same 25 prompts', 92),
        ],
        note: 'Accuracy of the trained classifier that decides what kind of request it is.',
      },
      {
        name: 'Finding details',
        max: 1,
        bars: [num('F1, 75-prompt set', 0.754, true), num('F1, 25 unseen prompts', 0.685, true)],
        note: 'Timeframe was found every time (F1 1.00). Task type, tone and audience were the hardest.',
      },
      {
        name: 'Final answers',
        max: 5,
        bars: [num('Raw prompt', 4.31, false, 2), num('IntentBridge', 3.24, true, 2), num('Language model only', 3.13, false, 2)],
        note: 'Judged out of 5 on 15 prompts. The simulated users invented arbitrary answers, which over-constrained short prompts, so a study with real people is the next step.',
      },
    ],
  },
  'floorplan-rlvr': {
    title: 'The checker works. The model isn’t there yet.',
    views: [
      {
        name: 'Generated plans',
        max: 300,
        bars: [
          { label: 'Plans generated', value: 300, show: '300' },
          { label: 'Valid JSON', value: 141, show: '141' },
          { label: 'Pass the geometry check', value: 0, show: '0', hot: true },
        ],
        note: '158 of the 159 invalid plans were simply cut off. Finding this before the reinforcement-learning stage is the main result so far.',
      },
      {
        name: 'Training data',
        max: 17000,
        bars: [
          { label: 'Source floor plans', value: 17000, show: '17,000' },
          { label: 'Converted, all pass the check', value: 13485, show: '13,485', hot: true },
        ],
        note: 'The checker and reward are covered by 69 passing tests.',
      },
    ],
    foot: 'The rules are a placeholder building code, not a real jurisdiction.',
  },
  referrai: {
    title: 'Money that adds up, under pressure',
    facts: [['149', 'tests, on real PostgreSQL'], ['16', 'database tables'], ['3', 'machine-learning models'], ['0', 'overdrafts in 50 simultaneous withdrawals']],
    foot: 'The models were measured on synthetic data, which checks the pipeline rather than real-world accuracy. The project has no real users or production traffic.',
  },
  quill: {
    title: 'How it is set up. It has not been benchmarked yet.',
    facts: [['12', 'passages found per question'], ['4', 'passages kept after reranking'], ['70/30', 'meaning against exact words, in percent'], ['500', 'characters in each passage']],
    foot: 'No retrieval-quality or speed benchmark has been run yet. A labelled question set is the next step.',
  },
  hackforge: {
    title: 'Built while asleep, inside hard limits',
    facts: [['8', 'specialised agents'], ['48', 'tests on the safety hooks'], ['53', 'tasks built, mostly overnight and unattended'], ['9', 'steps from kickoff to retro']],
    foot: 'The hooks match patterns, so they reduce risk rather than guarantee safety.',
  },
};

const facts = (r) => `<div class="facts">${r.facts.map(([n, t]) => `<div><b>${esc(n)}</b><span>${esc(t)}</span></div>`).join('')}</div>`;
export function mountResults(root, spec, calm) {
  root.innerHTML = `<h2>${esc(spec.title)}</h2>${spec.views ? `<div class="keys pick" role="group" aria-label="Choose a view">${spec.views.map((v, i) => `<button type="button" data-v="${i}" aria-pressed="${!i}">${esc(v.name)}</button>`).join('')}</div><div class="bars"></div><p class="note" aria-live="polite"></p>` : facts(spec)}${spec.foot ? `<p class="small">${esc(spec.foot)}</p>` : ''}`;
  if (!spec.views) return;
  const bars = root.querySelector('.bars');
  const size = (v, b) => Math.max(b.value ? 0.6 : 0, (v.log ? Math.log10(b.value) / Math.log10(v.max) : b.value / v.max) * 100);
  const show = (i) => {
    const v = spec.views[i];
    bars.innerHTML = v.bars.map((b) => `<div class="${b.hot ? 'hot' : ''}"><i style="width:${size(v, b)}%"></i><p><span>${esc(b.label)}</span><b>${esc(b.show)}</b></p></div>`).join('');
    if (!calm) bars.querySelectorAll('i').forEach((b) => b.animate([{ width: 0 }, { width: b.style.width }], { duration: 700, easing: 'cubic-bezier(.2,.9,.2,1)' }));
    root.querySelector('.note').textContent = v.note ?? '';
    root.querySelectorAll('.pick button').forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
  };
  root.querySelector('.pick').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) show(+b.dataset.v); });
  show(0);
}
