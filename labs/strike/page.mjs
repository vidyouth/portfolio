import { LOOKS } from '../struck/page.mjs';
import { STRIKES } from './strikes.js';
const ORDER = Object.values(STRIKES).map((s) => s.look);
const page = (look, button, lay = '') => `<div class="page ${lay}" data-look="${look}"${look === 'calm' ? '' : ' hidden'}>
<header><b>Vidyuth Baraneetharan</b><nav aria-label="Site"><span>About</span><span>Projects</span><span>Experience</span><span>Contact</span></nav></header>
<section class="cover"><h1><b>I build intelligent things.</b> <span>I care about how they’re designed.</span></h1><div class="intro"><p>AI/ML engineer · B.Tech CSE (AI &amp; ML), VIT Vellore. I build AI that checks its own work, from research to full products.</p><button class="flip" data-do="next">${button}</button></div></section></div>`;
export default ({ js, css }) => `<!DOCTYPE html>
<html lang="en" data-look="calm"><head><meta charset="utf-8"><title>The strike: six ideas</title>
<meta name="claude:search" content="An interactive page for choosing how lightning changes the portfolio of Vidyuth Baraneetharan from one look to the next. It plays six transitions on the site's own cover: head to toe, implode, shatter, tear away, melt and lights out. Press a name to play one, or play all six in a row.">
<meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}
main{height:100vh}#bolt{display:none}.lab{justify-content:space-between}.names{flex:0 1 auto}.lab .play{font-weight:700}.striking .page{opacity:0}
#slow::after{content:": off"}#slow[aria-pressed=true]::after{content:": on"}
.lab button:disabled{opacity:.45;cursor:default;text-decoration:none}
@media(max-aspect-ratio:19/20){.lab{overflow-x:auto;scrollbar-width:none}.names{overflow:visible;flex:none}.lab .play{order:-1}}
</style></head><body>
<canvas id="stage" aria-hidden="true"></canvas>
<main>${page('calm', 'Strike it')}${ORDER.map((l, i) => page(l, i < 5 ? 'Strike again' : 'Clear the sky', LOOKS[l][1])).join('')}</main>
<div class="lab" role="group" aria-label="Strikes to try"><div class="names">${Object.entries(STRIKES).map(([k, s]) => `<button data-strike="${k}" aria-pressed="false">${s.name}</button>`).join('')}</div><button class="play" data-do="six">Play all six</button><button class="play" data-do="same">Same one, six times</button><button id="slow" aria-pressed="false">Slow</button><button id="sound" aria-pressed="false">Thunder</button></div>
<p id="say" class="sr" aria-live="polite"></p>
<script type="module">${js.replaceAll('</script', '<\\/script')}</script></body></html>`;
