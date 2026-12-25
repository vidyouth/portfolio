// Copies the text of a page, exactly where it stands, onto a canvas.
const WIDTH = [[62, 'extra-condensed'], [81, 'condensed'], [93, 'semi-condensed'], [106, 'normal'], [118, 'semi-expanded'], [999, 'expanded']];
/** A comic's box has a thick black edge; a pinball card has round corners and a fine line just inside. */
function panel(pen, r, s, place) {
  const line = parseFloat(s.borderTopWidth) || 0, ring = (by, w) => { pen.lineWidth = w; pen.strokeStyle = '#14100e'; pen.beginPath(); pen.roundRect(r.left + by, r.top + by, r.width - by * 2, r.height - by * 2, 3); pen.stroke(); };
  if (place === 'comic') { pen.fillRect(r.left, r.top, r.width, r.height); pen.lineWidth = line; pen.strokeStyle = s.borderTopColor; pen.strokeRect(r.left + line / 2, r.top + line / 2, r.width - line, r.height - line); return; }
  pen.save(); pen.shadowColor = '#0007'; pen.shadowBlur = 24; pen.shadowOffsetY = 10; pen.beginPath(); pen.roundRect(r.left, r.top, r.width, r.height, parseFloat(s.borderTopLeftRadius)); pen.fill(); pen.restore(); ring(4.75, 1.5);
}
export function copyWords(page, canvas, d) {
  const H = innerHeight, pen = canvas.getContext('2d');
  canvas.width = Math.round(innerWidth * d); canvas.height = Math.round(H * d);
  pen.scale(d, d); pen.textBaseline = 'alphabetic';
  // what lies under the words: a soft shade in the city, blocks of colour on the posters, boxes in the comic, cards on the pinball table, and the button
  const place = page.dataset.world, boxed = place === 'comic' || place === 'pinball', leaning = place === 'comic' ? page.querySelector('.card.on h1') : null;
  // the comic's title leans: copy it straight, and turn the pen instead
  if (leaning) leaning.style.transform = 'none';
  const lean = (on, draw) => { if (!on) return draw(); const r = leaning.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; pen.save(); pen.translate(x, y); pen.rotate((-1.5 * Math.PI) / 180); pen.translate(-x, -y); draw(); pen.restore(); };
  for (const b of page.querySelectorAll(`${boxed ? '.card.on :is(h1,.intro)' : '.card.on'}, .wall h1, .wall .intro, .card.on .flip, .cover:not(.card) .flip, .wall .flip`)) {
    const r = b.getBoundingClientRect(), s = getComputedStyle(b); if (!r.width || s.visibility === 'hidden') continue;
    if (b.matches('.card')) { const g = pen.createLinearGradient(0, r.top - 110, 0, r.bottom); g.addColorStop(0, '#0000'); g.addColorStop(0.55, '#000b'); g.addColorStop(1, '#000b'); pen.fillStyle = g; pen.fillRect(r.left, r.top - 110, r.width, r.height + 110); continue; }
    pen.fillStyle = s.backgroundColor;
    if (boxed && !b.matches('.flip')) { lean(b === leaning, () => panel(pen, r, s, place)); continue; }
    if (!b.matches('.flip')) { pen.fillRect(r.left, r.top, r.width, r.height); continue; }
    pen.beginPath(); for (const [x, y] of [[0, 0], [1, 0], [0.88, 0.46], [0.95, 0.46], [0.84, 1], [0, 1]]) pen.lineTo(r.left + x * r.width, r.top + y * r.height); pen.fill();
  }
  const walk = document.createTreeWalker(page, NodeFilter.SHOW_TEXT), range = document.createRange();
  for (let n; (n = walk.nextNode()); ) {
    if (!n.data.trim() || n.parentElement.closest('.quick, [hidden]')) continue;
    const s = getComputedStyle(n.parentElement); if (s.visibility === 'hidden') continue;
    const wide = parseFloat(s.fontStretch) || 100;
    pen.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
    pen.fontStretch = WIDTH.find(([most]) => wide <= most)[1];
    pen.letterSpacing = s.letterSpacing === 'normal' ? '0px' : s.letterSpacing;
    pen.fillStyle = s.color;
    const up = pen.measureText('H').fontBoundingBoxAscent;
    for (const m of n.data.matchAll(/\S+/g)) {
      range.setStart(n, m.index); range.setEnd(n, m.index + m[0].length);
      const r = range.getClientRects()[0];
      if (r && r.width && r.bottom > 0 && r.top < H) lean(leaning?.contains(n), () => pen.fillText(m[0], r.left, r.top + up));
    }
  }
  if (leaning) leaning.style.transform = '';
}
