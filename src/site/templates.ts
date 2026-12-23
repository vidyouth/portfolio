/**
 * The HTML of the homepage and the project pages. Astro uses it to pre-render
 * every page, and the browser uses it to move between pages without a reload.
 */
import type { Profile, SiteProject } from '../lib/site';
import { ICONS, PAGE } from './icons.js';

export const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const short = (p: Pick<SiteProject, 'title'>) => p.title.split(' – ')[0] ?? p.title;
export const projectPath = (p: Pick<SiteProject, 'slug'>) => `/projects/${p.slug}/`;

interface Icon {
  back: string;
  icon: string;
}
const icon = (slug: string): Icon => {
  const i = (ICONS as Record<string, Icon>)[slug];
  if (!i) throw new Error(`Project "${slug}" has no icon in src/site/icons.js`);
  return i;
};

export function pageColours(p: SiteProject): string {
  const [c, i] = (PAGE as Record<string, string[]>)[p.slug] ?? [icon(p.slug).back, icon(p.slug).icon];
  return `--c:${c};--i:${i}`;
}

/** An empty space on the page that a 3D case sits in. Without WebGL it shows the project's colour. */
const slot = (slug: string, kind: string) =>
  `<span class="slot" data-c data-kind="${kind}" data-slug="${slug}" style="--c:${icon(slug).back}"></span>`;

const external = 'target="_blank" rel="noopener"';

export function homeHtml(projects: SiteProject[], me: Profile): string {
  const { person } = me;
  const count = projects.length;
  return `
<section id="open" class="pad">
  <div class="top"><b>${esc(person.name)}</b><nav aria-label="Sections"><button data-go="all">Projects</button><button data-go="work">Experience</button><button data-go="end">Contact</button></nav></div>
  <div><h1>I build AI that checks its own work</h1><p>${esc(person.title)}. ${count} projects, from research to full products. Scroll to meet them one at a time.</p><button class="btn" data-go="first">See the projects</button></div>
</section>
<div id="tour">${projects
    .map(
      (p) => `<section class="step" data-slug="${p.slug}"><div class="pad">
  <div><h2>${esc(short(p))}</h2><p class="tag">${esc(p.tagline)}</p><p class="res">${esc(p.headline)}</p><a class="btn" href="${projectPath(p)}">Open project</a></div>
  <a href="${projectPath(p)}" tabindex="-1" aria-hidden="true">${slot(p.slug, 'tour')}</a></div></section>`,
    )
    .join('')}</div>
<section id="all" class="sec pad"><h2>All projects</h2><ul id="grid">${projects
    .map((p) => `<li><a href="${projectPath(p)}">${slot(p.slug, 'grid')}<span>${esc(short(p))}</span><small>${esc(p.category)}, ${esc(p.when)}</small></a></li>`)
    .join('')}</ul></section>
${me.experience
  .map(
    (x) => `<section id="work" class="sec pad">
  <div><h2>Experience</h2><h3>${esc(x.role)}, ${esc(x.org)}</h3><p class="dim">${esc([[x.start, x.end].filter(Boolean).join(' to '), x.location?.toLowerCase()].filter(Boolean).join(', '))}</p><ul>${x.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul></div>
  ${x.project ? `<a href="/projects/${x.project}/" aria-label="Open the ${esc(x.org)} project">${slot(x.project, 'work')}</a>` : ''}</section>`,
  )
  .join('')}
<section id="skills" class="sec pad"><h2>Skills, and where I used them</h2>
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
    .join('')}</div>
  <p id="proof" aria-live="polite">Choose a skill to light up the projects that use it.</p>
  <ul id="row">${projects.map((p) => `<li><a href="${projectPath(p)}" data-slug="${p.slug}">${slot(p.slug, 'row')}${esc(short(p))}</a></li>`).join('')}</ul></section>
<section id="edu" class="sec pad">
  <div><h2>Education</h2>${me.education.map((d) => `<h3>${esc(d.degree)}</h3><p>${esc([d.school, d.end, d.details?.join(', ')].filter(Boolean).join('. '))}.</p>`).join('')}</div>
  <div><h2>Certifications</h2><ul>${me.certifications.map((c) => `<li>${esc(c)}</li>`).join('')}</ul></div></section>
<section id="end" class="sec pad"><div><h2>Get in touch</h2>
  <form method="post" action="/api/contact" data-sitekey="${esc(me.turnstileSiteKey)}">
    <label>Name<input name="name" required minlength="2" maxlength="100" autocomplete="name" aria-describedby="e-name"></label><p class="err" id="e-name"></p>
    <label>Email<input name="email" type="email" required maxlength="254" autocomplete="email" aria-describedby="e-email"></label><p class="err" id="e-email"></p>
    <label>Message<textarea name="message" required minlength="10" maxlength="5000" aria-describedby="e-message"></textarea></label><p class="err" id="e-message"></p>
    <div class="trap" aria-hidden="true"><label>Leave this empty<input name="website" tabindex="-1" autocomplete="off"></label></div>
    <div id="check"></div>
    <button class="btn">Send message</button><p id="sent" role="status"></p>
  </form>
  <h3>Resume</h3><div class="row">${me.resumes.map((r) => `<a class="btn line" ${external} href="${esc(r.href)}">${esc(r.label)}</a>`).join('')}</div></div>
  <span class="slot" id="pile"></span></section>
<footer id="foot" class="pad"><span>${esc(person.name)}, ${esc(person.location)}</span><span><a href="${esc(person.links.github)}" ${external}>GitHub</a> &nbsp; <a href="${esc(person.links.linkedin)}" ${external}>LinkedIn</a></span></footer>`;
}

const REFERRAI_RESULTS = `<div id="bank"></div>
<div class="facts"><div><b>149</b>test functions, on real PostgreSQL</div><div><b>16</b>database tables</div><div><b>3</b>machine-learning models</div><div><b>0</b>overdrafts under concurrency</div></div>
<p class="foot">The models were measured on synthetic data, which checks the pipeline rather than real-world accuracy. The project has no real users or production traffic.</p>`;

export function projectHtml(projects: SiteProject[], p: SiteProject): string {
  const i = projects.findIndex((q) => q.slug === p.slug);
  const prev = projects.at(i - 1) ?? p;
  const next = projects[(i + 1) % projects.length] ?? p;
  const repos = p.links.repositories;
  return `<header id="hero" class="pad"><nav><a class="btn line" href="/">All projects</a></nav>
  <div id="intro"><h1>${esc(p.title)}</h1><p class="tag">${esc(p.tagline)}</p>
  <dl><dt>When</dt><dd>${esc(p.when)}</dd><dt>Type</dt><dd>${esc(p.category)}</dd><dt>Team</dt><dd>${esc(p.team)}</dd><dt>Result</dt><dd>${esc(p.headline)}</dd></dl>
  <div class="row"><a class="btn" href="#how" id="toarch">See how it works</a>${repos.map((u, n) => `<a class="btn line" href="${esc(u)}" ${external}>GitHub${n ? ` ${n + 1}` : ''}</a>`).join('')}</div></div></header>
  <section class="band pad"><div class="two"><div><h2>The problem</h2>${p.problem.map((x) => `<p>${esc(x)}</p>`).join('')}</div><div><h2>What it does</h2>${p.overview.map((x) => `<p>${esc(x)}</p>`).join('')}</div></div></section>
  <section class="band pad live-arch" id="how"><h2>How it works</h2><p>${esc(p.summary)}</p><p style="margin-top:10px;color:var(--dim)">Scroll to follow the data. Choose any component to open it.</p><div id="live"><noscript><img src="/data/projects/${p.slug}/architecture.svg" alt="Architecture diagram of ${esc(short(p))}"></noscript></div></section>
  <section class="band pad"><div id="results">${p.slug === 'referrai' ? REFERRAI_RESULTS : ''}</div></section>
  <footer class="band pad" id="next"><a href="${projectPath(prev)}"><small>Previous</small>${esc(short(prev))}</a><a href="${projectPath(next)}" style="text-align:right"><small>Next</small>${esc(short(next))}</a></footer>`;
}
