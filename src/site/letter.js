// The i of the name beside the contact form of Zoom, as large as the page. Its dot leans towards the pointer, hops when you
// press it and gives a little nod for every letter you write.
const PULL = 170, // how hard it wants back to its place, per second squared
  DRAG = 11,
  FALL = 5200; // pixels per second squared

/** Puts the letter into `host`. Returns a function that removes it. */
export function mountLetter(host, { calm = false } = {}) {
  const letter = document.createElement('div'),
    dot = document.createElement('i'),
    form = document.querySelector('#end form');
  letter.className = 'letter';
  letter.setAttribute('aria-hidden', 'true');
  letter.append(dot);
  host.replaceChildren(letter);
  if (calm) return () => letter.remove();

  let frame = 0,
    last = 0,
    x = 0, // where the dot is, from its place, and how fast it goes
    y = 0,
    u = 0,
    v = 0,
    flat = 0, // how much a landing has pressed it
    aim = 0,
    met = false;
  const step = (now) => {
    const dt = Math.min(0.03, (now - last) / 1000 || 0.016);
    last = now;
    u += ((aim - x) * PULL - u * DRAG) * dt;
    x += u * dt;
    v += FALL * dt;
    y += v * dt;
    if (y > 0) {
      flat = Math.max(flat, Math.min(0.2, v / 9000));
      v = v > 420 ? -v * 0.42 : 0;
      y = 0;
    }
    flat *= Math.exp(-dt * 11);
    dot.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${(1 + flat).toFixed(3)}, ${(1 - flat).toFixed(3)})`;
    const still = !y && !v && Math.abs(aim - x) + Math.abs(u) * 0.05 + flat * 50 < 0.2;
    frame = still ? 0 : requestAnimationFrame(step);
  };
  const wake = () => {
      if (frame || !met) return;
      last = performance.now();
      frame = requestAnimationFrame(step);
    },
    hop = (speed) => {
      if (y > -4) v = -speed;
      wake();
    },
    lean = (ev) => {
      if (ev.pointerType !== 'mouse') return;
      const r = letter.getBoundingClientRect();
      aim = Math.max(-1, Math.min(1, (ev.clientX - r.left - r.width / 2) / innerWidth)) * r.width * 0.34;
      wake();
    },
    write = () => hop(520),
    jump = () => hop(1900);
  dot.style.transform = 'translateY(-150vh)';
  // it falls into its place when you come
  const see = new IntersectionObserver(
    ([e]) => {
      if (!e.isIntersecting || met) return;
      met = true;
      y = -innerHeight * 1.1;
      wake();
    },
    { threshold: 0.45 },
  );
  see.observe(host);
  addEventListener('pointermove', lean, { passive: true });
  dot.addEventListener('pointerdown', jump);
  form?.addEventListener('input', write);
  return () => {
    cancelAnimationFrame(frame);
    met = false;
    see.disconnect();
    removeEventListener('pointermove', lean);
    form?.removeEventListener('input', write);
    letter.remove();
  };
}
