// Ways to show, on the cover of Original, that the site can change its look. One of them will stay; until it is chosen only a preview shows them.
// Every one is made of the looks themselves, opens the picker or wears the look you press, and leaves with the first look you choose.
import { ORIGINAL, OUTFITS } from '../outfits/list';

const ALL = [{ id: '', name: ORIGINAL }, ...OUTFITS],
  calm = matchMedia('(prefers-reduced-motion: reduce)').matches,
  look = (o) => o.id || 'original';
const make = (tag, className, more = {}) => Object.assign(document.createElement(tag), { className, ...more });

/** Calls `turn(n)` again and again while the cover can be seen. Returns a function that ends it. */
function each(cover, every, turn, first = every) {
  let n = 0,
    next = 0;
  const go = () => {
    if (
      !document.hidden &&
      !document.documentElement.matches('.loading, .changing, [data-struck]') &&
      scrollY < cover.clientHeight * 0.4 &&
      !cover.closest('[hidden]')
    )
      turn(n++);
    next = setTimeout(go, every);
  };
  next = setTimeout(go, first);
  return () => clearTimeout(next);
}

/** The corner of the page is turned up, and another look lies under it. */
function corner(cover, { offer }) {
  const el = make('button', 'invite corner', {
    type: 'button',
    innerHTML: `<span class="under">${OUTFITS.map((o) => `<i data-look="${o.id}"></i>`).join('')}</span><span class="flap"></span><b>7 looks</b>`,
  });
  el.setAttribute('aria-label', 'Change the look. There are seven.');
  el.onclick = () => offer(true);
  cover.append(el);
  const pics = [...el.querySelectorAll('i')],
    turn = (n) => pics.forEach((p, i) => p.classList.toggle('on', i === n % pics.length));
  turn(0);
  return calm ? null : each(cover, 2400, (n) => turn(n + 1));
}

/** All seven side by side under the introduction. */
function row(cover, { wear }) {
  const el = make('div', 'invite row7', {
    innerHTML: `<p>One site, seven looks. Try one.</p>${ALL.map((o) => `<button type="button" data-look="${look(o)}" data-id="${o.id}" aria-label="${o.name}"><i></i><span>${o.name}</span></button>`).join('')}`,
  });
  el.setAttribute('role', 'group');
  el.setAttribute('aria-label', 'Looks');
  el.onclick = (ev) => pick(ev, wear);
  cover.querySelector('.cover').append(el);
  const all = [...el.querySelectorAll('button')];
  return calm ? null : each(cover, 1100, (n) => all.forEach((b, i) => b.classList.toggle('on', i === (n % 9) + 1)));
}
const pick = (ev, wear) => {
  const b = ev.target.closest('button');
  if (b) wear(b.dataset.id, { x: ev.clientX || innerWidth / 2, y: ev.clientY || innerHeight / 2 });
};

/** The name has seven letters and there are seven looks: each letter wears one. */
function letters(cover, { wear }) {
  const mast = cover.querySelector('.mast'),
    el = make('div', 'invite mast letters'),
    text = mast.firstChild;
  el.setAttribute('role', 'group');
  el.setAttribute('aria-label', 'Looks');
  el.innerHTML = `${[...text.data].map((ch, i) => `<button type="button" data-look="${look(ALL[i % ALL.length])}" data-id="${ALL[i % ALL.length].id}" aria-label="${ALL[i % ALL.length].name}">${ch}</button>`).join('')}`;
  const note = make('p', 'invite note', { textContent: 'Seven letters, seven looks. Press one.' });
  // on a phone the building stands on the name, so the words go under the button
  matchMedia('(max-aspect-ratio: 19/20)').matches ? cover.querySelector('.cover').append(note) : el.append(note);
  el.onclick = (ev) => pick(ev, wear);
  mast.after(el);
  const all = [...el.querySelectorAll('button')];
  const lay = () => {
    const box = mast.getBoundingClientRect(),
      range = document.createRange();
    el.style.width = `${box.width}px`;
    el.style.height = `${box.height}px`;
    all.forEach((b, i) => {
      range.setStart(text, i);
      range.setEnd(text, i + 1);
      const r = range.getBoundingClientRect();
      if (r.width) Object.assign(b.style, { left: `${r.left - box.left}px`, width: `${r.width}px` });
    });
  };
  const watch = new ResizeObserver(lay);
  watch.observe(mast);
  // one letter after the other, then a rest
  const stop = calm ? null : each(cover, 900, (n) => all.forEach((b, i) => b.classList.toggle('on', i === (n % 11) - 1)), 1500);
  if (calm) all.forEach((b) => b.classList.add('on'));
  return () => {
    stop?.();
    watch.disconnect();
  };
}

/** Now and then a pane of glass slides over the page to the button, and through it you see another look. */
function pane(cover) {
  if (calm) return null;
  const el = make('div', 'invite pane', { innerHTML: '<div><i></i></div>' }),
    glass = el.firstChild,
    pic = glass.firstChild,
    button = document.querySelector('#wearing');
  el.setAttribute('aria-hidden', 'true');
  document.body.append(el);
  const show = (n) => {
    const name = OUTFITS[n % OUTFITS.length].id,
      img = new Image();
    pic.dataset.large = name;
    img.src = getComputedStyle(pic).backgroundImage.slice(5, -2);
    img.decode().then(
      () => {
        const how = { duration: 2300, easing: 'cubic-bezier(0.45, 0, 0.4, 1)' };
        el.classList.add('on');
        glass.animate({ transform: ['translateX(-60vw) skewX(-10deg)', 'translateX(112vw) skewX(-10deg)'] }, how).finished.then(
          () => el.classList.remove('on'),
          () => {},
        );
        pic.animate({ transform: ['skewX(10deg) translateX(60vw)', 'skewX(10deg) translateX(-112vw)'] }, how);
        button.animate({ transform: ['none', 'scale(1.16)', 'none', 'scale(1.07)', 'none'] }, { duration: 900, delay: 1700, easing: 'ease-out' });
      },
      () => {},
    );
  };
  return each(cover, 7000, show, 2600);
}

const WAYS = [corner, row, letters, pane];
/** Puts up number `n` (from 1) on the cover. `site` is { offer(open), wear(theme, from) }. Returns a function that takes it away. */
export function invite(n, cover, site) {
  const stop = WAYS[n - 1]?.(cover, site);
  return () => {
    stop?.();
    document.querySelectorAll('.invite').forEach((el) => el.remove());
  };
}
