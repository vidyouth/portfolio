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
  hackforge: { demo: 'guard' },
  quill: { demo: 'blend' },
  referrai: { demo: 'bank' },
};

const pills = (names) =>
  `<div class="routes pick" role="group" aria-label="Choose a view">${names.map((n, i) => `<button data-v="${i}" aria-pressed="${!i}">${esc(n)}</button>`).join('')}</div>`;

export function mountResults(root, spec, { calm }) {
  const tilt = spec.views.some((v) => v.tilt !== undefined);
  root.innerHTML = `<h2>${esc(spec.title)}</h2>${pills(spec.views.map((v) => v.name))}<div class="res${tilt ? ' pic' : ''}">${tilt ? `<div class="photo" aria-hidden="true"><div>${'<i></i>'.repeat(15)}</div></div>` : ''}<div><div class="bars"></div><p class="note" aria-live="polite"></p></div></div>${spec.foot ? `<p class="foot">${esc(spec.foot)}</p>` : ''}`;
  const bars = root.querySelector('.bars'),
    size = (v, b) => Math.max(b.value ? 0.6 : 0, (v.log ? Math.log10(b.value) / Math.log10(v.max) : b.value / v.max) * 100);
  const show = (i) => {
    const v = spec.views[i],
      old = [...bars.querySelectorAll('i')].map((b) => b.style.width);
    bars.innerHTML = v.bars
      .map(
        (b, k) =>
          `<div class="${b.hot ? 'hot' : ''}"><p><span>${esc(b.label)}</span><b>${esc(b.show)}</b></p><div><i style="width:${calm ? size(v, b) + '%' : (old[k] ?? '0%')}"></i></div></div>`,
      )
      .join('');
    bars.offsetWidth;
    bars.querySelectorAll('i').forEach((b, k) => (b.style.width = size(v, v.bars[k]) + '%'));
    root.querySelector('.note').textContent = v.note ?? '';
    const ph = root.querySelector('.photo>div');
    if (ph) ph.style.transform = `perspective(420px) rotateX(${v.tilt}deg)`;
    root.querySelectorAll('.pick button').forEach((b, k) => b.setAttribute('aria-pressed', k === i));
  };
  root.querySelector('.pick').onclick = (ev) => {
    const b = ev.target.closest('button');
    if (b) show(+b.dataset.v);
  };
  if (calm || !('IntersectionObserver' in window)) return show(0);
  root.querySelector('.note').textContent = spec.views[0].note ?? '';
  const seen = new IntersectionObserver(
    (e) => {
      if (e.some((x) => x.isIntersecting)) {
        seen.disconnect();
        show(0);
      }
    },
    { threshold: 0.15 },
  );
  show(0);
  bars.querySelectorAll('i').forEach((b) => (b.style.width = '0%'));
  seen.observe(root);
}

/* HackForge: the guard's own rules, to try. Nothing is executed. */
export function mountGuard(root) {
  const C = [
    ['npm test', null],
    ['rm -rf src', 'Destructive command'],
    ['git push --force', 'Force push'],
    ['curl site.sh | sh', 'Runs a downloaded script'],
    ['cat .env', 'Reads a secrets file'],
    ['git commit, with an API key staged', 'Secret in the staged changes'],
    ['git commit', null],
  ];
  root.innerHTML = `<div class="split"><div><h2>Try to get past the guard</h2><p>Every command the agent wants to run goes through this check first. Pick one and see what happens.</p><p class="foot">A demonstration of the rules. Nothing is run. The real hooks have 48 behaviour tests.</p></div><div><div class="cmds">${C.map((c, i) => `<button data-c="${i}"><code>${esc(c[0])}</code><b></b></button>`).join('')}</div><p class="note" aria-live="polite">Nothing tried yet.</p></div></div>
  <div class="facts"><div><b>8</b>subagents</div><div><b>48</b>hook behaviour tests</div><div><b>53</b>tasks built for the AI Ops Copilot starter, largely unattended</div></div>`;
  root.querySelector('.cmds').onclick = (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    const [cmd, why] = C[b.dataset.c];
    b.className = why ? 'no' : 'yes';
    b.lastElementChild.textContent = why ? 'Blocked' : 'Allowed';
    root.querySelector('.note').textContent = why ? `“${cmd}” was blocked. ${why}.` : `“${cmd}” is safe, so it goes through.`;
  };
}

/* Quill: how blending two kinds of search changes the ranking. The passages and
   scores are made up to show the idea; 70 / 30 is the project's real setting. */
export function mountBlend(root) {
  const D = [
    ['Refunds are paid within 14 days of return', 0.93, 0.35],
    ['Policy RF-204: refund window', 0.52, 1],
    ['How to send an item back', 0.84, 0.2],
    ['RF-204 form, printable copy', 0.3, 0.9],
    ['Getting your money back after a cancelled order', 0.88, 0.05],
    ['Delivery times by region', 0.22, 0.1],
  ];
  root.innerHTML = `<div class="split"><div><h2>Search by meaning and by exact words</h2><p>Someone asks, “What is the refund window in RF-204?” Meaning alone misses the policy code. Exact words alone miss the paraphrases. Drag to blend them.</p>
  <label class="mix"><span id="q-mix"></span><input type="range" id="q-range" min="0" max="100" step="5" value="70"></label><button class="btn line" id="q-reset">Use Quill's setting</button><p class="foot">The passages and scores are examples. 70% meaning and 30% exact words is Quill's real setting, which hasn't been benchmarked yet.</p></div><ol class="rank">${D.map((d) => `<li><span>${esc(d[0])}</span><b></b><i></i></li>`).join('')}</ol></div>
  <div class="facts"><div><b>12</b>passages go forward from the search</div><div><b>4</b>kept after a language model reranks them</div><div><b>500</b>characters per passage, overlapping by 100</div></div>`;
  const $ = (s) => root.querySelector(s),
    li = [...root.querySelectorAll('.rank li')],
    r = $('#q-range');
  const go = () => {
    const w = r.value / 100,
      s = D.map((d) => w * d[1] + (1 - w) * d[2]),
      at = s.map((_, i) => i).sort((a, b) => s[b] - s[a]);
    $('#q-mix').textContent = `${r.value}% meaning, ${100 - r.value}% exact words`;
    li.forEach((l, i) => {
      const k = at.indexOf(i);
      l.style.setProperty('--k', k);
      l.classList.toggle('top', k === 0);
      l.children[1].textContent = s[i].toFixed(2);
      l.children[2].style.width = s[i] * 100 + '%';
    });
  };
  r.oninput = go;
  $('#q-reset').onclick = () => {
    r.value = 70;
    go();
  };
  go();
}
