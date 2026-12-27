// The shape of every poster in one colour, as large as a wall. Zoom lays it behind the words of a project page.
const lines = (list, width) => list.map(([a, b, c, d]) => `<path d="M${a} ${b}L${c} ${d}" stroke-width="${width}"/>`).join('');
const range = (n) => Array.from({ length: n }, (_, i) => i);
const SHAPES = {
  referrai: () =>
    range(3)
      .map((k) => {
        const y = 500 + (k - 1) * 330;
        return `${lines([[230, 500, 640, y]], 46)}<circle cx="640" cy="${y}" r="84"/>${range(3)
          .map((j) => `${lines([[640, y, 940, y + (j - 1) * 105]], 13)}<circle cx="940" cy="${y + (j - 1) * 105}" r="30"/>`)
          .join('')}`;
      })
      .join('') + '<path fill-rule="evenodd" d="M230 270a230 230 0 1 0 1 0zM230 400a100 100 0 1 1-1 0z"/>',
  rectifyclip: () => {
    const at = (a, b) => [500 + (a - 0.5) * 900 * (0.62 + 0.38 * b), 60 + 880 * b].map((n) => n.toFixed(0)).join(' '),
      quad = (a, b, c, d) => `M${at(a, b)}L${at(c, b)}L${at(c, d)}L${at(a, d)}Z`;
    return `<path fill-rule="evenodd" d="${quad(0, 0, 1, 1)}${range(12)
      .map((n) => quad(0.05 + (n % 3) * 0.31, 0.04 + Math.floor(n / 3) * 0.237, 0.33 + (n % 3) * 0.31, 0.235 + Math.floor(n / 3) * 0.237))
      .join('')}"/>`;
  },
  logpulse: () =>
    lines(
      range(25).map((i) => {
        const h = 40 + 60 * Math.abs(Math.sin(i * 1.7)) + 400 * Math.exp(-(((i - 15) / 2.6) ** 2));
        return [20 + i * 40, 500 - h, 20 + i * 40, 500 + h];
      }),
      22,
    ),
  'vuln-triage': () => `<circle cx="420" cy="420" r="320" fill="none" stroke-width="80"/>${lines([[650, 650, 960, 960]], 110)}${lines([[240, 320, 560, 320], [200, 420, 640, 420], [240, 520, 500, 520]], 40)}`,
  intentbridge: () => {
    const cable = (x) => 700 - 40 - 470 * ((x - 500) / 280) ** 2;
    return `${lines([[-600, 720, 1600, 720]], 44)}${lines([[220, 170, 220, 860], [780, 170, 780, 860]], 50)}<path fill="none" stroke-width="22" d="M${range(29)
      .map((i) => `${220 + i * 20} ${cable(220 + i * 20).toFixed(0)}`)
      .join('L')}"/>${lines(range(27).map((i) => [240 + i * 20, cable(240 + i * 20), 240 + i * 20, 720]), 5)}${lines(range(12).flatMap((i) => [[220, 190, 200 - i * 28, 720], [780, 190, 800 + i * 28, 720]]), 5)}`;
  },
  'floorplan-rlvr': () =>
    `<g stroke-linecap="square">${lines([[60, 100, 940, 100], [940, 100, 940, 900], [940, 900, 430, 900], [430, 900, 430, 600], [280, 900, 60, 900], [60, 900, 60, 100], [60, 430, 200, 430], [330, 430, 600, 430], [770, 430, 940, 430], [430, 100, 430, 240], [690, 100, 690, 430]], 42)}</g>${lines([[600, 430, 720, 300], [330, 430, 230, 340], [430, 900, 330, 800]], 18)}<path fill="none" stroke-width="6" d="M770 430A170 170 0 0 0 720 300M200 430A130 130 0 0 1 230 340M280 900A150 150 0 0 1 330 800"/>`,
  quill: () => `<circle cx="450" cy="450" r="330" fill="none" stroke-width="150"/>${lines([[590, 590, 900, 900]], 150)}`,
  hackforge: () =>
    range(7)
      .map((i) => {
        const w = 940 * 0.78 ** i,
          x = 500 - w / 2,
          y = 960 - (1 - 0.78 ** i) * 230;
        return `<path fill="none" stroke-width="${(58 * 0.78 ** i).toFixed(0)}" d="M${x.toFixed(0)} ${y.toFixed(0)}V${(y - w * 0.94).toFixed(0)}H${(x + w).toFixed(0)}V${y.toFixed(0)}"/>`;
      })
      .join(''),
};
/** Lays the shape of the project into the sections of its page. */
export function mountMotifs(page) {
  const shape = SHAPES[page.dataset.slug]?.();
  if (!shape) return;
  for (const section of page.querySelectorAll('.live-arch, .why, .learned'))
    if (!section.querySelector('.motif')) section.insertAdjacentHTML('afterbegin', `<div class="motif" aria-hidden="true"><svg viewBox="0 0 1000 1000" focusable="false">${shape}</svg></div>`);
}
