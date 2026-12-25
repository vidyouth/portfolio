import { LOOKS } from '../struck/page.mjs';
import { BACK, TRANSITIONS } from './transitions.js';
const ORDER = Object.values(TRANSITIONS).map((s) => s.look);
const page = (look, lay = '') => `<div class="page ${lay}" data-look="${look}"${look === 'calm' ? '' : ' hidden'}>
<header><b>Vidyuth Baraneetharan</b><nav aria-label="Site"><span>About</span><span>Projects</span><span>Experience</span><span>Contact</span></nav></header>
<section class="cover"><h1><b>I build intelligent things.</b> <span>I care about how they’re designed.</span></h1><div class="intro"><p>AI/ML engineer · B.Tech CSE (AI &amp; ML), VIT Vellore. I build AI that checks its own work, from research to full products.</p></div></section></div>`;
const names = (set) => Object.entries(set).map(([k, s]) => `<button data-play="${k}" aria-pressed="false">${s.name}</button>`).join('');
const title = 'The transitions', about = "An interactive page showing how the portfolio of Vidyuth Baraneetharan changes from one look to the next, on the site's own cover. A small building at the top right holds the eight looks, one on each floor: choose one to watch its transition. The bar at the top plays the seven transitions by name, and two ideas for the way back to the original look.";
export default ({ js, css }) => `<!DOCTYPE html>
<html lang="en" data-look="calm"><head><meta charset="utf-8"><title>${title}</title>
<meta name="claude:search" content="${about}">
<meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}</style></head><body>
<canvas id="stage" aria-hidden="true"></canvas>
<main>${page('calm')}${ORDER.map((l) => (LOOKS[l] ? page(l, LOOKS[l][1]) : '')).join('')}</main>
<div class="lab" role="group" aria-label="Transitions to play"><div class="names">${names(TRANSITIONS)}</div><div class="names back"><span>Back to Original:</span>${names(BACK)}</div><button id="slow" aria-pressed="false">Slow</button></div><div id="picker"></div>
<p id="say" class="sr" aria-live="polite"></p>
<script type="module">${js.replaceAll('</script', '<\\/script')}</script></body></html>`;
