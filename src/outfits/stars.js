// A sky full of stars behind the whole page. Drawn once; the stylesheet makes one half of them twinkle.
export function starry() {
  const all = [0, 1].map((k) => {
    const c = document.createElement('canvas');
    c.className = 'stars';
    c.setAttribute('aria-hidden', 'true');
    const d = Math.min(devicePixelRatio, 2),
      w = (c.width = innerWidth * d),
      h = (c.height = innerHeight * d),
      pen = c.getContext('2d');
    if (!pen) return c;
    for (let i = (innerWidth * innerHeight) / 9000; i > 0; i--) {
      const r = (0.4 + Math.random() ** 5 * 1.3) * d;
      pen.fillStyle = Math.random() < 0.12 ? '#ffc98a' : '#dfe8ff';
      pen.globalAlpha = 0.25 + Math.random() * (k ? 0.75 : 0.4);
      pen.beginPath();
      pen.arc(Math.random() * w, Math.random() * h, r, 0, 7);
      pen.fill();
    }
    document.body.append(c);
    return c;
  });
  return () => all.forEach((c) => c.remove());
}
