import { LOOKS } from '../struck/page.mjs';
import { IDEAS } from './picker.js';
import { STRIKES } from './strikes.js';
const ORDER = Object.values(STRIKES).map((s) => s.look);
const page = (look, button, lay = '') => `<div class="page ${lay}" data-look="${look}"${look === 'calm' ? '' : ' hidden'}>
<header><b>Vidyuth Baraneetharan</b><nav aria-label="Site"><span>About</span><span>Projects</span><span>Experience</span><span>Contact</span></nav></header>
<section class="cover"><h1><b>I build intelligent things.</b> <span>I care about how they’re designed.</span></h1><div class="intro"><p>AI/ML engineer · B.Tech CSE (AI &amp; ML), VIT Vellore. I build AI that checks its own work, from research to full products.</p><button class="flip" data-do="next">${button}</button></div></section></div>`;
const EFFECTS = {
  title: 'The strike: eight effects',
  about: "An interactive page showing how the portfolio of Vidyuth Baraneetharan changes from one look to the next. It plays eight transitions on the site's own cover: head to toe, sparkler, skyline, hot off the press, krakoom, new planet, ricochet, and fresh sheet for the way back. Press a name to play one, or play all of them in a row.",
  bar: `<div class="names">${Object.entries(STRIKES).map(([k, s]) => `<button data-strike="${k}" aria-pressed="false">${s.name}</button>`).join('')}<button data-strike="clear" aria-pressed="false">Fresh sheet</button></div><button class="play" data-do="all">Play all</button><button id="slow" aria-pressed="false">Slow</button><button id="sound" aria-pressed="false">Thunder</button>`,
  extra: '',
};
const PICKERS = {
  title: 'The outfit picker: four ideas',
  about: "Four working ideas for how visitors choose a look for the portfolio of Vidyuth Baraneetharan: a building with an outfit on each floor, a wheel, a clothes rail and a strip of previews. Each one works on the site's own cover and plays the real change.",
  bar: `<div class="names">${Object.entries(IDEAS).map(([k, n], i) => `<button data-idea="${k}" aria-pressed="${!i}">${n}</button>`).join('')}</div><button id="slow" hidden></button><button id="sound" hidden></button>`,
  extra: '<svg class="sr" aria-hidden="true"><clipPath id="coat" clipPathUnits="objectBoundingBox"><path d="M.36 0C.42.07.58.07.64 0L.80.05C.90.09.94.2.955.34L1 .74.87.78.80.42.83 1H.17L.20.42.13.78 0 .74.045.34C.06.2.10.09.20.05z"/></clipPath></svg><div id="picker"></div>',
};
export default ({ js, css, pickers }) => { const { title, about, bar, extra } = pickers ? PICKERS : EFFECTS; return `<!DOCTYPE html>
<html lang="en" data-look="calm"><head><meta charset="utf-8"><title>${title}</title>
<meta name="claude:search" content="${about}">
<meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}</style></head><body>
<canvas id="stage" aria-hidden="true"></canvas>
<main>${page('calm', 'Strike it')}${ORDER.map((l, i) => (LOOKS[l] ? page(l, i < ORDER.length - 1 ? 'Strike again' : 'Clear the sky', LOOKS[l][1]) : '')).join('')}</main>
<div class="lab" role="group" aria-label="Ideas to try">${bar}</div>${extra}
<p id="say" class="sr" aria-live="polite"></p>
<script type="module">${js.replaceAll('</script', '<\\/script')}</script></body></html>`; };
