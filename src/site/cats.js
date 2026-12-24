// There is a cat in every room. Click one and it answers.

/**
 * `cats` are points in the house, `look()` gives the eye, the frame and the size of the picture as last drawn,
 * and `room()` the index of the room on screen, or null when the whole house is.
 */
export function mountCats(cats, { look, room }) {
  const found = new Set(),
    bubble = document.createElement('p');
  bubble.id = 'meow';
  bubble.setAttribute('role', 'status');
  document.body.append(bubble);
  let gone = 0;

  /** The cat under a point on the screen. */
  function at(ev) {
    if (ev.target.closest?.('a, button, input, textarea, .card, #bar, .panel, .band')) return null;
    const v = look();
    if (!v) return null;
    let best = null;
    cats.forEach(([x, y, z], i) => {
      if (room() !== null && room() !== i) return;
      const k = v.eye.z / (v.eye.z - z), // where the line from the eye to the cat crosses the front of the house
        px = ((v.eye.x + (x - v.eye.x) * k - v.rect.x) / v.rect.w + 0.5) * v.w,
        py = (0.5 - (v.eye.y + (y - v.eye.y) * k - v.rect.y) / v.rect.h) * v.h + v.top,
        size = (0.5 * k * v.h) / v.rect.h,
        far = Math.hypot(ev.clientX - px, ev.clientY - py);
      if (far < Math.max(size * 1.15, ev.pointerType === 'mouse' ? 14 : 24) && (!best || far < best.far)) best = { i, far, x: px, y: py - size };
    });
    return best;
  }

  addEventListener('click', (ev) => {
    const cat = at(ev);
    if (!cat) return;
    const again = found.has(cat.i);
    found.add(cat.i);
    bubble.textContent = found.size === cats.length ? 'You found all the cats!' : again ? 'Meow again.' : `Meow! ${found.size} of ${cats.length} cats`;
    bubble.style.translate = `clamp(8px, ${cat.x}px - 50%, ${innerWidth}px - 100% - 8px) calc(${cat.y - 10}px - 100%)`;
    bubble.classList.add('on');
    clearTimeout(gone);
    gone = setTimeout(() => bubble.classList.remove('on'), 2400);
  });
  addEventListener('pointermove', (ev) => ev.pointerType === 'mouse' && document.body.classList.toggle('cat', !!at(ev)), { passive: true });
  addEventListener('scroll', () => bubble.classList.remove('on'), { passive: true });
}
