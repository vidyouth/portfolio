/**
 * The HTML of the homepage and the project pages. Astro uses it to pre-render
 * every page, and the browser uses it to move between pages without a reload.
 */
import { about } from '../data/about';
import type { Profile, SiteProject } from '../lib/site';
import { art, name, poster } from './art';

export const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
/** The write-ups use a hyphen where print uses a dash. */
const dash = (s: unknown) => esc(s).replaceAll(' - ', ' – ');
export const short = (p: Pick<SiteProject, 'title'>) => p.title.split(' – ')[0] ?? p.title;
export const projectPath = (p: Pick<SiteProject, 'slug'>) => `/projects/${p.slug}/`;

/** The project's field colour, as CSS variables. */
export const pageColours = (p: Pick<SiteProject, 'slug'>) => {
  const { field, on } = art(p.slug);
  return `--field:${field};--on:${on}${field === '#20201e' ? `;--btn:${on};--btn-text:${field}` : ''}`;
};

/** An empty space on the page that a 3D model sits in. Without WebGL it shows a still picture. */
const slot = (slug: string, kind: string) => `<span class="slot" data-kind="${kind}" data-slug="${slug}"></span>`;

/** Display sizes follow the length of the title, so long names stay inside the page. */
const size = (title: string) => (title.length < 10 ? 'xl' : title.length < 14 ? 'l' : 'm');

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

const external = 'target="_blank" rel="noopener"';

export function homeHtml(projects: SiteProject[], me: Profile): string {
  const { person } = me;
  const count = projects.length;
  const first = person.name.split(' ')[0] ?? person.name;
  return `
<section id="open">
  <div class="block" aria-hidden="true"><span class="slot" id="tower"></span></div>
  <p class="mast">${esc(first)}</p>
  <div class="cover pad">
    <h1>I build intelligent things. <span>I care about how they’re designed.</span></h1>
    <p>${esc(person.title)}. I build AI that checks its own work, from research to full products.</p>
    <button class="btn" data-go="first">See the projects</button>
  </div>
  <p class="note-r">${count} projects, stacked as one building. Scroll to take it apart.</p>
</section>
<section id="about" class="pad">
  <h2 data-split>${esc(about.heading)}</h2>
  <div class="say">${about.text.map((t) => `<p data-split>${esc(t)}</p>`).join('')}</div>
  <figure class="f1" data-fly="26,14">${picture('stair', 'Looking down into a concrete spiral stair, half in hard sunlight', 1200, 1500, '(max-width: 760px) 70vw, 34vw')}</figure>
  <figure class="f2" data-fly="-22,30">${picture('facade', 'A concrete apartment block seen from the street, with deep shaded balconies', 1200, 1500, '(max-width: 760px) 50vw, 24vw')}</figure>
  <figure class="f3" data-fly="4,46">${picture('steps', 'A concrete stair cut by a diagonal shadow, with a terracotta block standing on it', 1200, 1500, '(max-width: 760px) 46vw, 26vw')}<figcaption>Architecture studies, modelled and rendered for this site.</figcaption></figure>
</section>
<div id="tour">${projects
    .map((p, i) => {
      const a = art(p.slug);
      return `<section class="step lay-${a.layout}${i < 3 ? ' lead' : ''}" data-slug="${p.slug}" style="${pageColours(p)}">
  <div class="back pad"><h2 class="${size(short(p))}" style="${longest(short(p))}" aria-label="${esc(short(p))}">${name(p.slug, short(p))}</h2></div>
  <div class="front pad">
    <a class="model" href="${projectPath(p)}" tabindex="-1" aria-hidden="true">${slot(p.slug, 'tour')}</a>
    <div class="what"><p class="tag">${dash(p.tagline)}</p><a class="btn" href="${projectPath(p)}" aria-label="Open project: ${esc(short(p))}">Open project</a></div>
    <p class="figure"><b>${esc(a.figure[0])}</b>${esc(a.figure[1])}</p>
    <p class="meta">${esc(p.category)}<br>${esc(p.when)}</p>
  </div></section>`;
    })
    .join('')}</div>
<section id="all" class="sec pad"><h2 data-split>All projects</h2><ul id="grid">${projects
    .map(
      (p) =>
        `<li data-reveal><a href="${projectPath(p)}"><span class="sheet"><img src="/models/${p.slug}-800.webp" width="800" height="500" alt="" loading="lazy" decoding="async">${poster(p.slug)}</span><span class="title">${esc(short(p))}</span><small>${esc(p.category)}, ${esc(p.when)}</small></a></li>`,
    )
    .join('')}</ul></section>
${me.experience
  .map(
    (x) => `<section id="work" class="sec pad">
  <h2 data-split>Experience</h2>
  <figure>${picture('terraces', 'Stacked concrete blocks with stairs climbing the outside, seen from the ground', 1100, 1650, '(max-width: 760px) 80vw, 34vw')}</figure>
  <div class="job"><h3>${esc(x.role)}, ${esc(x.org)}</h3><p>${esc([[x.start, x.end].filter(Boolean).join(' to '), x.location?.toLowerCase()].filter(Boolean).join(', '))}</p>${x.project ? `<a class="btn line" href="/projects/${x.project}/">Open the ${esc(x.org)} project</a>` : ''}</div>
  <ol>${x.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ol></section>`,
  )
  .join('')}
<section id="skills" class="sec pad"><h2 data-split>Skills, and where I used them</h2>
  <div id="groups">${me.skills
    .map(
      (g) => `<section><h3>${esc(g.name)}</h3><div>${g.skills
        .map((s) =>
          s.used.length
            ? `<button aria-pressed="false" data-used="${s.used.join(' ')}">${esc(s.name)}<sup aria-hidden="true">${s.used.length}</sup></button>`
            : `<span>${esc(s.name)}</span>`,
        )
        .join('')}</div></section>`,
    )
    .join('')}</div>
  <div class="shelf"><p id="proof" aria-live="polite">Choose a skill to light up the projects that use it. The small number says how many there are.</p>
  <ul id="row">${projects.map((p) => `<li><a href="${projectPath(p)}" data-slug="${p.slug}">${slot(p.slug, 'row')}${esc(short(p))}</a></li>`).join('')}</ul></div></section>
<section id="edu" class="sec pad"><h2 data-split>Education</h2>
  ${me.education.map((d) => `<div class="line"><p>${esc(d.end)}</p><h3>${esc(d.degree)}</h3><p>${esc([d.school, d.details?.join(', ')].filter(Boolean).join('. '))}</p></div>`).join('')}
  ${me.certifications.map((c) => `<div class="line"><p>Certification</p><h3>${esc(c)}</h3></div>`).join('')}</section>
<section id="end">
  <div class="room"><span class="slot" id="pile"></span></div>
  <div class="talk pad"><h2>Get in touch</h2>
  <form method="post" action="/api/contact" data-sitekey="${esc(me.turnstileSiteKey)}">
    <label>Name<input name="name" required minlength="2" maxlength="100" autocomplete="name" aria-describedby="e-name"></label><p class="err" id="e-name"></p>
    <label>Email<input name="email" type="email" required maxlength="254" autocomplete="email" aria-describedby="e-email"></label><p class="err" id="e-email"></p>
    <label>Message<textarea name="message" required minlength="10" maxlength="5000" aria-describedby="e-message"></textarea></label><p class="err" id="e-message"></p>
    <div class="trap" aria-hidden="true"><label>Leave this empty<input name="website" tabindex="-1" autocomplete="off"></label></div>
    <div id="check"></div>
    <button class="btn">Send message</button><p id="sent" role="status"></p>
  </form>
  <h3>Resume</h3><div class="row">${me.resumes.map((r) => `<a class="btn line" ${external} href="${esc(r.href)}">${esc(r.label)}</a>`).join('')}</div></div></section>
<footer id="foot" class="pad"><span>${esc(person.name)}, ${esc(person.location)}</span><span>Set in Heros, a Helvetica</span><span><a href="${esc(person.links.github)}" ${external}>GitHub</a> <a href="${esc(person.links.linkedin)}" ${external}>LinkedIn</a></span></footer>`;
}

const REFERRAI_RESULTS = `<div id="bank"></div>
<div class="facts"><div><b>149</b>test functions, on real PostgreSQL</div><div><b>16</b>database tables</div><div><b>3</b>machine-learning models</div><div><b>0</b>overdrafts under concurrency</div></div>
<p class="foot">The models were measured on synthetic data, which checks the pipeline rather than real-world accuracy. The project has no real users or production traffic.</p>`;

export function projectHtml(projects: SiteProject[], p: SiteProject): string {
  const i = projects.findIndex((q) => q.slug === p.slug);
  const prev = projects.at(i - 1) ?? p;
  const next = projects[(i + 1) % projects.length] ?? p;
  const repos = p.links.repositories;
  const a = art(p.slug);
  return `<header id="hero" data-slug="${p.slug}"><div class="back pad"><h1 class="${size(short(p))}" style="${longest(short(p))}" aria-label="${esc(short(p))}">${name(p.slug, short(p))}</h1></div>
  <div class="front pad"><nav><a class="btn line" href="/">All projects</a></nav>
  <div id="intro">${short(p) === p.title ? '' : `<p class="sub">${esc(p.title.slice(short(p).length + 3))}</p>`}<p class="tag">${dash(p.tagline)}</p>
  <div class="row"><a class="btn" href="#how" id="toarch">See how it works</a>${repos.map((u, n) => `<a class="btn line" href="${esc(u)}" ${external}>GitHub${n ? ` ${n + 1}` : ''}</a>`).join('')}</div></div></div></header>
  <section class="band pad facts-band"><dl><div><dt>When</dt><dd>${esc(p.when)}</dd></div><div><dt>Type</dt><dd>${esc(p.category)}</dd></div><div><dt>Team</dt><dd>${esc(p.team)}</dd></div><div><dt>Result</dt><dd>${esc(p.headline)}</dd></div></dl></section>
  <figure class="shot" data-reveal><img src="/models/${p.slug}-800.webp" srcset="/models/${p.slug}-800.webp 800w, /models/${p.slug}-1600.webp 1600w" sizes="100vw" width="1600" height="1000" alt="${esc(a.shot)}" loading="lazy" decoding="async"></figure>
  <section class="band pad story"><h2>The problem</h2>${p.problem.map((x, n) => (n ? `<p>${dash(x)}</p>` : opening(x))).join('')}</section>
  <section class="band pad does"><span class="sheet" data-reveal>${poster(p.slug)}</span><div><h2>What it does</h2>${p.overview.map((x) => `<p>${dash(x)}</p>`).join('')}</div></section>
  <section class="number pad" data-slug="${p.slug}" style="--n:${wide(a.figure[0])}"><b>${esc(a.figure[0])}</b><p>${esc(a.figure[1])}</p></section>
  <section class="band pad live-arch" id="how"><div class="lead"><h2 data-split>How it works</h2><p>${dash(p.summary)}</p><p class="hint">Scroll to follow the data. Choose any component to open it.</p></div><div id="live"><noscript><img src="/data/projects/${p.slug}/architecture.svg" alt="Architecture diagram of ${esc(short(p))}"></noscript></div></section>
  <section class="band pad"><div id="results">${p.slug === 'referrai' ? REFERRAI_RESULTS : ''}</div></section>
  <nav id="next" aria-label="More projects"><a class="big" href="${projectPath(next)}" style="${pageColours(next)}"><span class="pad"><small>Next project</small><b>${esc(short(next))}</b></span><img src="/models/${next.slug}-800.webp" srcset="/models/${next.slug}-800.webp 800w, /models/${next.slug}-1600.webp 1600w" sizes="(max-width: 760px) 100vw, 60vw" width="1600" height="1000" alt="" loading="lazy" decoding="async"></a>
  <p class="pad"><a href="${projectPath(prev)}">Previous: ${esc(short(prev))}</a><a href="/">All projects</a></p></nav>`;
}
