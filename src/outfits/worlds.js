// Outfits that are a place of their own. Each owns a canvas behind the homepage, which takes the place of the
// cover and of the project pages; the words and links of the page stay where they are, in front of it.
import house from './house';
import city from './street';
import posters from './wall';
import comic from './comic';
import pinball from './pinball';
import zoom from './zoom';
import { isModest, least, sharpness } from '../site/pace.js';
import { clamp } from './kit';

const MAKE = { house, zoom, city, posters, comic, pinball };

/** `about` is what a world needs to know: { projects, meshes, word, calm, area, bar, choose, enter }. `before` is where its canvas goes in the page. */
export function worlds(about, before) {
  const made = {};
  let on = null,
    age = 99;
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
    // the posters of Zoom are flat shapes and large letters: little work, and every edge shows
    const full = Math.min(devicePixelRatio, 2, Math.sqrt(5e6 / (innerWidth * innerHeight)));
    const v = {
      W: document.documentElement.clientWidth,
      H: w.canvas.clientHeight || innerHeight,
      dpr: w === made.zoom ? sharpness(full, full) : sharpness(least(), isModest() ? (w === made.house ? clamp(devicePixelRatio, 1, 1.25) : 1.1) : clamp(devicePixelRatio, 1.25, 1.75)),
    };
    v.phone = v.W / v.H < 0.95;
    v.top = about.bar.offsetHeight; // the running head lies over the canvas
    const key = Object.values(v).join();
    if (w.key === key) return;
    w.key = key;
    w.resize(v);
  }
  /** Puts away the worlds that are neither on nor `id`. */
  function away(id) {
    for (const k of Object.keys(made))
      if (k !== id && made[k] !== on) {
        made[k].canvas.remove();
        made[k].destroy();
        delete made[k];
      }
  }
  return {
    get on() {
      return on;
    },
    /** Builds a world and draws it once out of sight, so that a change does not wait for it. */
    async prepare(id) {
      if (made[id]) return;
      away(id);
      const w = make(id);
      await w.ready;
      if (made[id] !== w || w === on) return;
      size(w);
      w.frame({ p: 0, t: 0, dt: 0.016, age: 99, mouse: { x: 0, y: 0 } });
    },
    /** Shows a world, or none, and puts the others away. */
    wear(id, struck) {
      if (on && on !== made[id]) {
        on.canvas.hidden = true;
        on.live = false;
      }
      on = MAKE[id] ? make(id) : null;
      away(id);
      if (on) on.live = true;
      age = struck ? 0 : 99;
      if (on) document.documentElement.dataset.world = id;
      else delete document.documentElement.dataset.world;
    },
    /** Seconds since it was put on. */
    set age(s) {
      age = s;
    },
    /** Settles when the lettering of the world that is on has been drawn. */
    get ready() {
      return on?.ready;
    },
    /** `p` is how far down the projects you are, or null when nothing of it can be seen. */
    draw({ now, ...how }) {
      if (!on) return;
      on.canvas.hidden = how.p === null;
      if (how.p === null) return;
      size(on);
      age += how.dt;
      on.frame({ ...how, t: about.calm ? 3 : now, age });
    },
  };
}
