// Text and pictures that assemble as you scroll. Everything is visible without
// this file: the hidden starting states only apply once it has added .motion.

/** Wraps each word so it can rise from behind its own baseline. Screen readers still get the plain words. */
function split(el) {
  let k = 0;
  const walk = (node) => {
    for (const child of [...node.childNodes]) {
      if (child.nodeType === Node.ELEMENT_NODE) walk(child);
      else if (child.nodeType === Node.TEXT_NODE) {
        const parts = child.textContent.split(/(\s+)/).map((part) => {
          if (!part.trim()) return part;
          const word = document.createElement('span'),
            inner = document.createElement('span');
          word.className = 'w';
          inner.textContent = part;
          inner.style.setProperty('--k', k++);
          word.append(inner);
          return word;
        });
        child.replaceWith(...parts);
      }
    }
  };
  walk(el);
  // long paragraphs should not take longer to appear than headings
  el.style.setProperty('--step', `${Math.min(70, 700 / Math.max(k, 1))}ms`);
}

/** Starts the effects inside `root` and returns a function that stops them. */
export function mountMotion(root, { calm }) {
  if (calm || !('IntersectionObserver' in window)) return () => {};
  document.documentElement.classList.add('motion');
  const seen = new IntersectionObserver(
    (entries) => {
      for (const e of entries)
        if (e.isIntersecting || e.boundingClientRect.top < 0) {
          e.target.classList.add('in');
          seen.unobserve(e.target);
        }
    },
    { rootMargin: '0px 0px -12% 0px' },
  );
  for (const el of root.querySelectorAll('[data-split], [data-reveal]')) {
    if ('split' in el.dataset && !el.querySelector('.w')) split(el);
    seen.observe(el);
  }

  // Pictures travel in from the edges with your scrolling and settle into the layout.
  const flying = [...root.querySelectorAll('[data-fly]')].map((el) => ({ el, from: el.dataset.fly.split(',').map(Number) }));
  let due = false;
  const place = () => {
    due = false;
    for (const { el, from } of flying) {
      const box = el.parentElement.getBoundingClientRect();
      if (box.bottom < -200 || box.top > innerHeight * 1.5) continue;
      const top = box.top + el.offsetTop;
      const t = Math.min(1, Math.max(0, (innerHeight * 1.05 - top) / (innerHeight * 0.62)));
      const left = (1 - t) ** 2.2;
      el.style.setProperty('--x', `${(from[0] * left).toFixed(2)}vw`);
      el.style.setProperty('--y', `${(from[1] * left).toFixed(2)}vh`);
      el.style.setProperty('--open', `${(left * 46).toFixed(1)}%`);
    }
  };
  const onScroll = () => {
    if (due) return;
    due = true;
    requestAnimationFrame(place);
  };
  if (flying.length) {
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll);
    place();
  }
  return () => {
    seen.disconnect();
    removeEventListener('scroll', onScroll);
    removeEventListener('resize', onScroll);
  };
}
