// Copies the text of a page, exactly where it stands, onto a canvas.
export function copyWords(page, canvas, d) {
  const W = innerWidth, H = innerHeight, pen = canvas.getContext('2d');
  canvas.width = Math.round(W * d); canvas.height = Math.round(H * d);
  pen.scale(d, d); pen.textBaseline = 'alphabetic';
  for (const b of page.querySelectorAll('.flip')) {
    const r = b.getBoundingClientRect();
    pen.fillStyle = getComputedStyle(b).backgroundColor;
    pen.beginPath(); for (const [x, y] of [[0, 0], [1, 0], [0.88, 0.46], [0.95, 0.46], [0.84, 1], [0, 1]]) pen.lineTo(r.left + x * r.width, r.top + y * r.height); pen.fill();
  }
  const walk = document.createTreeWalker(page, NodeFilter.SHOW_TEXT), range = document.createRange();
  for (let n; (n = walk.nextNode()); ) {
    if (!n.data.trim()) continue;
    const s = getComputedStyle(n.parentElement);
    pen.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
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
