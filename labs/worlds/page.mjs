export const SETS = { six: { mirage: 'Mirage', city: 'City', rooms: 'Rooms', elastic: 'Elastic', posters: 'Posters', dial: 'Dial' }, three: { stage: 'Broadway', comic: 'Comic', pinball: 'Pinball' }, ball: { ball: 'Posters' } };
const ABOUT = {
  ball: ['a ball of posters', 'showing the portfolio of Vidyuth Baraneetharan as a ball papered with posters, which turns in every direction and opens a project from each poster'],
  six: ['six new directions', 'showing six completely different layouts for what the portfolio of Vidyuth Baraneetharan becomes after a lightning strike: a desert of giant monuments crossed in one day, a night street of giant billboards, one-colour rooms with painted words, stretching type, an endless wall of posters, and a spinning dial'],
  three: ['three more ideas', 'showing three ideas for what the portfolio of Vidyuth Baraneetharan becomes after a lightning strike: a Broadway theatre with a turning stage, an action comic whose panels slam into place, and a pinball table you can play'],
};
export default ({ js, css, calm, calmPhone, set = 'six' }) => { const WORLDS = SETS[set], [name, about] = ABOUT[set]; return `<!DOCTYPE html>
<html lang="en" data-world="calm"><head><meta charset="utf-8"><title>After the strike: ${name}</title>
<meta name="claude:search" content="An interactive page ${about}. Press a name to strike the calm page; scroll or drag to move through eight projects.">
<meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}</style></head><body>
<main><div class="calm"><picture><source media="(max-aspect-ratio:19/20)" srcset="${calmPhone}"><img src="${calm}" alt=""></picture><b class="who">Vidyuth Baraneetharan</b><div class="hello"><h1><b>I build intelligent things.</b> <span>I care about how they’re designed.</span></h1><p>AI/ML engineer · B.Tech CSE (AI &amp; ML), VIT Vellore. I build AI that checks its own work, from research to full products.</p><button class="flip" data-go="${Object.keys(WORLDS)[0]}">Strike it</button></div></div></main>
<div id="run" aria-hidden="true"></div>
<canvas id="bolt" aria-hidden="true"></canvas>
<div class="lab" role="group" aria-label="Designs to try"><div class="names">${Object.entries(WORLDS).map(([l, n]) => `<button data-go="${l}" aria-pressed="false">${n}</button>`).join('')}</div><button data-go="next" class="next">Next</button><button id="sound" aria-pressed="false">Thunder</button></div>
<p id="say" class="sr" aria-live="polite"></p>
<script type="module">${js.replaceAll('</script', '<\\/script')}</script></body></html>`; };
