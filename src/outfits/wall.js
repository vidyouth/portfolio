// Posters: an endless wall of posters that moves in every direction. The one you pick comes off the wall.
import * as THREE from 'three';
import { clamp, mix } from './kit';
import { press } from './print';
import { standing } from './shapes';
import { FONTS, SIZE, sheets } from './sheets';

const GX = 3.14, // from one poster to the next
  GY = 4.14;
const plain = (c) => new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace);

/**
 * `area` is the part of the page you can drag. `choose(n)` is called with the poster you pick: 1 is the first
 * project, 0 is everything about you, and null puts a poster back. `enter(n)` is called when you pick it once more.
 */
export default function posters({ projects, meshes, calm: still, area, choose, enter }) {
  const gl = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  gl.outputColorSpace = THREE.LinearSRGBColorSpace;
  const scene = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(40, 1, 0.1, 60),
    draws = sheets(projects),
    N = projects.length,
    COUNT = draws.length,
    FINE = Math.min(innerWidth, innerHeight) < 600 ? 1.3 : 1.7; // how many dots a poster has for each of its own
  scene.background = plain('#0b0a0a');
  const maps = draws.map(() => {
    const el = document.createElement('canvas');
    [el.width, el.height] = SIZE.map((v) => v * FINE);
    return Object.assign(new THREE.CanvasTexture(el), { anisotropy: gl.capabilities.getMaxAnisotropy() });
  });
  function paint() {
    const machine = press(),
      shapes = {},
      print = (slug, size, options) => machine.print((shapes[slug] ??= standing(meshes[projects.findIndex((p) => p.slug === slug)])), Math.round(size * FINE), options);
    draws.forEach((draw, i) => {
      const c = maps[i].image.getContext('2d');
      c.reset?.();
      c.setTransform(FINE, 0, 0, FINE, 0, 0);
      draw(c, projects[i - 1], print);
      maps[i].needsUpdate = true;
    });
    for (const g of Object.values(shapes)) g.dispose();
    machine.close();
  }
  /** Which poster hangs where; neighbours are never the same. */
  const at = (cx, cy) => (((cx * 3 + cy) % COUNT) + COUNT) % COUNT;
  const up = () => (phone ? vh * 0.19 : 0); // on a phone the words cover the lower half
  const low = (cx) => (cx & 1) * GY * 0.42; // every second column hangs lower

  const geo = new THREE.PlaneGeometry(3, 4, 18, 24),
    shared = { pull: { value: new THREE.Vector2() }, dome: { value: 0.02 }, away: { value: 0 } };
  const tiles = [];
  const tile = () => {
    const m = new THREE.Mesh(
      geo,
      new THREE.ShaderMaterial({
        uniforms: { ...shared, map: { value: null }, free: { value: 0 }, lift: { value: 0 } },
        vertexShader: `uniform vec2 pull;uniform float dome,free;varying vec2 vUv;varying float vL;
void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);float r=dot(w.xy,w.xy),k=1.-free;
 // the wall is curved, and gives way where it is pulled fast
 w.z+=k*(r*dome-length(pull)*.9*exp(-r*.05));w.xy-=k*pull*r*.012;
 // a poster rolls as it comes off
 w.z+=free*(1.-free)*sin(uv.y*3.1416)*2.2;vL=1.+k*dot(w.xy,vec2(-.012,.02));gl_Position=projectionMatrix*viewMatrix*w;}`,
        fragmentShader: `uniform sampler2D map;uniform float away,free,lift;varying vec2 vUv;varying float vL;
void main(){vec3 c=texture2D(map,vUv).rgb;float n=fract(sin(dot(floor(vUv*vec2(900.,1200.)),vec2(12.9898,78.233)))*43758.5);
 c=c*(.975+.025*n)*clamp(vL,.7,1.12)+lift*.05;c*=mix(1.,mix(.07,1.,free),away);gl_FragColor=vec4(c,1.);}`,
      }),
    );
    m.frustumCulled = false;
    scene.add(m);
    tiles.push(m);
    return m;
  };

  let W = 1,
    H = 1,
    phone = false,
    first = true,
    vh = 9, // the size of the screen on the wall
    vw = 14,
    x = 0, // where you want to be on the wall, and where you are
    y = 0,
    sx = 0,
    sy = 0,
    px = 0,
    py = 0,
    vx = 0,
    vy = 0,
    grip = null,
    moved = 0,
    idle = 0,
    hover = null,
    held = null, // the poster that is off the wall
    frame = null, // where it hangs on the screen: left, top, right, bottom
    rolled = 0, // how far you scrolled since a poster came off
    chosen = null,
    whole = 0, // 1 when it fills the screen
    open = 0;
  /** The poster under a point on the screen. */
  function cell(mx, my) {
    const wx = (mx / W - 0.5) * vw,
      wy = (0.5 - my / H) * vh,
      k = 1 - ((wx * wx + wy * wy) * shared.dome.value) / cam.position.z,
      cx = Math.round((wx * k + sx) / GX);
    return [cx, Math.round((wy * k + sy - low(cx)) / GY)];
  }
  /** The nearest place on the wall where poster `n` hangs. */
  function find(n) {
    const cx = Math.round(x / GX),
      cy = Math.round(y / GY);
    let best = null,
      far = 1e9;
    for (let a = -4; a <= 4; a++)
      for (let b = -COUNT; b <= COUNT; b++)
        if (at(cx + a, cy + b) === n && a * a + b * b < far) {
          far = a * a + b * b;
          best = [cx + a, cy + b];
        }
    return best;
  }

  /* ---- your hand ---- */
  const ear = new AbortController(),
    on = (type, f) => area.addEventListener(type, f, { signal: ear.signal, passive: true });
  let live = false;
  const over = (ev) => frame && ev.clientX > frame[0] && ev.clientX < frame[2] && ev.clientY > frame[1] && ev.clientY < frame[3];
  on('pointerdown', (ev) => {
    if (!live || ev.button || ev.target.closest('a, button, .cover > *')) return;
    grip = { x: ev.clientX, y: ev.clientY, id: ev.pointerId };
    moved = 0;
  });
  on('pointermove', (ev) => {
    hover = live && ev.pointerType === 'mouse' && !ev.target.closest('.cover > *') ? [ev.clientX, ev.clientY] : null;
    if (!grip) return;
    const dx = ev.clientX - grip.x,
      dy = ev.clientY - grip.y;
    grip.x = ev.clientX;
    grip.y = ev.clientY;
    moved += Math.abs(dx) + Math.abs(dy);
    if (moved < 6) return;
    if (!area.hasPointerCapture(grip.id)) area.setPointerCapture(grip.id);
    if (held) choose(null);
    x -= vx = (dx / W) * vw * 1.25;
    y -= vy = (-dy / H) * vh * 1.25;
    idle = 0;
  });
  for (const type of ['pointerup', 'pointercancel']) on(type, () => (grip = null));
  on('pointerleave', () => (hover = null));
  area.addEventListener(
    'wheel',
    (ev) => {
      if (!live || ev.ctrlKey) return;
      ev.preventDefault();
      const k = [1, 24, H][ev.deltaMode],
        side = ev.shiftKey && !ev.deltaX;
      if (held) {
        // a poster goes back once you have clearly scrolled on
        rolled += (Math.abs(ev.deltaX) + Math.abs(ev.deltaY)) * k;
        if (rolled < 90) return;
        choose(null);
      }
      x += clamp((side ? ev.deltaY : ev.deltaX) * k, -160, 160) * 0.011;
      y -= side ? 0 : clamp(ev.deltaY * k, -160, 160) * 0.011;
      vx = vy = idle = 0;
    },
    { signal: ear.signal, passive: false },
  );
  on('click', (ev) => {
    if (!live || moved > 6 || ev.target.closest('a, button, .cover > *')) return;
    if (held) return over(ev) ? enter(at(...held)) : choose(null);
    const c = cell(ev.clientX, ev.clientY),
      n = at(...c);
    chosen = c;
    choose(n <= N ? n : 0);
  });

  return {
    canvas: gl.domElement,
    fonts: FONTS,
    refresh: paint,
    /** Moves the wall by so many posters. */
    nudge(a, b) {
      x += a * GX;
      y += b * GY;
      vx = vy = idle = 0;
    },
    set live(v) {
      live = v;
      if (!v) grip = hover = null;
    },
    resize(v) {
      ({ W, H, phone } = v);
      gl.setPixelRatio(v.dpr);
      gl.setSize(W, H, false);
      cam.aspect = W / H;
      vh = phone ? 8.6 : 7.6;
      vw = vh * cam.aspect;
      if (first) y = sy = py = -up();
      first = false;
      cam.position.z = vh / 2 / Math.tan((cam.fov * Math.PI) / 360);
      cam.updateProjectionMatrix();
    },
    /** `p` is the poster that is off the wall: 1 is the first project, 0 none, and -1 the one with the name, which fills the screen. */
    frame({ p, dt, age, mouse }) {
      const f = (r) => (still ? 1 : 1 - Math.exp(-dt * r));
      // the poster of the project you are at comes off, once the one before it is back
      const all = p < 0,
        want = all ? 0 : Math.min(N, Math.round(p)),
        near = p !== 0,
        mine = near && held && at(...held) === want;
      if (held && !mine && open < (near ? 0.25 : 0.03)) held = null;
      if (!held && near) {
        held = chosen && at(...chosen) === want ? chosen : find(want);
        chosen = null;
        rolled = 0;
        x = held[0] * GX;
        y = held[1] * GY + low(held[0]) - up();
        vx = vy = 0;
      }
      const goal = near && held && at(...held) === want ? 1 : 0;
      open += (goal - open) * f(goal ? 5.5 : 9);
      whole += ((all ? 1 : 0) - whole) * (open < 0.03 ? 1 : f(6));
      if (Math.abs(goal - open) < 0.0005) open = goal;
      this.at = goal && !all ? want + (1 - open) * 0.5 : 0.5;
      this.open = open;
      const e = open;
      shared.away.value = e;
      idle += dt;
      if (!grip && !held) {
        x -= vx;
        y -= vy;
        const slow = Math.exp(-dt * 3.2);
        vx *= slow;
        vy *= slow;
        if (idle > 2.5 && !still) {
          x += dt * 0.28;
          y += dt * 0.16;
        }
      }
      sx += (x - sx) * f(8);
      sy += (y - sy) * f(8);
      const tug = (now, was) => clamp(((now - was) / Math.max(dt, 0.008)) * 0.05, -2.4, 2.4);
      if (!still) {
        const k = f(10);
        shared.pull.value.x += (tug(sx, px) - shared.pull.value.x) * k;
        shared.pull.value.y += (tug(sy, py) - shared.pull.value.y) * k;
      }
      px = sx;
      py = sy;
      shared.dome.value = phone ? 0.03 : 0.022;

      const c0 = Math.round(sx / GX),
        r0 = Math.round(sy / GY),
        nx = Math.ceil(vw / GX / 2) + 1,
        ny = Math.ceil(vh / GY / 2) + 1,
        hot = hover && !held && !grip ? cell(...hover) : null;
      area.style.cursor = grip && moved > 6 ? 'grabbing' : hot || (held && hover && over({ clientX: hover[0], clientY: hover[1] })) ? 'pointer' : '';
      let n = 0;
      for (let a = -nx; a <= nx; a++)
        for (let b = -ny; b <= ny; b++) {
          const m = tiles[n] ?? tile(),
            cx = c0 + a,
            cy = r0 + b,
            u = m.material.uniforms,
            me = held && held[0] === cx && held[1] === cy;
          n++;
          m.visible = true;
          u.map.value = maps[at(cx, cy)];
          let X = cx * GX - sx,
            Y = cy * GY + low(cx) - sy,
            Z = 0,
            s = 1;
          m.rotation.z = 0;
          if (age < 2.6 && !still) {
            // posters are thrown onto the wall one after another
            const q = clamp((age - Math.hypot(X, Y) * 0.09) / 0.75),
              z = (1 - q) ** 3;
            Z += z * 9;
            m.rotation.z = z * ((Math.abs(cx * 7 + cy * 3) % 5) - 2) * 0.35;
            if (q <= 0) m.visible = false;
          }
          u.free.value = me ? e : 0;
          u.lift.value += ((hot && hot[0] === cx && hot[1] === cy ? 1 : 0) - u.lift.value) * f(13);
          Z += u.lift.value * 0.3;
          if (me) {
            const d = 1.4,
              small = phone ? Math.min((vh * 0.4) / 4, (vw * 0.9) / 3) : Math.min((vh * 0.82) / 4, (vw * 0.4) / 3),
              fit = mix(small, Math.max(vh / 4, vw / 3) * 1.3, whole),
              tx = (phone ? 0 : -vw * 0.24) * (1 - whole),
              ty = (phone ? vh * 0.215 : -vh * 0.035) * (1 - whole);
            frame = [tx - fit * 1.5, ty - fit * 2, tx + fit * 1.5, ty + fit * 2];
            frame = [(frame[0] / vw + 0.5) * W, (0.5 - frame[3] / vh) * H, (frame[2] / vw + 0.5) * W, (0.5 - frame[1] / vh) * H];
            X = mix(X, tx * 0.86, e);
            Y = mix(Y, ty * 0.86, e);
            Z = mix(Z, d, e);
            s = mix(1, fit * (1 - d / cam.position.z), e);
          }
          m.renderOrder = me ? 9 : 0;
          m.material.depthTest = !me;
          m.position.set(X, Y, Z);
          m.scale.setScalar(s);
        }
      for (; n < tiles.length; n++) tiles[n].visible = false;
      cam.rotation.set(still ? 0 : -mouse.y * 0.012, still ? 0 : -mouse.x * 0.02, 0);
      gl.render(scene, cam);
    },
    destroy() {
      ear.abort();
      maps.forEach((m) => m.dispose());
      geo.dispose();
      gl.dispose();
      gl.forceContextLoss();
    },
  };
}
