// Pinball: one long lacquered table. The letters of the name are targets on a table you can play, every project
// stands on a bumper further up, and scrolling fires the ball from one to the next.
import * as THREE from 'three';
import { halo } from './halo';
import { clamp, hash, mix } from './kit';
import LETTERS from './outlines.json';
import { capital, standing } from './shapes';

/** The lacquer, its second colour and the lamps: the opening, then each project. outfits.css repeats the first as --glow. */
export const LOOKS = [
  ['#d8121b', '#ffd21f', '#ffe9a0'],
  ['#0a56d6', '#ffcf1a', '#fff0a8'],
  ['#f5b400', '#e0202b', '#fff6d0'],
  ['#e21f6e', '#25d0e6', '#ffe0f0'],
  ['#07945a', '#ffd52e', '#e8ffd0'],
  ['#f0560e', '#1c4fd8', '#ffe6b0'],
  ['#6426c9', '#ffb81c', '#f3d6ff'],
  ['#0798a8', '#ff5136', '#dcfffb'],
  ['#c8102e', '#29a8ff', '#ffe9c0'],
];
const CREAM = '#fff3da',
  INK = '#14100e',
  TINT = { paper: CREAM, ink: INK, sand: '#f1cf9a' },
  GAP = 24, // from one project to the next
  TW = 40, // how wide the table is
  R = 0.36, // the ball
  TAU = Math.PI * 2;
const smooth = (x) => {
    x = clamp(x);
    return x * x * x * (x * (x * 6 - 15) + 10);
  },
  side = (i) => (i % 2 ? 1 : -1),
  flat = (g) => g.rotateX(-Math.PI / 2),
  digit = (c) => /\d/.test(c),
  type = (px) => `900 ${px}px "Anybody Variable"`;

// The simplest shadow of three.js, blended between the four nearest dots so that its edge is soft
const SOFT = `vec2 st = shadowCoord.xy * shadowMapSize - 0.5, part = fract( st ), dot0 = ( floor( st ) + 0.5 ) / shadowMapSize, on = 1.0 / shadowMapSize;
shadow = mix( mix( texture2DCompare( shadowMap, dot0, shadowCoord.z ), texture2DCompare( shadowMap, dot0 + vec2( on.x, 0.0 ), shadowCoord.z ), part.x ),
 mix( texture2DCompare( shadowMap, dot0 + vec2( 0.0, on.y ), shadowCoord.z ), texture2DCompare( shadowMap, dot0 + on, shadowCoord.z ), part.x ), part.y );`;
THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replace(
  'shadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );',
  SOFT,
);

/** Draws a scene with light spilling off its bright things. */
function lens(gl, spill, cut, expose) {
  const full = new THREE.WebGLRenderTarget(4, 4, {
      type: THREE.HalfFloatType,
      samples: 4,
      resolveDepthBuffer: false,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
    }),
    light = halo(full.texture, `vec3 take(vec3 c){return max(vec3(0.),min(c,vec3(5.))-${cut});}vec3 ring(vec3 k,float l){return k*.25;}`),
    u = { map: { value: full.texture }, light: { value: light.texture }, time: { value: 0 } };
  const quad = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      depthTest: false,
      uniforms: u,
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `varying vec2 vUv;uniform sampler2D map,light;uniform float time;void main(){vec3 c=texture2D(map,vUv).rgb+texture2D(light,vUv).rgb*${spill};c=1.-exp(-c*${expose});c=max(vec3(0.),mix(vec3(dot(c,vec3(.3,.6,.1))),c,1.15));vec2 q=vUv-.5;c*=1.-dot(q,q)*.3;c+=(fract(sin(dot(vUv,vec2(12.9,78.2))+fract(time)*7.)*43758.5)-.5)*.02;gl_FragColor=vec4(max(c,0.),1.);
#include <colorspace_fragment>
}`,
    }),
  );
  quad.frustumCulled = false;
  const scene = new THREE.Scene().add(quad),
    cam = new THREE.Camera();
  return {
    size(w, h) {
      full.setSize(w, h);
      light.size(w, h);
    },
    draw(world, camera, t) {
      u.time.value = t;
      gl.setRenderTarget(full);
      gl.render(world, camera);
      light.draw(gl);
      gl.render(scene, cam);
    },
    dispose() {
      full.dispose();
      light.dispose();
      quad.material.dispose();
    },
  };
}

/* ---------- what is printed on the table ---------- */
function print(i, s, phone) {
  const px = phone ? 36 : 52,
    [a, b] = LOOKS[i ? ((i - 1) % (LOOKS.length - 1)) + 1 : 0],
    dark = `#${new THREE.Color(a).multiplyScalar(0.55).getHexString()}`,
    el = document.createElement('canvas');
  el.width = TW * px;
  el.height = GAP * px;
  const c = el.getContext('2d');
  c.scale(px, px);
  c.fillStyle = a;
  c.fillRect(0, 0, TW, GAP);
  c.translate(TW / 2, GAP * 0.58);
  const disc = (r, f) => {
      c.fillStyle = f;
      c.beginPath();
      c.arc(bx, by, r, 0, TAU);
      c.fill();
    },
    ring = (r, w) => {
      c.strokeStyle = INK;
      c.lineWidth = w;
      c.beginPath();
      c.arc(bx, by, r, 0, TAU);
      c.stroke();
    },
    bx = i && !phone ? -s * 3.7 : 0, // the bumper stands here
    by = i ? (phone ? -2.6 : -2.2) : -9.5;
  c.save();
  if (i % 4 === 0) for (let k = 9; k > 0; k--) disc(2.6 + k * 1.7, k % 2 ? a : dark);
  else if (i % 4 === 1) {
    c.rotate(-0.62 * s); // broad stripes
    c.fillStyle = dark;
    for (let k = -13; k < 14; k += 2) c.fillRect(-40, k * 2.4, 80, 2.4);
  } else if (i % 4 === 2) {
    c.rotate(0.5); // checks
    c.fillStyle = dark;
    for (let y = -18; y < 18; y++)
      for (let x = -20; x < 20; x++)
        if ((x + y) % 2) {
          c.globalAlpha = clamp((Math.hypot(x, y) - 2) / 9) * 0.85;
          c.fillRect(x * 1.6, y * 1.6, 1.6, 1.6);
        }
  } else {
    c.fillStyle = dark; // bolts
    for (let k = 0; k < 12; k++) {
      const x = -22 + k * 4;
      c.beginPath();
      for (const [u, v] of [
        [0, -16],
        [2, -16],
        [-2, -5],
        [3, -5],
        [-6, 14],
        [-2.4, -1.4],
        [-7, -1.4],
      ])
        c.lineTo(x + u, v);
      c.fill();
    }
  }
  c.restore();
  if (i) {
    disc(5, CREAM);
    disc(4.75, b);
    for (let k = 0; k < 24; k++) {
      const q = (k / 24) * TAU;
      c.fillStyle = k % 2 ? CREAM : INK;
      c.beginPath();
      c.moveTo(bx, by);
      c.arc(bx, by, 4.3, q, q + TAU / 24);
      c.fill();
    }
    disc(3.75, a);
    ring(3.75, 0.14);
    ring(5, 0.1);
  }
  // a pinstripe on either side, and stars where there is room
  const edge = phone ? 5.4 : 11.6;
  for (const x of [-1, 1])
    for (const [out, w, f] of [
      [0, 0.5, CREAM],
      [0, 0.26, b],
      [0.62, 0.1, CREAM],
    ]) {
      c.strokeStyle = f;
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(x * (edge + out), -16);
      c.lineTo(x * (edge + out), 14);
      c.stroke();
    }
  for (let k = 0; k < 16; k++) {
    const x = (hash(k + i * 31) - 0.5) * 22,
      y = (hash(k * 3 + i * 17) - 0.55) * 20,
      r = 0.16 + hash(k * 7) * 0.32;
    if (i && Math.hypot(x - bx, y - by) < 5.7) continue;
    c.fillStyle = k % 3 ? CREAM : b;
    c.beginPath();
    for (let q = 0; q < 10; q++) {
      const an = (q / 10) * TAU - Math.PI / 2,
        l = q % 2 ? r * 0.45 : r;
      c.lineTo(x + Math.cos(an) * l, y + Math.sin(an) * l);
    }
    c.fill();
  }
  // a chequered strip where the next part of the table begins
  for (let q = 0; q < 2; q++)
    for (let k = 0; k < 80; k++) {
      c.fillStyle = (k + q) % 2 ? CREAM : INK;
      c.fillRect(-TW / 2 + k * 0.5, -GAP * 0.58 + q * 0.5, 0.5, 0.5);
    }
  return Object.assign(new THREE.CanvasTexture(el), { colorSpace: THREE.SRGBColorSpace, anisotropy: 8 });
}

export default function pinball({ projects, meshes, word, calm: still, area }) {
  const N = projects.length,
    look = (i) => LOOKS[i ? ((i - 1) % (LOOKS.length - 1)) + 1 : 0];
  const gl = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = THREE.BasicShadowMap; // softened by four looks in place of twenty-five, see SOFT
  gl.shadowMap.autoUpdate = false; // the reflection has the same shadows
  const scene = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(30, 1, 1, 120),
    film = lens(gl, '.12', '.8', '1.12');
  scene.background = new THREE.Color('#0b0506');
  scene.fog = new THREE.Fog('#0b0506', 40, 74);

  /* ---- a photographer's studio for the lacquer and the chrome to reflect ---- */
  const room = new THREE.Scene();
  room.background = new THREE.Color('#1a0f10');
  for (const [x, y, z, w, h, d, colour, k] of [
    [0, 9, 0, 3, 0.2, 14, '#fff', 7],
    [-7, 7, 0, 1.2, 0.2, 14, '#fff', 5],
    [7, 7, 0, 1.2, 0.2, 14, '#fff', 5],
    [0, 3, -10, 16, 2.4, 0.2, '#ffd9a8', 1.6],
    [0, 2, 10, 16, 1, 0.2, '#ff8a70', 1.1],
    [0, -6, 0, 30, 0.2, 30, '#7a1218', 0.7],
  ]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(colour).multiplyScalar(k) }));
    m.position.set(x, y, z);
    room.add(m);
  }
  const maker = new THREE.PMREMGenerator(gl),
    studio = maker.fromScene(room, 0.02);
  maker.dispose();
  scene.environment = studio.texture;
  scene.environmentIntensity = 0.62;
  const sun = new THREE.DirectionalLight('#fff4e2', 2.7);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(matchMedia('(pointer: coarse) and (max-width: 900px)').matches ? 768 : 1024);
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 60 });
  const glow = new THREE.PointLight('#ffd890', 0, 16, 1.5);
  scene.add(sun, sun.target, glow, new THREE.HemisphereLight('#fff6ea', '#3a1512', 0.55));

  const paint = (color, more) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.06, ...more }),
    chrome = new THREE.MeshStandardMaterial({ color: '#f2f4f8', roughness: 0.07, metalness: 1, envMapIntensity: 1.9 }),
    black = new THREE.MeshBasicMaterial({ color: INK });
  const mesh = (g, m, cast = true) => {
    const o = new THREE.Mesh(g, m);
    o.castShadow = cast;
    o.receiveShadow = true;
    return o;
  };
  const wet = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }),
    mirror = new THREE.PerspectiveCamera(),
    U = { wet: { value: wet.texture }, res: { value: new THREE.Vector2(1, 1) } };
  let W = 1,
    H = 1,
    phone = null;

  /* ---- the parts ---- */
  const field = flat(new THREE.PlaneGeometry(TW, GAP)).translate(0, 0, -GAP * 0.08);
  /** A piece of the table: lacquer that reflects what stands on it. */
  function board() {
    const m = new THREE.MeshPhysicalMaterial({ roughness: 0.42, clearcoat: 0.8, clearcoatRoughness: 0.1, envMapIntensity: phone ? 0.16 : 0.42 });
    m.map = blank;
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U);
      s.fragmentShader = s.fragmentShader
        .replace('void main() {', 'uniform sampler2D wet;uniform vec2 res;void main(){')
        .replace(
          '#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=min(textureLod(wet,gl_FragCoord.xy/res,.2).rgb,vec3(1.5))*.2;',
        );
    };
    const o = mesh(field, m, false);
    o.renderOrder = 1; // after everything that stands on it, so that nothing is drawn twice
    return o;
  }
  const blank = new THREE.DataTexture(new Uint8Array([90, 20, 20, 255]), 1, 1);
  blank.needsUpdate = true;
  const lampShape = flat(new THREE.CircleGeometry(0.3, 24)),
    rim = flat(new THREE.RingGeometry(0.3, 0.38, 24)),
    arrow = flat(
      new THREE.ShapeGeometry(
        new THREE.Shape(
          [
            [-0.34, 0],
            [0.34, 0],
            [0, 0.72],
          ].map((p) => new THREE.Vector2(...p)),
        ),
      ),
    ),
    lamps = [];
  /** A lamp in the table: `n` is its turn to light up. */
  function lamp(g, x, z, i, n, colour, pointed) {
    const m = new THREE.MeshBasicMaterial({ color: colour }),
      o = new THREE.Mesh(pointed ? arrow : lampShape, m);
    o.position.set(x, 0.02, z);
    g.add(o);
    if (!pointed) {
      const r = new THREE.Mesh(rim, black);
      r.position.set(x, 0.021, z);
      g.add(r);
    }
    lamps.push({ m, i, n, base: new THREE.Color(colour) });
  }
  const lathe = (...pts) =>
      new THREE.LatheGeometry(
        pts.map((p) => new THREE.Vector2(...p)),
        72,
      ),
    skirt = lathe([0, 0], [1.36, 0], [1.42, 0.06], [1.42, 0.16], [1.3, 0.24], [0.98, 0.34], [0.94, 0.8], [0, 0.8]),
    cap = lathe([0, 0.8], [1.2, 0.8], [1.3, 0.85], [1.32, 0.95], [1.24, 1.05], [0.5, 1.16], [0, 1.18]),
    band = flat(new THREE.TorusGeometry(1.12, 0.075, 14, 72));
  /** A bumper with a project's model on it. */
  function bumper(i, project, size, tall) {
    const [a, b] = look(i),
      g = new THREE.Group(),
      lit = paint(b, { emissive: b, emissiveIntensity: 0.25 }),
      ring = mesh(band, chrome);
    ring.position.y = 0.52;
    g.add(mesh(skirt, paint(CREAM)), mesh(cap, lit), ring);
    g.scale.setScalar(size);
    const geo = standing(meshes[project]),
      { tint } = geo.attributes,
      set = [a, TINT.paper, TINT.ink, b, TINT.sand].map((c) => new THREE.Color(c)),
      col = new Float32Array(tint.count * 3);
    for (let k = 0; k < tint.count; k++) (set[tint.getX(k)] ?? set[1]).toArray(col, k * 3);
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const model = mesh(geo, paint('#fff', { vertexColors: true, side: THREE.DoubleSide, roughness: 0.4, clearcoat: 0.6 }));
    model.scale.setScalar(Math.min(1.95, tall / geo.height));
    model.position.y = 1.14;
    g.add(model);
    return Object.assign(g, { lit, ring, model, hit: 0 });
  }
  /** Standing letters that fill `wide` by `high`. */
  function letters(text, wide, high, deep, i) {
    const g = new THREE.Group(),
      list = [],
      [a, b, light] = look(i);
    let x = 0;
    for (const ch of text) {
      if (!LETTERS[ch]) {
        x += 0.3;
        continue;
      }
      const l = capital(LETTERS[ch]);
      list.push({ ...l, x });
      x += l.w + 0.12;
    }
    const span = x - 0.12,
      k = Math.min(wide / span, high * 0.95);
    for (const l of list) {
      const face = paint(CREAM, { emissive: light, emissiveIntensity: 0, roughness: 0.3 }),
        geo = flat(new THREE.ExtrudeGeometry(l.shape, { depth: 1, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.014, bevelSegments: 3 })),
        m = mesh(geo, [face, paint(look(i)[0] === LOOKS[0][0] || i % 8 === 0 ? b : a, { roughness: 0.3 })]);
      m.scale.set(k, deep, high);
      l.at = (l.x - span / 2) * k;
      m.position.set(l.at, 0, high / 2);
      Object.assign(l, { mesh: m, face, hit: 0, k, high });
      g.add(m);
    }
    return Object.assign(g, { list });
  }

  /* ---- score reels: a drum for each digit ---- */
  const drum = new THREE.CylinderGeometry(0.92, 0.92, 0.86, 40, 1, true).rotateZ(Math.PI / 2);
  {
    const { uv } = drum.attributes;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, 1 - uv.getY(k), uv.getX(k));
  }
  const card = (w, h, draw) => {
    const el = document.createElement('canvas');
    el.width = w;
    el.height = h;
    const c = el.getContext('2d');
    const t = Object.assign(new THREE.CanvasTexture(el), { colorSpace: THREE.SRGBColorSpace, anisotropy: 8 });
    t.redraw = () => {
      c.fillStyle = CREAM;
      c.fillRect(0, 0, w, h);
      c.fillStyle = INK;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = type(130);
      draw(c);
      t.needsUpdate = true;
    };
    t.redraw();
    return t;
  };
  const digits = card(128, 1600, (c) => {
    for (let n = 0; n < 10; n++) {
      c.save();
      c.translate(64, 1520 - n * 160);
      c.scale(1, 1.1);
      c.fillText(n, 0, 6, 112);
      c.restore();
    }
  });
  let plates = [];
  function reels(i, figure) {
    const g = new THREE.Group(),
      chars = [...figure.replace(/\s/g, '')],
      wide = (c) => (digit(c) ? 0.96 : /[.,]/.test(c) ? 0.42 : 0.9),
      span = chars.reduce((s, c) => s + wide(c), 0),
      drums = [],
      box = (x, y, back) =>
        (back
          ? [
              [-x, -y],
              [-x, y],
              [x, y],
              [x, -y],
            ]
          : [
              [-x, -y],
              [x, -y],
              [x, y],
              [-x, y],
            ]
        ).map((p) => new THREE.Vector2(...p)),
      frame = new THREE.Shape(box(span / 2 + 0.42, 1.12));
    frame.holes.push(new THREE.Path(box(span / 2 + 0.05, 0.72, true)));
    const behind = mesh(new THREE.BoxGeometry(span + 0.7, 2.1, 0.9), paint(INK));
    behind.position.z = -1;
    g.add(
      mesh(new THREE.ExtrudeGeometry(frame, { depth: 0.3, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.07, bevelSegments: 4 }), paint(look(i)[1])),
      behind,
    );
    let x = -span / 2;
    for (const c of chars) {
      const w = wide(c);
      let o;
      if (digit(c)) {
        o = mesh(drum, new THREE.MeshStandardMaterial({ map: digits, roughness: 0.5 }), false);
        o.position.set(x + w / 2, 0, -0.72);
        drums.push({ o, digit: +c, n: drums.length });
      } else {
        const map = card(128, 200, (pen) => pen.fillText(c, 64, 106, 116));
        plates.push(map);
        if (w < 0.5) {
          map.repeat.x = 0.42;
          map.offset.x = 0.29;
        }
        o = mesh(new THREE.PlaneGeometry(w - 0.05, 1.5), new THREE.MeshStandardMaterial({ map, roughness: 0.5 }), false);
        o.position.set(x + w / 2, 0, 0.16);
      }
      g.add(o);
      x += w;
    }
    return Object.assign(g, { span: span + 0.84, drums });
  }

  /* ---- the ball ---- */
  const ball = mesh(new THREE.SphereGeometry(R, 48, 32), chrome),
    trail = Array.from({ length: 9 }, (_, i) => {
      const m = new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.2 * (1 - i / 9), depthWrite: false });
      return new THREE.Mesh(new THREE.SphereGeometry(R * (1 - i * 0.08), 20, 14), m);
    }),
    past = trail.map(() => new THREE.Vector3());
  scene.add(ball, ...trail);

  /* ---- the opening: your name as targets, three bumpers, two flippers and a ball that really bounces ---- */
  let zones = [],
    paths = [],
    play = null,
    flips = [],
    clock = 0;
  function opening(g) {
    const [, yellow, light] = LOOKS[0],
      hw = phone ? 4.5 : 9, // half the width of the table
      y0 = phone ? 4.7 : 4.1, // the foot of the letters
      high = phone ? 2.7 : 3.7,
      name = letters(word, hw * (phone ? 1.72 : 1.56), high, 0.75, 0);
    name.position.z = -(y0 + high / 2);
    g.add(name);
    const spots = phone
        ? [
            [-2.3, 10.2, 0.72],
            [2.3, 10.2, 0.72],
            [0, 12.7, 0.8],
          ]
        : [
            [-5, 10.9, 1.12],
            [0, 11.7, 1.2],
            [5, 10.9, 1.12],
          ],
      pops = spots.map(([x, y, s], n) => {
        const b = bumper(0, [1, 6, 0][n] % N, s, 2.1);
        b.position.set(x, 0, -y);
        g.add(b);
        return { x, y, r: s * 1.42, b };
      });
    const top = phone ? 15 : 15.2,
      px = phone ? 1.95 : 2.35,
      len = phone ? 1.45 : 1.8,
      fy = phone ? 1.7 : 1.15;
    // a chrome rail right round, then rubber lanes down to the flippers
    const arch = [[-hw, 3.4]];
    for (let k = 0; k <= 12; k++) {
      const q = Math.PI - (k / 12) * Math.PI;
      arch.push([Math.cos(q) * hw, top - 4 + Math.sin(q) * 4]);
    }
    arch.push([hw, 3.4]);
    const rail = new THREE.CatmullRomCurve3(
      arch.map(([x, y]) => new THREE.Vector3(x, 0.42, -y)),
      false,
      'centripetal',
    );
    g.add(mesh(new THREE.TubeGeometry(rail, 120, 0.17, 14), chrome));
    const walls = arch.slice(1).map((p, k) => [...arch[k], ...p]);
    for (const s of [-1, 1]) {
      const [x0, y1, x1, y2] = [s * hw, 3.4, s * px, fy + 0.25],
        l = mesh(new THREE.CapsuleGeometry(0.2, Math.hypot(x1 - x0, y2 - y1), 8, 16).rotateZ(Math.PI / 2), paint(yellow));
      walls.push([x0, y1, x1, y2]);
      l.position.set((x0 + x1) / 2, 0.42, -(y1 + y2) / 2);
      l.rotation.y = Math.atan2(y2 - y1, x1 - x0);
      g.add(l);
    }
    flips = [-1, 1].map((s) => {
      const piv = new THREE.Group(),
        sh = new THREE.Shape();
      sh.absarc(0, 0, 0.34, Math.PI / 2, -Math.PI / 2, false);
      sh.lineTo(len, -0.17);
      sh.absarc(len, 0, 0.17, -Math.PI / 2, Math.PI / 2, false);
      sh.lineTo(0, 0.34);
      const e = mesh(flat(new THREE.ExtrudeGeometry(sh, { depth: 0.42, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, curveSegments: 20 })), [
          paint(CREAM),
          paint(yellow),
        ]),
        pin = mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.16, 24), chrome);
      pin.position.y = 0.52;
      e.position.y = 0.12;
      piv.add(e, pin);
      piv.position.set(s * px, 0, -fy);
      g.add(piv);
      return { s, x: s * px, y: fy, len, a: -0.46, v: 0, up: 0, piv };
    });
    for (let k = 0; k < 7; k++) {
      lamp(g, (k - 3) * hw * 0.235, -(y0 - 0.75), 0, k, light);
      if (Math.abs(k - 3) < 3) lamp(g, (k - 3) * hw * 0.235, -(y0 + high + 0.35), 0, k + 3, yellow, true);
    }
    play = { hw, top, walls, pops, name, y0, high, b: { x: hw * 0.5, y: top - 2, vx: -5, vy: 0 }, score: 0, idle: 0, rest: 0, low: 0, leave: null };
  }
  /** From the nearest point of a line to (x, y), and how far along the line that point is. */
  function near(x, y, ax, ay, bx, by) {
    const dx = bx - ax,
      dy = by - ay,
      k = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1));
    return [x - ax - dx * k, y - ay - dy * k, k];
  }
  /** Pushes the ball out of something that it is nearer to than `r`. `give` is how much of its speed it keeps. */
  function bounce(b, dx, dy, r, give) {
    const d = Math.hypot(dx, dy) || 1e-4;
    if (d >= r) return false;
    const nx = dx / d,
      ny = dy / d,
      v = b.vx * nx + b.vy * ny;
    b.x += nx * (r - d);
    b.y += ny * (r - d);
    if (v < 0) {
      b.vx -= (1 + give) * v * nx;
      b.vy -= (1 + give) * v * ny;
    }
    return true;
  }
  /** Where the ball touches a letter, seen from the nearest point of its outline. */
  function touch(b, l) {
    const u = (b.x - l.at) / l.k,
      v = (b.y - play.y0) / l.high;
    if (u < -0.4 || u > l.w + 0.4 || v < -0.3 || v > 1.3) return null;
    let best = null,
      far = 1e9,
      inside = false;
    for (const r of l.rings)
      for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
        const n = near(b.x, b.y, l.at + r[j].x * l.k, play.y0 + r[j].y * l.high, l.at + r[i].x * l.k, play.y0 + r[i].y * l.high),
          d = Math.hypot(n[0], n[1]);
        if (d < far) {
          far = d;
          best = n;
        }
        if (r[i].y > v !== r[j].y > v && u < ((r[j].x - r[i].x) * (v - r[i].y)) / (r[j].y - r[i].y) + r[i].x) inside = !inside;
      }
    if (inside) {
      b.x -= best[0] * 1.02;
      b.y -= best[1] * 1.02;
      return [(-best[0] / (far || 1)) * 0.01, (-best[1] / (far || 1)) * 0.01];
    }
    return best;
  }
  function step(dt) {
    const { b, walls, pops, name, hw, top, y0, high } = play;
    clock += dt;
    b.vy -= 13 * dt;
    const fast = Math.hypot(b.vx, b.vy);
    if (fast > 21) {
      b.vx *= 21 / fast;
      b.vy *= 21 / fast;
    }
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    for (const w of walls) {
      const [dx, dy] = near(b.x, b.y, ...w);
      bounce(b, dx, dy, R + 0.2, 0.45);
    }
    for (const q of pops)
      if (bounce(b, b.x - q.x, b.y - q.y, R + q.r, 0.4) && q.b.hit < 0.8) {
        const d = Math.hypot(b.x - q.x, b.y - q.y);
        b.vx += ((b.x - q.x) / d) * 7;
        b.vy += ((b.y - q.y) / d) * 7;
        q.b.hit = 1;
        play.score += 100;
      }
    for (const l of name.list) {
      const n = touch(b, l);
      if (!n || !bounce(b, n[0], n[1], R + 0.03, 0.55)) continue;
      if (l.hit < 0.6) {
        play.score += 10;
        if (Math.hypot(b.vx, b.vy) < 4) {
          b.vx += (hash(clock * 7) - 0.5) * 6;
          b.vy += 3;
        }
      }
      l.hit = 1;
    }
    for (const f of flips) {
      const want = f.up > 0 ? 0.52 : -0.46,
        was = f.a;
      f.a += clamp(want - f.a, -dt * 17, dt * 17);
      f.v = (f.a - was) / dt;
      f.up -= dt;
      const [dx, dy, k] = near(b.x, b.y, f.x, f.y, f.x - f.s * Math.cos(f.a) * f.len, f.y + Math.sin(f.a) * f.len),
        d = Math.hypot(dx, dy),
        r = R + 0.28 - k * 0.1;
      if (d < r) {
        const lift = f.v > 1;
        bounce(b, dx, dy, r, lift ? 0.2 : 0.3);
        if (lift) {
          b.vx += (dx / d) * f.v * 0.5 * (0.4 + k) + (hash(clock * 5) - 0.5) * 2.4; // no two shots are the same
          b.vy += f.v * (0.5 + 0.55 * k);
        }
      }
      // it plays itself while nobody does, but lets go of a ball that stays below the letters
      if (play.idle <= 0 && play.low < 5 && b.vy < 1 && b.y < f.y + 0.72 && b.y > f.y - 0.5 && Math.sign(b.x) === f.s && Math.abs(b.x) < Math.abs(f.x) - 0.45)
        f.up = 0.16;
    }
    play.low = b.y < y0 + high ? play.low + dt : 0;
    // the ball never settles in the crook of a letter: the table kicks it back into play
    play.rest = Math.hypot(b.vx, b.vy) < 1.6 ? play.rest + dt : Math.max(0, play.rest - dt);
    if (play.rest > 0.22) {
      play.rest = 0;
      b.vy = 11 + hash(clock) * 4;
      b.vx = (hash(clock * 3) - 0.5) * 15;
    }
    if (b.y < -1.6 || Math.abs(b.x) > hw + 1.5 || b.y > top + 1.5) Object.assign(b, { x: hw * 0.55, y: top - 2.2, vx: -4 - hash(clock) * 5, vy: 0 });
  }

  /* ---- your hands ---- */
  const ear = new AbortController(),
    tally = area.querySelector('.score');
  let live = false,
    at = null,
    said = '';
  function flip(s) {
    if (play.idle <= 0) play.score = 0; // your own game starts here
    play.idle = 12;
    for (const f of flips) if (f.s === s) f.up = 0.17;
  }
  const playing = () => live && !still && at !== null && at < 0.02;
  area.addEventListener(
    'pointerdown',
    (ev) => {
      if (playing() && !ev.button && !ev.target.closest('a, button, .cover > *')) flip(ev.clientX < W / 2 ? -1 : 1);
    },
    { signal: ear.signal, passive: true },
  );
  addEventListener(
    'keydown',
    (ev) => {
      if (!playing() || ev.metaKey || ev.ctrlKey || ev.altKey || ev.repeat || ev.target.closest?.('input, textarea, select')) return;
      const s = { ArrowLeft: -1, z: -1, Z: -1, ArrowRight: 1, m: 1, M: 1 }[ev.key];
      if (s) flip(s);
    },
    { signal: ear.signal },
  );

  /* ---- the whole table ---- */
  const rest = (i) => (phone ? [3.6 * side(i), R, -i * GAP + 1.9] : [1.55 * side(i), R, -i * GAP + 0.9]);
  function clear() {
    const kept = new Set([field, lampShape, rim, arrow, skirt, cap, band, drum]);
    for (const o of [...zones, ...paths.map((p) => p.wires)]) {
      scene.remove(o);
      o.traverse((m) => {
        if (m.geometry && !kept.has(m.geometry)) m.geometry.dispose();
        for (const x of [m.material].flat()) if (x && x !== chrome && x !== black) x.dispose();
      });
    }
    for (const z of zones) z.art?.dispose();
    for (const m of plates) m.dispose();
    zones = [];
    paths = [];
    plates = [];
    lamps.length = 0;
  }
  function project(g, i) {
    const p = projects[i - 1],
      s = side(i),
      [, second, light] = look(i),
      name = p.name.toUpperCase(),
      parts = phone && name.length > 6 ? p.name.split(/ |(?<=[a-z])(?=[A-Z])/).map((x) => x.toUpperCase()) : [name];
    g.drops = [];
    parts.forEach((text, q) => {
      const high = phone ? (parts.length > 1 ? 1.75 : 2.3) : 3.1,
        n = letters(text, phone ? 8.3 : 15.6, high, phone ? 0.6 : 0.8, i);
      n.position.z = phone ? 4.1 + q * 2.05 - (parts.length - 1) * 0.4 : 3.5;
      g.add(n);
      g.drops.push(...n.list);
    });
    g.pop = bumper(i, i - 1, phone ? 1.75 : 2, 1.7);
    g.pop.position.set(phone ? 0 : -s * 3.7, 0, phone ? -0.6 : -2.2);
    g.reels = reels(i, p.figure);
    const k = Math.min(phone ? 1.25 : 1.75, (phone ? 7.6 : 8) / g.reels.span);
    g.reels.scale.setScalar(k);
    g.reels.position.set(phone ? 0 : s * 4.6, 1.12 * k + 0.1, phone ? -7 : -4.1);
    g.reels.rotation.x = -0.42;
    g.add(g.pop, g.reels);
    for (let q = 0; q < 5; q++) {
      if (!phone) lamp(g, s * 4.6 + (q - 2) * 1.05, -0.2, i, q, light, true);
      lamp(g, (q - 2) * (phone ? 1.7 : 3.2), phone ? 6.95 : 5.55, i, q + 2, second);
    }
  }
  /** The wire ramp that carries the ball from i to the next. */
  function ramp(i) {
    const s = side(i + 1),
      hw = phone ? 4.9 : 10.6,
      z0 = -i * GAP,
      z1 = z0 - GAP,
      a = rest(i),
      b = rest(i + 1),
      start = i ? [a, [a[0] + (-s * hw - a[0]) * 0.6, 1, z0 + 0.6], [-s * hw, 1.5, z0 - 2.5]] : [[phone ? 3 : 6, 1.6, -15.2]],
      pts = [
        ...start,
        [-s * hw, 1.7, z0 - GAP * 0.5],
        [-s * hw, 1.3, z1 + 3.4],
        [-s * hw * 0.8, 0.9, z1 + 1.5],
        [(b[0] - s * hw * 0.8) / 2, 0.5, z1 + (phone ? 1.95 : 1.15)],
        b,
      ];
    const c = new THREE.CatmullRomCurve3(
        pts.map((p) => new THREE.Vector3(...p)),
        false,
        'centripetal',
      ),
      wires = new THREE.Group(),
      bit = Array.from({ length: 40 }, (_, q) => mix(i ? 0.14 : 0.02, 0.8, q / 39));
    for (const o of [-1, 1]) {
      const line = bit.map((u) => {
        const p = c.getPointAt(u),
          t = c.getTangentAt(u);
        return new THREE.Vector3(p.x - t.z * o * R * 0.85, Math.max(0.08, p.y - R * 0.72), p.z + t.x * o * R * 0.85);
      });
      wires.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line), 120, 0.055, 8), chrome));
    }
    for (let q = 3; q < 40; q += 6) {
      const p = c.getPointAt(bit[q]),
        h = p.y - R * 0.72;
      if (h < 0.4) continue;
      const post = mesh(new THREE.CylinderGeometry(0.05, 0.05, h, 10), chrome);
      post.position.set(p.x, h / 2, p.z);
      wires.add(post);
    }
    scene.add(wires);
    return { c, wires };
  }
  function build() {
    clear();
    for (let i = 0; i <= N; i++) {
      const g = new THREE.Group();
      g.table = board();
      g.add(g.table);
      g.position.z = -i * GAP;
      if (i) project(g, i);
      else opening(g);
      scene.add(g);
      zones.push(g);
    }
    paths = Array.from({ length: N }, (_, i) => ramp(i));
  }
  function printed(i) {
    const z = zones[i];
    if (!z || z.art) return false;
    z.art = z.table.material.map = print(i, side(i), phone);
    gl.initTexture(z.art);
    return true;
  }
  /** Where the camera stops for i, and what it looks at. */
  function view(i, mouse) {
    const asp = W / H,
      short = phone && asp > 0.52, // a small phone, where the words take more of the screen
      tablet = asp > 0.62,
      wide = phone ? (tablet || (short && !i) ? 12 : 10.4) : Math.max(i ? 20.4 : 21, (i && W < 1200 ? 17 : 15.2) * asp),
      tilt = i ? (phone ? 0.92 : 0.8) : phone ? 1.02 : 0.98,
      far = wide / 2 / (Math.tan((15 * Math.PI) / 180) * asp),
      yaw = (i ? (phone ? side(i) * 0.05 : -0.24) : 0) + mouse.x * 0.07,
      to = new THREE.Vector3(0, 0, -i * GAP + (i ? (phone ? (tablet ? 1.6 : short ? 2.3 : 3.3) : -0.7) : phone ? (tablet ? -5.4 : short ? -3.6 : -4.5) : -6.3));
    return {
      look: to,
      pos: new THREE.Vector3(to.x + Math.sin(yaw) * Math.cos(tilt) * far, Math.sin(tilt + mouse.y * 0.03) * far, to.z + Math.cos(yaw) * Math.cos(tilt) * far),
    };
  }

  const spot = new THREE.Vector3(),
    was = new THREE.Vector3(),
    tone = new THREE.Color(),
    middle = { x: 0, y: 0 };
  let pace = 0, // how fast you travel, in projects a second
    here = 0,
    nearing = 0,
    closer = 0, // how far you have moved in on the project you are at
    warmed = 0,
    wait = 0;
  const tiny = new THREE.WebGLRenderTarget(4, 4),
    scout = new THREE.PerspectiveCamera(30, 1, 1, 200);
  /** Prints the next part of the table and hands it to the graphics card, one at a time, so that nothing has to be made while the ball rolls. */
  function warm() {
    if (warmed > N || ++wait % 7) return;
    const n = warmed++;
    printed(n);
    const seen = zones.map((z) => z.visible),
      { look: to, pos } = view(n, middle);
    zones.forEach((z, q) => (z.visible = q === n));
    paths.forEach((q, m) => (q.wires.visible = m === n || m === n - 1));
    scout.position.copy(pos);
    scout.lookAt(to);
    gl.shadowMap.needsUpdate = true;
    gl.setRenderTarget(tiny);
    gl.render(scene, scout);
    gl.setRenderTarget(null);
    zones.forEach((z, q) => (z.visible = seen[q]));
  }
  let spin = 0,
    push = 0,
    grip = 9;
  return {
    canvas: gl.domElement,
    fonts: [type(50)],
    refresh() {
      digits.redraw();
      for (const m of plates) m.redraw();
    },
    set live(v) {
      live = v;
    },
    /** Dragging a project turns the model on its bumper. */
    drag(dx) {
      push = dx * 0.012;
      spin += push;
      grip = 0;
    },
    resize(v) {
      ({ W, H } = v);
      if (phone !== v.phone) {
        phone = v.phone;
        build();
        warmed = 0;
      }
      const w = Math.round(W * v.dpr),
        h = Math.round(H * v.dpr);
      gl.setPixelRatio(v.dpr);
      gl.setSize(W, H, false);
      film.size(w, h);
      wet.setSize(w >> 2, h >> 2);
      U.res.value.set(w, h);
      cam.aspect = W / H;
      cam.updateProjectionMatrix();
      scene.fog.near = view(0, middle).pos.length() * 1.12;
      scene.fog.far = scene.fog.near + 34;
    },
    frame({ p: goal, held = 0, mouse, t, dt, age }) {
      if (still) goal = Math.round(goal);
      if (still || at === null || Math.abs(goal - at) > 1.6) {
        at = goal;
        pace = 0;
      } else {
        // it gathers speed and slows down, so that the steps of a mouse wheel become one movement
        const ease = 1 - Math.exp(-dt * 20),
          want = clamp((goal - at) * 5, -4, 4);
        pace += (want - pace) * ease;
        const next = at + pace * dt;
        at = (goal - at) * (goal - next) <= 0 && Math.abs(pace) < 0.4 ? goal : next;
        if (Math.abs(goal - at) < 0.0004 && Math.abs(pace) < 0.02) at = goal;
      }
      warm();
      this.at = at;
      if ((grip += dt) > 0.05) {
        spin += push;
        push *= Math.exp(-dt * 3);
        if (Math.abs(at - Math.round(at)) > 0.4) spin = push = 0;
      }
      const p = at,
        i = Math.min(N, Math.floor(p)),
        j = Math.min(N, i + 1),
        k = p - i,
        on = still ? 0 : 1,
        hand = still ? middle : mouse;
      if (i !== here) closer = nearing = 0; // you have come to the next one
      here = i;
      nearing += (held - nearing) * (1 - Math.exp(-dt * 4));
      closer += (nearing - closer) * (1 - Math.exp(-dt * 4)); // twice, so that it sets off softly too
      zones.forEach((z, n) => {
        const d = Math.abs(n - p);
        z.visible = d < 1.7;
        if (z.visible) printed(n);
      });
      paths.forEach((q, n) => (q.wires.visible = Math.abs(n + 0.5 - p) < 1.7));

      // the ball: free on the opening table, on the rails between projects
      if (i === 0 && k < 0.02) {
        if (on) {
          play.idle -= dt;
          for (let q = 0; q < 5; q++) step(Math.min(dt, 0.034) / 5);
        }
        spot.set(play.b.x, R, -play.b.y);
        play.leave = null;
      } else if (k === 0) spot.set(...rest(i));
      else {
        paths[i].c.getPointAt(clamp((k - 0.02) / 0.97), spot);
        if (!i) {
          play.leave ??= new THREE.Vector3(play.b.x, R, -play.b.y);
          spot.lerp(play.leave, 1 - smooth(k / 0.16));
        }
      }
      spot.y = Math.max(spot.y, R);
      ball.position.copy(spot);
      if (spot.distanceTo(was) > 7) past.forEach((q) => q.copy(spot));
      was.copy(spot);
      for (let q = past.length - 1; q > 0; q--) past[q].lerp(past[q - 1], 0.6);
      past[0].lerp(spot, 0.7);
      const streak = on && past[0].distanceTo(past.at(-1)) > 0.25;
      trail.forEach((o, q) => o.position.copy(past[q]));
      const score = on && play.idle > 0 ? `Score ${play.score.toLocaleString('en')}` : '';
      if (tally && score !== said) tally.textContent = said = score;

      // the camera chases the ball, then settles
      const a = view(i, hand),
        b = view(j, hand),
        e = k, // the scrolling already starts and stops softly
        mid = Math.sin(Math.PI * k) ** 2,
        land = still ? 0 : Math.max(0, 1 - age / 1.5) ** 3,
        to = a.look.lerp(b.look, e);
      cam.position.lerpVectors(a.pos, b.pos, e);
      cam.position.y *= 1 - mid * 0.34;
      cam.position.x += spot.x * mid * 0.35;
      // while its page stands still you move in a little, so that the flow never stops dead
      if (i && !still) cam.position.lerp(to, 0.045 * closer * (1 - smooth(k * 1.6)));
      cam.position.y += land * 14;
      cam.position.z += land * 5;
      to.x += (spot.x - to.x) * mid * 0.4;
      to.y += Math.sin(age * 60) * 0.1 * land;
      cam.lookAt(to);
      cam.rotateZ(mid * 0.12 * side(i) + land * 0.25);
      cam.updateMatrixWorld();
      sun.target.position.set(0, 0, to.z - 1);
      sun.position.set(-9, 22, to.z + 8);

      for (const l of play.name.list) {
        l.hit = Math.max(0, l.hit - dt * 1.6);
        const lit = still ? 0 : Math.max(0, 1 - Math.abs(age - 0.5 - l.x * 0.12) * 3),
          up = still ? 1 : Math.max(0.02, smooth((age - 0.35 - l.x * 0.1) * 3));
        l.face.emissiveIntensity = l.hit * 1.1 + lit * 1.4;
        l.face.color.set(CREAM).lerp(tone.set(LOOKS[0][1]), l.hit);
        l.mesh.scale.y = 0.75 * (1 - 0.35 * l.hit ** 3) * up;
      }
      for (const q of play.pops) {
        q.b.hit = Math.max(0, q.b.hit - dt * 3.2);
        q.b.lit.emissiveIntensity = 0.25 + q.b.hit * 1.8;
        q.b.ring.position.y = 0.52 - q.b.hit * 0.24;
        q.b.model.position.y = 1.14 + Math.sin(q.b.hit * Math.PI) * 0.14;
        q.b.model.rotation.y = t * 0.25 * on + q.x;
      }
      for (const f of flips) f.piv.rotation.y = f.s < 0 ? f.a : Math.PI - f.a;
      zones.forEach((z, n) => {
        if (!n || !z.visible) return;
        const d = p - n,
          before = clamp(1 + d),
          gone = clamp(d);
        z.drops.forEach((l, q) => {
          // the letters stand up one after another when the ball arrives, and drop when it has gone
          const turn = q / z.drops.length,
            up = d <= 0 ? smooth((before - 0.7 - turn * 0.16) / 0.13) : 1 - smooth((gone - 0.05 - turn * 0.12) / 0.1),
            flash = d <= 0 ? clamp(1 - Math.abs(before - 0.84 - turn * 0.16) * 14) : 0,
            wave = on && d === 0 ? Math.max(0, Math.sin(t * 1.7 - q * 0.55)) ** 12 * 0.35 : 0;
          l.mesh.visible = up > 0.01;
          l.mesh.scale.y = (phone ? 0.6 : 0.8) * Math.max(0.03, up);
          l.face.emissiveIntensity = flash * 1.3 + wave;
        });
        const hit = clamp(1 - Math.abs(d + 0.07) * 9);
        z.pop.lit.emissiveIntensity = 0.3 + hit * 1.8 + on * 0.12 * Math.sin(t * 3);
        z.pop.ring.position.y = 0.52 - hit * 0.22;
        z.pop.model.rotation.y = 0.55 + d * 3 + Math.sin(t * 0.5) * 0.3 * on + (Math.abs(d) < 0.5 ? spin : 0);
        for (const { o, digit: value, n: q } of z.reels.drums) {
          const turns = d <= 0 ? (1 - clamp((before - 0.45) / (0.42 + q * 0.03))) * (2 + q) : 0;
          o.rotation.x = -((9.5 - value) / 10 + turns) * TAU;
        }
      });
      for (const l of lamps) {
        const lit = still ? 1 : 0.5 + 0.5 * Math.sin(t * 5 - l.n * 0.9);
        l.m.color.copy(l.base).multiplyScalar(0.45 + 1.9 * lit ** 4 * (Math.abs(l.i - p) < 1 ? 1 : 0.3));
      }
      glow.position.set(spot.x, 1.8, spot.z);
      glow.intensity = 5 + mid * 26;
      glow.color.set(look(Math.round(p))[2]);

      // the same table upside down, for the lacquer to reflect
      mirror.projectionMatrix.copy(cam.projectionMatrix);
      mirror.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
      mirror.matrixAutoUpdate = mirror.matrixWorldAutoUpdate = false;
      mirror.matrixWorld.makeScale(1, -1, 1).multiply(cam.matrixWorld);
      mirror.matrixWorldInverse.copy(mirror.matrixWorld).invert();
      for (const z of zones) z.table.visible = false;
      for (const o of trail) o.visible = false;
      gl.shadowMap.needsUpdate = true;
      gl.setRenderTarget(wet);
      gl.render(scene, mirror);
      for (const z of zones) z.table.visible = true;
      for (const o of trail) o.visible = streak;
      film.draw(scene, cam, t);
    },
    destroy() {
      ear.abort();
      if (tally) tally.textContent = '';
      clear();
      for (const o of [room, ball, ...trail])
        o.traverse((m) => {
          m.geometry?.dispose();
          m.material?.dispose();
        });
      for (const g of [field, lampShape, rim, arrow, skirt, cap, band, drum]) g.dispose();
      for (const z of zones) z.art?.dispose();
      for (const x of [tiny, digits, blank, black, studio, wet, film]) x.dispose();
      sun.shadow.dispose();
      gl.dispose();
      gl.forceContextLoss();
    },
  };
}
