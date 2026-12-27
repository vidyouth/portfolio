// Smooth scrolling for a mouse or a touchpad. The browser moves a page on its own clock, so whatever is drawn while it scrolls comes a little late, by more or
// less each time, and that looks like jitter. Here the page takes its step in the same frame that everything else is drawn in. A phone keeps its own scrolling,
// and so do the keyboard, the scrollbar and links: any movement that isn't ours ends this one.

const NOTCH = 60; // a wheel moves in steps of this many pixels or more; a touchpad in much smaller ones

/** True when something between the pointer and the page scrolls by itself. */
function inner(el, by) {
  for (; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
    if (el.scrollHeight <= el.clientHeight + 1) continue;
    const { overflowY, overscrollBehaviorY } = getComputedStyle(el);
    if (!/auto|scroll/.test(overflowY)) continue;
    const room = by < 0 ? el.scrollTop > 0 : el.scrollTop < el.scrollHeight - el.clientHeight - 1;
    if (room || overscrollBehaviorY !== 'auto') return true;
  }
  return false;
}

/** Takes over the wheel. Call the function it returns once a frame, before anything reads where the page is. */
export function glide() {
  let goal = null, // where the page is going, or null when it rests
    at = 0,
    pace = 0; // how quickly it gets there
  const stop = () => (goal = null);
  addEventListener(
    'wheel',
    (ev) => {
      if (ev.defaultPrevented || !ev.cancelable || ev.ctrlKey || ev.shiftKey || Math.abs(ev.deltaX) > Math.abs(ev.deltaY)) return;
      const by = ev.deltaY * [1, 33, innerHeight * 0.9][ev.deltaMode];
      if (
        !by ||
        inner(ev.target, by) ||
        getComputedStyle(document.documentElement).overflowY === 'hidden' ||
        getComputedStyle(document.body).overflowY === 'hidden'
      )
        return;
      ev.preventDefault();
      if (goal === null) at = goal = scrollY;
      else if ((goal - at) * by < 0) goal = at; // the other way: turn round at once
      goal = Math.min(document.documentElement.scrollHeight - innerHeight, Math.max(0, goal + by));
      pace = Math.abs(by) >= NOTCH ? 9 : 20;
    },
    { passive: false },
  );
  for (const type of ['pointerdown', 'keydown', 'touchstart', 'popstate']) addEventListener(type, stop, { passive: true, capture: true });
  return (dt) => {
    if (goal === null) return;
    if (Math.abs(scrollY - at) > 2) return stop();
    at += (goal - at) * (1 - Math.exp(-dt * pace));
    if (Math.abs(goal - at) < 0.4) at = goal;
    scrollTo({ top: at, behavior: 'instant' });
    if (at === goal) stop();
  };
}
