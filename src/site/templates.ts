/**
 * The HTML of the homepage and the project pages. Astro uses it to pre-render
 * every page, and the browser uses it to move between pages without a reload.
 */
import { LENS_META } from '../lib/lens';
import { about } from '../data/about';
import { ORIGINAL, OUTFITS } from '../outfits/list';
import type { Profile, SiteProject } from '../lib/site';
import { playHtml } from '../storm/projects';
import { art, name, poster } from './art';

export const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
/** The write-ups use a hyphen where print uses a dash. */
const dash = (s: unknown) => esc(s).replaceAll(' - ', ' – ');
export const short = (p: Pick<SiteProject, 'title'>) => p.title.split(' – ')[0] ?? p.title;
export const projectPath = (p: Pick<SiteProject, 'slug'>) => `/projects/${p.slug}/`;

/** The project's field colour, as CSS variables. */
export const pageColours = (p: Pick<SiteProject, 'slug'>) => {
  const f = art(p.slug).field;
  return `--field:var(--f-${f});--on:var(--on-${f});--mark:var(--mark-${f},var(--terracotta));--btn:var(--btn-${f},var(--on));--btn-text:var(--btn-text-${f},var(--field))`;
};

/** An empty space on the page that a 3D model sits in. Without WebGL it shows a still picture. */
const slot = (slug: string, kind: string) => `<span class="slot" data-kind="${kind}" data-slug="${slug}"></span>`;

/** Display sizes follow the length of the title, so long names stay inside the page. */
const size = (title: string) => (title.length < 9 ? 'xl' : title.length < 14 ? 'l' : 'm');

/** Projects that stand differently from the rest in the tour, so that eight screens don't repeat one layout. */
const STAND: Record<string, string> = {
  rectifyclip: ' low',
  logpulse: ' huge',
  'vuln-triage': ' turn',
  intentbridge: ' mid',
  'floorplan-rlvr': ' huge',
  quill: ' turn',
  hackforge: ' low right',
};

/** About how wide a title is, in ems, so that it can fill a panel. */
const fit = (title: string) => (title.length * 0.47).toFixed(2);

/** Characters in the longest word of a title, so phones can fit it to the screen. */
const longest = (title: string) => `--n:${Math.max(...title.split(/[\s-]/).map((w) => w.length))}`;
/** How wide a figure is in Helvetica bold, in ems, so that it can fill the page. */
const wide = (text: string) => [...text].reduce((w, c) => w + (/\d/.test(c) ? 0.556 : c === '%' ? 0.889 : c === '=' ? 0.584 : c === 'p' ? 0.611 : 0.278) - 0.065, 0.065).toFixed(3);
/** Splits off the opening sentence, which is set larger. */
const opening = (text: string) => {
  const [, first, rest] = /^(.+?[a-z)][.!?])\s+(?=[A-Z])(.+)$/s.exec(text) ?? [];
  return first ? `<p class="opening">${dash(first)}</p><p>${dash(rest)}</p>` : `<p class="opening">${dash(text)}</p>`;
};

const picture = (name: string, alt: string, w: number, h: number, sizes: string) =>
  `<img src="/art/${name}-800.webp" srcset="/art/${name}-800.webp 800w, /art/${name}-1400.webp ${Math.min(w, 1400)}w" sizes="${sizes}" width="${w}" height="${h}" alt="${esc(alt)}" loading="lazy" decoding="async">`;

/** What the two long titles are called on their posters, where space is short. */
const NICK: Record<string, string> = { 'vuln-triage': 'Vulnerability Triage', 'floorplan-rlvr': 'Floor Plans' };
/** And on a screen in the street, where it is shorter still. */
/** In House every room does something: what its button says, and what you read when it is pressed. Every number is the project's own. */
export const TRY: Record<string, [string, string]> = {
  referrai: ['Pay a commission', 'Commissions run through three layers of checks. When 5 withdrawals of 30 hit a balance of 100 at the same moment, exactly 3 go through, every time.'],
  rectifyclip: ['Straighten the photo', 'At 5° of tilt, straightening wins back 73.5% of the lost accuracy. At 35° it gives no benefit.'],
  logpulse: ['Break something', 'On planted failures the alarm came 21.1 minutes before the first labelled failure, and 18 harmless spikes were ignored.'],
  'vuln-triage': ['Scan the code', 'It says which function is weak, which weakness it is and which lines. Choosing examples by analyzer warning made no measurable difference, and the project reports that.'],
  intentbridge: ['Send a prompt', 'Loose requests come out as structured ones. It spots the intent of 76% of 25 unseen prompts, though the raw prompts still scored higher in the end.'],
  'floorplan-rlvr': ['Draw a plan', 'A checker measures every plan. None of 300 generated plans pass it yet, and finding that before the reinforcement-learning stage is the main result so far.'],
  quill: ['Turn the pages', 'It cuts a document into passages of 500 characters, takes 12 of them forward from the search, and keeps the best 4 for the answer.'],
  hackforge: ['Run the gates', 'The agent can’t finish while tests are failing, and a guard blocks destructive commands. The hooks have 48 behaviour tests of their own.'],
};
export const BRIEF: Record<string, string> = { ...NICK, 'vuln-triage': 'Vuln Triage' };
/** What the skills section says until you choose one. */
export const PROOF = 'Choose a skill to see the projects that use it.';

const COLOURS = [
  ['', 'Paper'],
  ['dark', 'Dark'],
  ['red', 'Red'],
];
const floor = (theme: string, look: string, label: string, n: number) =>
  `<li><button type="button" class="floor" data-theme-is="${theme}" data-look="${look}" style="--n:${n}" aria-pressed="${!theme}"><span class="slab"></span><span class="front"><i class="pic"></i><b>${label}</b></span><span class="side"><i class="pic"></i></span></button></li>`;
/** Always in the running head: a button that says what the site wears, and the building it opens, with a look on every floor. */
export const pickerHtml = `<div id="picker"><button type="button" id="wearing" data-look="original" aria-expanded="false" aria-controls="looks"><i></i><b>Change <span>the look</span></b><span class="unseen">, now <span data-look-name>${ORIGINAL}</span></span></button>
<div id="looks" role="group" aria-label="Looks" hidden><ul class="block">${floor('', 'original', ORIGINAL, 0)}${OUTFITS.map((o, i) => floor(o.id, o.id, o.name, i + 1)).join('')}<li class="shaft" role="presentation" aria-hidden="true"><i class="car"></i></li></ul>
<span class="colours" role="group" aria-label="Colours of ${ORIGINAL}">${COLOURS.map(([id, label]) => `<button type="button" data-theme-is="${id}" aria-pressed="${!id}" title="${label}"><span class="unseen">${label}</span></button>`).join('')}</span></div></div>`;

const external = 'target="_blank" rel="noopener"';

/** The kinds of work somebody may be hiring for. Choosing one lights the rooms that show it. */
const ASK = `<p class="ask" role="group" aria-label="Projects by the kind of work"><span>Hiring for</span>${(['ai-engineering', 'ml-research', 'fullstack'] as const).map((l) => `<button type="button" data-lens="${l}" aria-pressed="false">${LENS_META[l].label}</button>`).join('')}</p>`;

export function homeHtml(projects: SiteProject[], me: Profile): string {
  const { person } = me;
  const first = person.name.split(' ')[0] ?? person.name;
  return `
<section id="open">
  <div class="cover pad">
    <h1>I build intelligent things. <span>I care about how they’re designed.</span></h1>
    <p class="fits" role="status"></p>
    <p class="role">${person.title.split(' · ').map((t, i) => (i ? `<span> · ${esc(t)}</span>` : esc(t))).join('')}</p>
    <p class="tip posters">Drag anywhere. Pick a poster to read it.</p>
    <p class="tip pinball">Click or tap left and right to flip. <b class="score" aria-hidden="true"></b></p>
    <div class="row"><button class="btn" data-go="tour">See the projects</button><button type="button" class="btn line" data-play>Play the tour</button>${ASK}</div>
  </div>
  <span class="slot" id="tower"></span>
  <p id="hooks" class="tip posters">${projects.map((p, i) => `<button type="button" data-hang="${i + 1}">${esc(short(p))}</button>`).join('')}<button type="button" data-hang="me">About, experience and contact</button></p>
  <ul id="plan" class="plan" aria-label="Projects in this building">${projects.map((p, i) => `<li style="--i:${i}"><a href="${projectPath(p)}" data-nick="${esc(NICK[p.slug] ?? short(p))}">${esc(short(p))}</a><i></i></li>`).join('')}</ul>
  <p class="mast" aria-hidden="true">${esc(first)}</p>
</section>
<section id="about">
  <figure data-reveal>${picture('stair', 'Looking down into a concrete spiral stair, half in hard sunlight', 1200, 1500, '(max-width: 760px) 100vw, 42vw')}</figure>
  <div class="say"><h2 data-split>${esc(about.heading)}</h2><div class="words">${about.text.map((t) => `<p>${esc(t)}</p>`).join('')}</div></div>
</section>
<section id="tour" aria-label="The projects, one page each"><ol>${projects
    .map((p) => {
      return `<li class="step ${size(short(p))}${STAND[p.slug] ?? ''}" data-slug="${p.slug}" style="${pageColours(p)};--fit:${fit(short(p))}"><i class="field"></i>
  <h2><a href="${projectPath(p)}" aria-label="${esc(short(p))}">${name(p.slug, short(p))}</a></h2>
  <div class="inside">${slot(p.slug, 'tour')}<div class="what"><p class="figure"><b>${esc(art(p.slug).figure[0])}</b>${esc(art(p.slug).figure[1])}</p><p class="meta">${esc(p.category)}, ${esc(p.when)}</p><p class="tag">${dash(p.tagline)}</p><p class="told" role="status"></p><button type="button" class="btn line try" data-try="${esc(p.slug)}">${esc(TRY[p.slug]?.[0] ?? '')}</button><a class="btn" href="${projectPath(p)}" aria-label="Open project: ${esc(short(p))}">Open project</a></div></div></li>`;
    })
    .join('')}</ol></section>
<nav id="ways" aria-label="Posters"><button type="button" data-hang="back">Back to the wall</button><button type="button" data-hang="prev">Previous</button><button type="button" data-hang="next">Next</button></nav>
<section id="all"><h2 class="unseen">All projects</h2>${ASK}<ul id="grid">${projects
    .map(
      (p) =>
        `<li data-slug="${p.slug}"><a href="${projectPath(p)}"><img src="/models/${p.slug}-800.webp" width="800" height="500" alt="" loading="lazy" decoding="async"><span class="title">${esc(short(p))}<small>${esc(p.category)}, ${esc(p.when)}</small><small class="label">${esc(p.headline)}</small></span>${poster(p.slug, 'wall')}</a></li>`,
    )
    .join('')}</ul></section>
<section id="work" class="sec pad"><h2 data-split>Experience</h2>
${me.experience
  .map(
    (x) => `<div class="entry${x.project ? ' job' : ''}"${x.project ? ` style="${pageColours({ slug: x.project })}" data-slug="${x.project}"` : ''}><div><p>${esc([[x.start, x.end].filter(Boolean).join(' to '), x.location?.toLowerCase()].filter(Boolean).join(', '))}</p>${x.project ? `<a class="sheet" href="/projects/${x.project}/" tabindex="-1" aria-hidden="true">${poster(x.project, 'work')}</a>` : ''}</div>
  <div><h3>${esc(x.role)}, ${esc(x.org)}</h3><ul class="bullets">${x.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>${x.project ? `<a class="btn line" href="/projects/${x.project}/">Open the ${esc(x.org)} project</a>` : ''}</div></div>`,
  )
  .join('')}
  ${me.education.map((d) => `<div class="entry"><p>Education<br>${esc(d.end)}</p><div><h3>${esc(d.degree)}</h3><p>${esc(d.school)}</p></div></div>`).join('')}
  <div class="entry"><p>Certifications</p><ul>${me.certifications.map((c) => `<li>${esc(c)}</li>`).join('')}</ul></div></section>
<section id="skills" class="sec pad"><h2 data-split>Skills</h2>
  <div class="shelf"><p id="proof" aria-live="polite">${PROOF}</p>
  <span class="slot" id="used"></span><ul id="row" class="plan">${projects.map((p, i) => `<li style="--i:${i}"><a href="${projectPath(p)}" data-slug="${p.slug}">${esc(NICK[p.slug] ?? short(p))}</a><i></i></li>`).join('')}</ul></div>
  <div id="groups">${me.skills
    .map(
      (g) => `<section><h3>${esc(g.name)}</h3><div>${g.skills
        .map((s) =>
          s.used.length
            ? `<button aria-pressed="false" data-used="${s.used.join(' ')}">${esc(s.name)}</button>`
            : `<span>${esc(s.name)}</span>`,
        )
        .join('')}</div></section>`,
    )
    .join('')}</div></section>
<section id="end">
  <div class="room"></div>
  <div class="talk pad"><h2>Get in touch</h2>
  <div class="reach"><p class="mail"><a data-mail>${me.person.mail.map(esc).join(' at ')}</a><button type="button" data-copy-mail hidden>Copy</button></p><p><a class="btn line" ${external} href="${esc(person.links.github)}">GitHub</a><a class="btn line" ${external} href="${esc(person.links.linkedin)}">LinkedIn</a></p></div>
  <form method="post" action="/api/contact" data-sitekey="${esc(me.turnstileSiteKey)}">
    <label>Name<input name="name" required minlength="2" maxlength="100" autocomplete="name" aria-describedby="e-name"></label><p class="err" id="e-name"></p>
    <label>Email<input name="email" type="email" required maxlength="254" autocomplete="email" aria-describedby="e-email"></label><p class="err" id="e-email"></p>
    <label>Message<textarea name="message" required minlength="10" maxlength="5000" aria-describedby="e-message"></textarea></label><p class="err" id="e-message"></p>
    <div class="trap" aria-hidden="true"><label>Leave this empty<input name="website" tabindex="-1" autocomplete="off"></label></div>
    <div id="check"></div>
    <button class="btn">Send message</button><p id="sent" role="status"></p>
  </form></div></section>
<footer id="foot" class="pad"><span>${esc(person.name)}, ${esc(person.location)}</span><button type="button" data-open-looks>Change the look</button><span><a href="${esc(person.links.github)}" ${external}>GitHub</a> <a href="${esc(person.links.linkedin)}" ${external}>LinkedIn</a></span></footer>`;
}

const REFERRAI_RESULTS = `<div id="bank"></div>
<div class="facts"><div><b>16</b>database tables</div><div><b>3</b>machine-learning models</div></div>
<p class="foot">The models were measured on synthetic data, which checks the pipeline rather than real-world accuracy. The project has no real users or production traffic.</p>`;

export function projectHtml(projects: SiteProject[], p: SiteProject): string {
  const i = projects.findIndex((q) => q.slug === p.slug);
  const prev = projects.at(i - 1) ?? p;
  const next = projects[(i + 1) % projects.length] ?? p;
  const repos = p.links.repositories;
  const a = art(p.slug);
  return `<header id="hero" data-slug="${p.slug}"><div class="back pad"><h1 class="${size(short(p))}" style="${longest(short(p))}" aria-label="${esc(short(p))}">${name(p.slug, short(p))}</h1></div>
  ${slot(p.slug, 'hero')}<div class="front pad"><div id="intro">${short(p) === p.title ? '' : `<p class="sub">${esc(p.title.slice(short(p).length + 3))}</p>`}<p class="tag">${dash(p.tagline)}</p><p class="told" role="status"></p>
  <div class="row"><button type="button" class="btn line try" data-try="${esc(p.slug)}">${esc(TRY[p.slug]?.[0] ?? '')}</button><a class="btn" href="#how" id="toarch">See how it works</a>${repos.map((u) => `<a class="btn line" href="${esc(u)}" ${external}>${repos.length > 1 ? esc(u.replace(/\/+$/, '').split('/').pop() ?? 'GitHub') : 'GitHub'}</a>`).join('')}</div></div></div></header>
  <section class="band pad facts-band"><dl><div><dt>When</dt><dd>${esc(p.when)}</dd></div><div><dt>Type</dt><dd>${esc(p.category)}</dd></div><div><dt>Team</dt><dd>${esc(p.team)}</dd></div><div><dt>Result</dt><dd>${esc(p.headline)}</dd></div></dl></section>
  ${playHtml(p.slug)}
  <section class="band pad story"><div><h2>The problem</h2>${p.problem.map((x, n) => (n ? `<p>${dash(x)}</p>` : opening(x))).join('')}
  <h2>What it does</h2>${p.overview.map((x) => `<p>${dash(x)}</p>`).join('')}</div><span class="sheet" data-reveal>${poster(p.slug, 'page')}</span></section>
  <section class="band pad live-arch" id="how" style="${pageColours(p)}"><div class="lead"><h2 data-split>How it works</h2><p>${dash(p.summary)}</p><p class="hint">Choose any part to open it.</p></div><div id="live"><noscript><img src="/data/projects/${p.slug}/architecture.svg" alt="Architecture diagram of ${esc(short(p))}"></noscript></div></section>
  <div class="reasons" style="${pageColours(p)}"><span class="window" aria-hidden="true"></span>${p.decisions.length ? `<section class="band pad why"><div><h2 data-split>What I chose, and why</h2><ol>${p.decisions
    .map((d) => `<li><div><h3>${esc(d.decision).replace(/[\w]+-[\w]+/g, '<span class="whole">$&</span>')}</h3><p>${dash(d.reasoning)}</p></div></li>`)
    .join('')}</ol></div></section>` : ''}
  <section class="number pad" data-slug="${p.slug}" style="--n:${wide(a.figure[0])}"><b>${esc(a.figure[0])}</b><p>${esc(a.figure[1])}</p></section></div>
  <section class="band pad outcome" style="${pageColours(p)}"><div id="results">${p.slug === 'referrai' ? REFERRAI_RESULTS : ''}</div></section>
  ${p.challenges.length ? `<section class="band pad learned"><h2 data-split>What went wrong, and what I learned</h2><div class="steps" style="--n:${p.challenges.length}">${p.challenges
    .map(
      (c, i) =>
        `<details class="entry" style="--i:${i}"><summary><span>${esc(c.title)}</span><b>${esc(c.lesson)}</b></summary><div><p>${esc(c.problem)}</p><p>${esc(c.fix)}</p></div></details>`,
    )
    .join('')}</div></section>` : ''}
  <nav id="next" aria-label="More projects"><a class="big ${size(short(next))}" href="${projectPath(next)}" data-slug="${next.slug}" aria-label="Next project: ${esc(short(next))}" style="${pageColours(next)};--fit:${fit(short(next))}"><small>Next project</small>${name(next.slug, short(next))}${slot(next.slug, 'next')}</a>
  <p class="pad"><a href="${projectPath(prev)}">Previous: ${esc(short(prev))}</a><a href="/">All projects</a></p></nav>`;
}
