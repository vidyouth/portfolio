// Outfits that are a place of their own. Each owns a canvas behind the homepage, which takes the place of the
// cover and of the project pages; the words and links of the page stay where they are, in front of it.
import city from './street';
import posters from './wall';
import comic from './comic';
import pinball from './pinball';

const MAKE = { city, posters, comic, pinball };

/** `about` is what a world needs to know: { projects, meshes, word, calm, area, bar, choose }. `before` is where its canvas goes in the page. */
export function worlds(about, before) {
  const made = {};
  let on = null,
    age = 99,
    ease = 1, // less sharp on a slow device
    slow = 0;
  function make(id) {
    if (made[id]) return made[id];
    const w = (made[id] = MAKE[id](about));
    w.canvas.classList.add('world');
    w.canvas.setAttribute('aria-hidden', 'true');
    w.canvas.hidden = true;
    before.before(w.canvas);
    w.canvas.addEventListener('webglcontextlost', (ev) => ev.preventDefault());
    // pictures with lettering are drawn again once the typefaces are here
    w.ready = Promise.all(w.fonts.map((f) => document.fonts.load(f)))
      .catch(() => {})
      .then(() => made[id] === w && w.refresh());
    return w;
  }
  function size(w) {
    const v = { W: innerWidth, H: w.canvas.clientHeight || innerHeight, dpr: Math.min(devicePixelRatio, 1.5) * ease };
    v.phone = v.W / v.H < 0.95;
    v.top = about.bar.offsetHeight; // the running head lies over the canvas
    const key = Object.values(v).join();
    if (w.key === key) return;
    w.key = key;
    w.resize(v);
  }
  return {
    get on() {
      return on;
    },
    /** Builds a world and draws it once out of sight, so that a strike does not wait for it. */
    async prepare(id) {
      if (made[id]) return;
      const w = make(id);
      await w.ready;
      if (made[id] !== w || w === on) return;
      size(w);
      w.frame({ p: 0, t: 0, dt: 0.016, age: 99, mouse: { x: 0, y: 0 } });
    },
    /** Shows a world, or none. The ones that are neither on nor `next` are put away. */
    wear(id, next, struck) {
      for (const k of Object.keys(made))
        if (k !== id && k !== next) {
          made[k].canvas.remove();
          made[k].destroy();
          delete made[k];
        }
      if (on && on !== made[id]) {
        on.canvas.hidden = true;
        on.live = false;
      }
      on = MAKE[id] ? make(id) : null;
      if (on) on.live = true;
      age = struck ? 0 : 99;
      if (on) document.documentElement.dataset.world = id;
      else delete document.documentElement.dataset.world;
    },
    /** `p` is how far down the projects you are, or null when nothing of it can be seen. */
    draw({ p, dt, now, mouse }) {
      if (!on) return;
      on.canvas.hidden = p === null;
      if (p === null) return;
      slow = dt > 0.045 ? slow + 1 : 0;
      if (slow > 8 && ease > 0.45) {
        ease *= 0.75;
        slow = 0;
      }
      size(on);
      age += dt;
      on.frame({ p, dt, t: about.calm ? 3 : now, age, mouse });
    },
  };
}
