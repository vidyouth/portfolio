/**
 * The HTML of the homepage and the project pages. Astro uses it to pre-render
 * every page, and the browser uses it to move between pages without a reload.
 */
import type { Profile, SiteProject } from '../lib/site';
import { place, ROOMS, ROUTE } from './rooms.js';

export const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const short = (p: Pick<SiteProject, 'title'>) => p.title.split(' – ')[0] ?? p.title;
export const projectPath = (p: Pick<SiteProject, 'slug'>) => `/projects/${p.slug}/`;

interface Room {
  art: 'left' | 'right';
  ground: string;
  says: string;
  fact: [string, string];
}
export function room(slug: string): Room {
  const r = (ROOMS as unknown as Record<string, Room | undefined>)[slug];
  if (!r) throw new Error(`Project "${slug}" has no room in src/site/rooms.js`);
  return r;
}

const external = 'target="_blank" rel="noopener"';
const paras = (xs: readonly string[]) => xs.map((x) => `<p>${esc(x)}</p>`).join('');
const list = (xs: readonly string[]) => `<ul>${xs.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;

/** The flat artwork of a project. */
const art = (slug: string, lazy = true) =>
  `<img class="art" src="/building/art/${slug}.svg" alt="" width="1600" height="2000"${lazy ? ' loading="lazy"' : ''} style="background:${room(slug).ground}">`;

/** The building as a small drawing: nine rooms, in their real places. */
function cells(projects: SiteProject[], cell: (p: SiteProject) => string, first: string): string {
  const at = (slug: string) => {
    const { row, col } = place(slug) as { row: number; col: number };
    return `style="grid-area:${row + 1}/${col + 1}"`;
  };
  return [`<li ${at('name')}>${first}</li>`, ...projects.map((p) => `<li ${at(p.slug)}>${cell(p)}</li>`)].join('');
}

/** The same drawing with every room in the colour of its artwork. */
const tile = (slug: string) => {
  const ground = room(slug).ground;
  const [g, t] = ground === '#F2452D' ? ['#FFC4B8', '--ink'] : ground === '#CFE6F5' ? ['#FFFFFF', '--ink'] : [ground, ['#3D1235', '#1F7F5C'].includes(ground) ? '--light' : '--ink'];
  return `style="--g:${g};--t:var(${t})"`;
};

/** The colours of a project page follow its room: summary, results, problems. */
const DRESS: Record<string, [string, string, string]> = {
  referrai: ['cool', 'soft', 'sky'],
  rectifyclip: ['brick', 'sky', 'soft'],
  logpulse: ['dark', 'soft', 'cool'],
  'vuln-triage': ['dark', 'cool', 'soft'],
  intentbridge: ['soft', 'cool', 'sky'],
  'floorplan-rlvr': ['brick', 'soft', 'sky'],
  quill: ['brick', 'soft', 'cool'],
  hackforge: ['leaf', 'soft', 'cool'],
};

const CAT =
  '<svg class="cat-sits" viewBox="0 0 60 50" aria-hidden="true"><path d="M20 50h27q2-6-1-15-3-7-7-11l-1-5 4-4v-6l-1-9-5 4h-4l-5-4v8l1 5 3 5-5 6q-6 8-7 16z"/><path fill="none" stroke-width="4" stroke-linecap="round" d="M24 48C10 50 7 40 14 36"/></svg>';

/** Projects in the order of the route through the building. */
export const inOrder = (projects: SiteProject[]) => [...projects].sort((a, b) => ROUTE.indexOf(a.slug) - ROUTE.indexOf(b.slug));

export function headerHtml(me: Profile): string {
  return `<a href="/" class="me">${esc(me.person.name)}</a>
  <p id="count" class="off"><svg viewBox="0 -13 51 46" aria-hidden="true"><path d="M0-1.5 5-8l20.5-4.5L46-8l5 6.5z"/>${ROUTE.map((slug) => {
    const { i, row, col } = place(slug) as { i: number; row: number; col: number };
    return `<rect data-i="${i}" x="${col * 17 + 0.5}" y="${row * 11 + 0.5}" width="16" height="10"/>`;
  }).join('')}</svg><span></span><button type="button" data-go="all">Skip to all projects</button></p>
  <nav aria-label="Sections"><a href="/#all" data-go="all">Projects</a><a href="/#work" data-go="work">Experience</a><a href="/#end" data-go="end">Contact</a></nav>`;
}

export function homeHtml(unordered: SiteProject[], me: Profile): string {
  const projects = inOrder(unordered);
  const { person } = me;
  return `
<section id="open" class="stop" data-room="name" data-side="right"><div class="pin"><div class="card">
  <div><h1>I build AI that checks its own work</h1><p>${esc(person.title)}</p></div>
  <p class="how">Each of my ${projects.length} projects is painted across a room and lines up from one spot. Scroll to find it. There is a cat in every room.</p>
  <button class="btn" data-go="first">See the projects</button></div></div></section>
<div id="tour">${projects
    .map(
      (p) => `<section class="step stop" data-room="${p.slug}" data-side="${room(p.slug).art === 'left' ? 'right' : 'left'}"><div class="pin">${art(p.slug)}<div class="card">
  <h2>${esc(short(p))}</h2><p class="says">${esc(room(p.slug).says)}</p><p class="fact"><b>${esc(room(p.slug).fact[0])}</b><span>${esc(room(p.slug).fact[1])}</span></p><a class="btn" href="${projectPath(p)}">Open project</a></div></div></section>`,
    )
    .join('')}</div>
<section id="all" aria-labelledby="all-h"><div class="whole"><ul class="cells" aria-hidden="true">${cells(
    projects,
    (p) => `<a href="${projectPath(p)}" tabindex="-1" data-slug="${p.slug}"><span>${esc(short(p))}</span></a>`,
    '',
  )}</ul></div></section>
<section class="band light" id="index"><h2 id="all-h">All projects</h2><ul id="grid">${projects
    .map((p) => `<li><a href="${projectPath(p)}">${art(p.slug)}<b>${esc(short(p))}</b><small>${esc(p.category)}, ${esc(p.when)}</small></a></li>`)
    .join('')}</ul></section>
<section id="about" class="band dark">${CAT}<h2>What are you hiring for?</h2>
  <div class="lenses" role="group" aria-label="Kind of role">${me.lenses.map((l) => `<button data-lens="${l.id}" aria-pressed="${l.id === 'ai-engineering'}">${esc(l.label)}</button>`).join('')}</div>
  <div class="lens" aria-live="polite">${me.lenses
    .map((l) => `<div data-for="${l.id}"${l.id === 'ai-engineering' ? '' : ' hidden'}><p>${esc(l.summary)}</p><a class="btn" ${external} href="${esc(l.href)}">${esc(l.label)} resume (PDF)</a></div>`)
    .join('')}</div></section>
${me.experience
  .map(
    (x) => `<section id="work" class="band soft">
  <h2>Experience</h2><div class="job"><div><h3>${esc(x.org)}</h3><p>${esc(x.role)}</p><p>${esc([[x.start, x.end].filter(Boolean).join(' to '), x.location?.toLowerCase()].filter(Boolean).join(', '))}</p>${x.project ? `<a class="btn" href="/projects/${x.project}/">Open project</a>` : ''}</div>${list(x.bullets)}</div></section>`,
  )
  .join('')}
<section id="skills" class="band sky"><h2>Skills, and where I used them</h2>
  <div class="proofs"><div id="groups">${me.skills
    .map(
      (g) => `<section><h3>${esc(g.name)}</h3><div>${g.skills
        .map((s) => (s.used.length ? `<button aria-pressed="false" data-used="${s.used.join(' ')}">${esc(s.name)}</button>` : `<span>${esc(s.name)}</span>`))
        .join('')}</div></section>`,
    )
    .join('')}</div>
  <div class="map3"><ul id="row">${cells(projects, (p) => `<a href="${projectPath(p)}" data-slug="${p.slug}" ${tile(p.slug)}>${esc(short(p))}</a>`, '<span></span>')}</ul>
  <p id="proof" aria-live="polite">Choose a skill and the rooms that use it light up.</p></div></div></section>
<section id="edu" class="band light">
  <div><h2>Education</h2>${me.education.map((d) => `<h3>${esc(d.school)}</h3><p>${esc(d.degree)}. ${esc([d.end, d.details?.join(', ')].filter(Boolean).join('. '))}.</p>`).join('')}</div>
  <div><h2>Certifications</h2>${me.certifications.map((c) => `<h3>${esc(c)}</h3>`).join('')}</div></section>
<section id="end" data-room="name"><div class="panel"><h2>Get in touch</h2>
  <form method="post" action="/api/contact" data-sitekey="${esc(me.turnstileSiteKey)}">
    <label>Name<input id="f-name" name="name" required minlength="2" maxlength="100" autocomplete="name" aria-describedby="e-name"></label><p class="err" id="e-name"></p>
    <label>Email<input id="f-email" name="email" type="email" required maxlength="254" autocomplete="email" aria-describedby="e-email"></label><p class="err" id="e-email"></p>
    <label>Message<textarea id="f-message" name="message" required minlength="10" maxlength="5000" aria-describedby="e-message"></textarea></label><p class="err" id="e-message"></p>
    <div class="trap" aria-hidden="true"><label>Leave this empty<input name="website" tabindex="-1" autocomplete="off"></label></div>
    <div id="check"></div>
    <button class="btn">Send message</button><p id="sent" role="status"></p>
  </form></div></section>
<footer id="foot"><span>${esc(person.name)}, ${esc(person.location)}</span><span><a href="${esc(person.links.github)}" ${external}>GitHub</a> <a href="${esc(person.links.linkedin)}" ${external}>LinkedIn</a></span></footer>`;
}

const REFERRAI_RESULTS = `<div id="bank"></div>
<div class="facts"><div><b>149</b>test functions, on real PostgreSQL</div><div><b>16</b>database tables</div><div><b>3</b>machine-learning models</div><div><b>0</b>overdrafts under concurrency</div></div>
<p class="foot">The models were measured on synthetic data, which checks the pipeline rather than real-world accuracy. The project has no real users or production traffic.</p>`;

export function projectHtml(unordered: SiteProject[], p: SiteProject): string {
  const projects = inOrder(unordered);
  const i = projects.findIndex((q) => q.slug === p.slug);
  const prev = projects.at(i - 1) ?? p;
  const next = projects[(i + 1) % projects.length] ?? p;
  const [sum, results, fixes] = DRESS[p.slug] ?? ['dark', 'soft', 'cool'];
  const [name, ...rest] = p.title.split(' – ');
  const door = (q: SiteProject, label: string) => `<a href="${projectPath(q)}">${art(q.slug)}<span>${label}<b>${esc(short(q))}</b></span></a>`;
  return `<header id="hero" data-room="${p.slug}" data-side="${room(p.slug).art === 'left' ? 'right' : 'left'}">${art(p.slug, false)}<div class="card">
  <h1>${rest.length ? `<span class="known">${esc(name)} – </span>${esc(rest.join(' – '))}` : esc(p.title)}</h1><p class="how">${esc(p.tagline)}</p>
  <div class="row"><a class="btn" href="#how" id="toarch">See how it works</a>${p.links.repositories.map((u, n) => `<a class="btn line" href="${esc(u)}" ${external}>GitHub${n ? ` ${n + 1}` : ''}</a>`).join('')}<a class="btn line" id="back" href="/">All projects</a></div></div></header>
  <section class="band ${sum}" id="sum"><p class="lead">${esc(p.headline)}</p><dl><div><dt>When</dt><dd>${esc(p.when)}</dd></div><div><dt>Type</dt><dd>${esc(p.category)}</dd></div><div><dt>Team</dt><dd>${esc(p.team)}</dd></div></dl></section>
  <section class="band light"><div class="say"><h2>The problem</h2><div>${paras(p.problem)}</div></div><div class="say"><h2>What it does</h2><div>${paras(p.overview)}</div></div></section>
  <section class="band light live-arch" id="how"><h2>How it works</h2><p>${esc(p.summary)}</p><p>Scroll to follow the data. Choose any component to open it.</p><div id="live"><noscript><img src="/data/projects/${p.slug}/architecture.svg" alt="Architecture diagram of ${esc(short(p))}"></noscript></div></section>
  <section class="band ${results}"><div id="results">${p.slug === 'referrai' ? REFERRAI_RESULTS : ''}</div></section>
  <section class="band light"><div class="say"><h2>My part</h2><div>${paras(p.contributions.intro)}${list(p.contributions.items)}</div></div></section>
  ${
    p.challenges.length
      ? `<section class="band ${fixes}"><h2>What went wrong, and the fix</h2><div class="fixes">${p.challenges
          .map((c) => `<article><h3>${esc(c.title)}</h3><p>${esc(c.problem)}</p><p>${esc(c.fix)}</p>${c.lesson ? `<p class="lesson">${esc(c.lesson)}</p>` : ''}</article>`)
          .join('')}</div></section>`
      : ''
  }
  <section class="band light"><div class="say"><h2>Decisions</h2><dl class="why">${p.decisions.map((d) => `<div><dt>${esc(d.decision)}</dt><dd>${esc(d.reasoning)}</dd></div>`).join('')}</dl></div>
  <div class="say"><h2>Limits</h2><div>${list(p.limitations)}</div></div></section>
  <footer id="next">${CAT}${door(prev, 'Previous')}${door(next, 'Next')}</footer>`;
}
