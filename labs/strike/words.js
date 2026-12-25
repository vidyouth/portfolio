// Copies the text of a page, exactly where it stands, onto a canvas.
const WIDTH = [[62, 'extra-condensed'], [81, 'condensed'], [93, 'semi-condensed'], [106, 'normal'], [118, 'semi-expanded'], [999, 'expanded']];
export function copyWords(page, canvas, d) {
  const H = innerHeight, pen = canvas.getContext('2d');
  canvas.width = Math.round(innerWidth * d); canvas.height = Math.round(H * d);
  pen.scale(d, d); pen.textBaseline = 'alphabetic';
  // what lies under the words: a soft shade in the city, blocks of colour on the posters, and the button
  for (const b of page.querySelectorAll('.card.on, .wall h1, .wall .intro, .flip')) {
    const r = b.getBoundingClientRect(), s = getComputedStyle(b); if (!r.width || s.visibility === 'hidden') continue;
    if (b.matches('.card')) { const g = pen.createLinearGradient(0, r.top - 110, 0, r.bottom); g.addColorStop(0, '#0000'); g.addColorStop(0.55, '#000b'); g.addColorStop(1, '#000b'); pen.fillStyle = g; pen.fillRect(r.left, r.top - 110, r.width, r.height + 110); continue; }
    pen.fillStyle = s.backgroundColor;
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
      if (r && r.width && r.bottom > 0 && r.top < H) pen.fillText(m[0], r.left, r.top + up);
    }
  }
}
