// One line that leads from the posters to the contact form. It runs down the margin,
// crosses the page along the rule under each heading, and is drawn as far as you have read.
const NS = 'http://www.w3.org/2000/svg';

export function mountThread(root, { calm }) {
  const from = root.querySelector('#work'),
    to = root.querySelector('#skills'),
    entry = root.querySelector('#work .entry'),
    shelf = root.querySelector('.shelf'), // it stays in view on wide screens, so its rule moves
    groups = root.querySelector('#groups');
  if (!from || !to || !entry || !shelf || !groups) return () => {};
  const svg = document.createElementNS(NS, 'svg'),
    path = svg.appendChild(document.createElementNS(NS, 'path'));
  svg.setAttribute('class', 'thread');
  svg.setAttribute('aria-hidden', 'true');
  root.append(svg);

  let steps = [], // [page position, length drawn by then]
    top = 0;
  const shape = () => {
    const y = scrollY,
      box = from.getBoundingClientRect(),
      house = document.documentElement.dataset.world === 'house', // there it ends where the evening begins
      end = to.getBoundingClientRect()[house ? 'top' : 'bottom'] + y,
      gutter = parseFloat(getComputedStyle(from).paddingLeft) / 2,
      left = gutter,
      right = box.right - gutter,
      across = right - left,
      r = 14;
    if (!box.width) return; // the homepage is hidden
    top = box.top + y;
    const [a, b] = [entry, innerWidth > 760 ? groups : shelf].map((el) => el.getBoundingClientRect().top + y - top + 0.5),
      h = end - top;
    svg.style.top = top + 'px';
    svg.setAttribute('width', box.right);
    svg.setAttribute('height', h);
    path.setAttribute(
      'd',
      house
        ? `M${right} 0V${a - r}q0 ${r} ${-r} ${r}H${left + r}q${-r} 0 ${-r} ${r}V${h}`
        : `M${right} 0V${a - r}q0 ${r} ${-r} ${r}H${left + r}q${-r} 0 ${-r} ${r}V${b - r}q0 ${r} ${r} ${r}H${right - r}q${r} 0 ${r} ${r}V${h}`,
    );
    const all = path.getTotalLength(),
      turn = innerHeight * 0.3; // scrolling that it takes to cross the page
    steps = [
      [0, 0],
      [a, a],
      [a + turn, a + across],
      ...(house ? [] : [[b, b + across], [b + turn, b + across * 2]]),
      [h, all],
    ];
    path.style.strokeDasharray = `${all} ${all}`;
    draw();
  };
  const draw = () => {
    const at = scrollY + innerHeight * 0.74 - top,
      last = steps.at(-1);
    if (!last) return;
    let done = calm || at >= last[0] ? last[1] : 0;
    if (!done)
      for (let i = 1; i < steps.length; i++) {
        const [p, l] = steps[i - 1],
          [q, m] = steps[i];
        if (at > p && at <= q) done = l + ((m - l) * (at - p)) / (q - p);
      }
    path.style.strokeDashoffset = last[1] - done;
  };
  const watch = new ResizeObserver(shape);
  watch.observe(root);
  addEventListener('scroll', draw, { passive: true });
  return () => {
    watch.disconnect();
    removeEventListener('scroll', draw);
    svg.remove();
  };
}
