const project = (cls = '') => `<section class="work ${cls}"><h2>ReferrAI</h2><div class="facts"><p class="num">149</p><p class="unit">test functions, on real PostgreSQL</p><p class="when">Internship (AI/ML), May-Jul 2026</p><p>A full-stack referral and commission platform with an explainable machine-learning layer for fraud, churn, quality scoring and partner discovery.</p></div></section>`;
const NEXT = { calm: 'glass' };
const page = (look, button) => `<div class="page" data-look="${look}"${look === 'calm' ? '' : ' hidden'}>
<header><b>Vidyuth Baraneetharan</b><nav aria-label="Site"><span>About</span><span>Projects</span><span>Experience</span><span>Contact</span></nav></header>
<section class="cover"><h1><b>I build intelligent things.</b> <span>I care about how they’re designed.</span></h1><div class="intro"><p>AI/ML engineer · B.Tech CSE (AI &amp; ML), VIT Vellore. I build AI that checks its own work, from research to full products.</p><button class="flip" data-go="${NEXT[look] ?? 'calm'}">${button}</button></div></section>
${project()}</div>`;
export default ({ js, css }) => `<!DOCTYPE html>
<html lang="en" data-look="calm"><head><meta charset="utf-8"><title>After the strike: four looks</title>
<meta name="claude:search" content="An interactive page showing four ideas for what the portfolio of Vidyuth Baraneetharan becomes after a lightning strike: coloured glass, red fur, a chrome runway show and flowers. Press a name to strike the calm page and watch it change; scroll for one project in the same look.">
<meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}</style></head><body>
<canvas id="stage" aria-hidden="true"></canvas>
<main>${page('calm', 'Strike it')}${['glass', 'fur', 'show', 'bloom'].map((l) => page(l, 'Clear the sky')).join('')}</main>
<canvas id="bolt" aria-hidden="true"></canvas>
<div class="lab" role="group" aria-label="Looks to try"><span>After the strike</span>${[['glass', 'Glass'], ['fur', 'Static'], ['show', 'Showtime'], ['bloom', 'Bloom']].map(([l, n]) => `<button data-go="${l}" aria-pressed="false">${n}</button>`).join('')}<button id="sound" aria-pressed="false">Thunder</button></div>
<p id="say" class="sr" aria-live="polite"></p>
<script type="module">${js.replaceAll('</script', '<\\/script')}</script></body></html>`;
