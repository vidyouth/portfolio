// Comic: every project is a page of an action comic, and its panels slam into place as you arrive.
import * as THREE from 'three';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { clamp, hash } from './kit';
import { standing, tower } from './shapes';
import { fit } from './type';

const raw = (c) => new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace),
  any = (px) => `italic 900 ${px}px "Anybody Variable"`,
  INK = '#0a0a0d',
  PAPER = '#fff9ec';
/** The main colour of a page and its opposite: the cover, then each project. outfits.css repeats the first as --glow. */
export const INKS = [
  ['#ff2f2a', '#ffe100'],
  ['#00a9f0', '#ffe100'],
  ['#ffd400', '#ff2f5a'],
  ['#ff2f6e', '#00c2f0'],
  ['#16c172', '#ffe100'],
  ['#ff6a13', '#1fb8ff'],
  ['#7a3cff', '#ffe100'],
  ['#00b8b0', '#ff3f6e'],
  ['#f5232d', '#22c4ff'],
];
/* The layouts. Everything is a share of the page below the running head.
   panels: four corners each, clockwise from the top left. is: what each one shows, 0 the model, 1 a detail, 2 the figure.
   hero: where the camera stands, as turn, height and distance. at: how far the model is from the middle of its panel.
   title, fig: x, y, width, height of the lettering. outfits.css puts the caption under `fig`. */
const WIDE = [
  {
    panels: [
      [
        [0, 0],
        [0.655, 0],
        [0.555, 1],
        [0, 1],
      ],
      [
        [0.675, 0],
        [1, 0],
        [1, 0.3],
        [0.638, 0.37],
      ],
      [
        [0.635, 0.4],
        [1, 0.33],
        [1, 1],
        [0.575, 1],
      ],
    ],
    is: [0, 1, 2],
    hero: [0.7, -0.12, 1.5],
    at: [-0.02, -0.15],
    title: [0.02, 0.05, 0.6, 0.27, -4],
    fig: [0.665, 0.385, 0.32, 0.19],
  },
  {
    panels: [
      [
        [0, 0],
        [1, 0],
        [1, 0.5],
        [0, 0.68],
      ],
      [
        [0, 0.71],
        [0.4, 0.638],
        [0.36, 1],
        [0, 1],
      ],
      [
        [0.42, 0.634],
        [1, 0.53],
        [1, 1],
        [0.38, 1],
      ],
    ],
    is: [0, 2, 1],
    hero: [-0.6, 0.35, 1.5],
    at: [0.27, 0],
    title: [0.02, 0.06, 0.56, 0.3, -6],
    fig: [0.025, 0.73, 0.32, 0.17],
  },
  {
    panels: [
      [
        [0, 0],
        [0.34, 0],
        [0.4, 0.5],
        [0, 0.42],
      ],
      [
        [0, 0.45],
        [0.404, 0.532],
        [0.46, 1],
        [0, 1],
      ],
      [
        [0.36, 0],
        [1, 0],
        [1, 1],
        [0.48, 1],
      ],
    ],
    is: [1, 2, 0],
    hero: [0.6, -0.1, 1.5],
    at: [-0.06, -0.12],
    title: [0.4, 0.05, 0.57, 0.27, -4],
    fig: [0.03, 0.55, 0.34, 0.24],
  },
];
const TALL = {
  panels: [
    [
      [0, 0],
      [1, 0],
      [1, 0.45],
      [0, 0.5],
    ],
    [
      [0, 0.515],
      [0.56, 0.487],
      [0.49, 0.73],
      [0, 0.73],
    ],
    [
      [0.58, 0.486],
      [1, 0.465],
      [1, 0.73],
      [0.51, 0.73],
    ],
  ],
  is: [0, 2, 1],
  hero: [0.7, -0.05, 1.7],
  at: [0, -0.09],
  title: [0.03, 0.03, 0.94, 0.16, -4],
  fig: [0.03, 0.54, 0.44, 0.1],
};
/** The same on a tablet held upright, where the words take less of the page. */
const TALLER = {
  ...TALL,
  panels: TALL.panels.map((p) => p.map(([x, y]) => [x, y * 1.12])),
  title: [0.03, 0.03, 0.94, 0.18, -4],
  fig: [0.03, 0.61, 0.44, 0.11],
};
const COVER = {
    panels: [
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ],
    ],
    is: [0],
    hero: [0.75, -0.2, 1.15],
    at: [0.03, -0.14],
    title: [0.03, 0.045, 0.94, 0.4, -3],
  },
  COVER_TALL = { ...COVER, title: [0.04, 0.04, 0.92, 0.22, -3], hero: [0.75, 0.3, 1.1], at: [0, 0.08] };
const FROM = [
  [-1.3, 0.14],
  [1.26, -0.6],
  [1.08, 1.3],
]; // where each panel flies in from

export default function comic({ projects, meshes, word, calm: still }) {
  const N = projects.length,
    inks = (i) => INKS[i ? ((i - 1) % (INKS.length - 1)) + 1 : 0];
  const gl = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  gl.outputColorSpace = THREE.LinearSRGBColorSpace;
  gl.autoClear = false;
  const full = new THREE.WebGLRenderTarget(4, 4, { samples: 4, resolveDepthBuffer: false });

  /* ---- what the inks share: four straight edges cut each panel, `rim` is how thick its black line is ---- */
  const U = {
    cut: { value: Array.from({ length: 4 }, () => new THREE.Vector3()) },
    rim: { value: 5 },
    a: { value: new THREE.Color() },
    b: { value: new THREE.Color() },
    res: { value: new THREE.Vector2() },
    mid: { value: new THREE.Vector2() },
    beat: { value: 0 },
    dotsize: { value: 8 },
    kind: { value: 0 },
    seed: { value: 0 },
    starry: { value: 1 },
  };
  const EDGE = `uniform vec3 cut[4];uniform float rim;
float edge(){vec2 p=gl_FragCoord.xy;float d=1e5;for(int i=0;i<4;i++)d=min(d,dot(cut[i].xy,p)+cut[i].z);return d;}
`,
    CUT = `${EDGE}uniform vec3 a,b;uniform vec2 res,mid;uniform float beat,dotsize,kind,seed,starry;
const vec3 INK=vec3(.035,.035,.05);
float hh(float n){return fract(sin(n*127.1+3.7)*43758.5453);}
float tone(float k){vec2 p=mat2(.7071,.7071,-.7071,.7071)*gl_FragCoord.xy/dotsize;return step(length(fract(p)-.5),sqrt(clamp(k,0.,1.))*.72);}
`;
  const back = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: { ...U },
      vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
      // 0: a burst of speed lines behind the model, 1: rushing stripes behind a detail, 2: a star behind the figure
      fragmentShader: `${CUT}void main(){float e=edge();if(e<0.)discard;vec2 q=(gl_FragCoord.xy-mid)/res.y;float r=length(q),an=atan(q.y,q.x);vec3 c;
if(kind<1.){float n=floor(an/6.28318*92.+beat*7.),w=hh(n+seed),ray=step(.5,fract(an/6.28318*92.+beat*7.)+w*.6-.25)*step(.16+.34*w,r);c=mix(b,vec3(1.),step(r,.30+.02*sin(an*9.)));c=mix(c,a,tone(smoothstep(.16,.85,r)*1.05));c=mix(c,INK,ray*step(.42+.3*w,r)*step(.42,w));}
else if(kind<2.){float y=(gl_FragCoord.y+gl_FragCoord.x*.25)/res.y;c=mix(b,a,tone(smoothstep(.0,.8,y+.1*sin(seed))));c=mix(c,vec3(1.),step(.93,hh(floor(y*150.)+beat*3.+seed)));c=mix(c,INK,step(.965,hh(floor(y*110.)+9.+beat*5.)));}
else{c=mix(b,a,tone(.12+r*.9));vec2 z=vec2(q.x*.62,q.y);float rz=length(z),ang=atan(z.y,z.x),tri=abs(fract(ang/6.28318*15.+beat*.04)-.5)*2.,star=(.125+.085*tri)*starry;c=mix(c,INK,step(rz,star+.014));c=mix(c,vec3(1.),step(rz,star));}
if(e<rim)c=INK;gl_FragColor=vec4(c,1.);}`,
    }),
  );
  back.frustumCulled = false;
  back.renderOrder = -9;
  // a thing in the picture: three flat tones, with dots in the half-shade
  const cel = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: 1.5,
    polygonOffsetUnits: 2,
    uniforms: { ...U },
    vertexShader:
      'attribute float tint;varying float vT;varying vec3 vN,vV;void main(){vT=tint;vN=normalMatrix*normal;vec4 v=modelViewMatrix*vec4(position,1.);vV=-v.xyz;gl_Position=projectionMatrix*v;}',
    fragmentShader: `${CUT}varying float vT;varying vec3 vN,vV;void main(){if(edge()<rim)discard;vec3 n=normalize(vN);if(dot(n,vV)<0.)n=-n;float l=dot(n,normalize(vec3(-.45,.8,.45)));
vec3 base=vT<.5?a:vT<1.5?vec3(1.):vT<2.5?mix(vec3(.13,.13,.18),a,.42):vT<3.5?b:mix(b,vec3(1.),.6),dark=mix(base*.42,a*.35,.35);
if(vT>.5&&vT<1.5)dark=l>.05?b:mix(b,a,.5)*.62;
vec3 c=l>.55?base:mix(base,dark,tone(smoothstep(.62,-.1,l)*1.15));if(l<-.12)c=mix(vec3(.05,.045,.07),dark,.55);if(l>.93)c=mix(base,vec3(1.),.35);gl_FragColor=vec4(c,1.);}`,
  });
  const lines = [];
  function inked(geo, thick) {
    const edges = new THREE.EdgesGeometry(geo, 28),
      m = new LineMaterial({ color: INK, linewidth: thick });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { cut: U.cut, rim: U.rim });
      s.fragmentShader = s.fragmentShader.replace('void main() {', `${EDGE}void main(){if(edge()<rim)discard;`);
    };
    // a stack of thin pages has many lines close together, which would run into one another
    const p = edges.attributes.position.array;
    let sum = 0;
    for (let i = 0; i < p.length; i += 6) sum += Math.hypot(p[i] - p[i + 3], p[i + 1] - p[i + 4], p[i + 2] - p[i + 5]);
    m.thick = thick * Math.min(1, (190 * (geo.height ?? 1)) / sum);
    lines.push(m);
    weigh(m);
    return new LineSegments2(new LineSegmentsGeometry().fromEdgesGeometry(edges), m);
  }
  let W = 1,
    H = 1,
    top = 44,
    phone = false,
    d = 1;
  function weigh(m) {
    m.linewidth = m.thick * d * (phone ? 0.62 : H / 1000 + 0.05);
    m.resolution.set(W * d, H * d);
  }
  const props = {};
  /** The model of project i, or the building for the cover. */
  function prop(i) {
    if (props[i]) return props[i];
    const g = i ? standing(meshes[i - 1]) : tower(meshes),
      inner = new THREE.Group().add(new THREE.Mesh(g, cel), inked(g, 4.2));
    inner.position.y = -g.height / 2;
    const o = new THREE.Group().add(inner);
    o.tall = g.height;
    o.visible = false;
    scene.add(o);
    return (props[i] = o);
  }
  // chips of the scenery, blown towards you
  const chip = new THREE.BoxGeometry(1, 1, 1);
  chip.setAttribute('tint', new THREE.BufferAttribute(new Float32Array(24).fill(1), 1));
  const chips = Array.from({ length: 13 }, (_, i) => {
    const g = new THREE.Group().add(new THREE.Mesh(chip, cel), inked(chip, 3));
    g.scale.set(0.05 + hash(i) * 0.12, 0.05 + hash(i + 5) * 0.1, 0.05 + hash(i + 9) * 0.12);
    return g;
  });
  const scene = new THREE.Scene().add(back, ...chips),
    cam = new THREE.PerspectiveCamera(58, 1, 0.05, 60);

  /* ---- lettering, drawn once for each page ---- */
  const sheet = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      transparent: true,
      depthTest: false,
      uniforms: { map: { value: null }, move: { value: new THREE.Vector2(0, 1) } },
      vertexShader:
        'varying vec2 vUv;uniform vec2 move;void main(){vUv=uv;vec2 c=vec2(0.,.4);gl_Position=vec4((position.xy-c)*move.y+c+vec2(move.x,0.),0.,1.);}',
      fragmentShader: 'varying vec2 vUv;uniform sampler2D map;void main(){vec4 c=texture2D(map,vUv);gl_FragColor=vec4(c.rgb/max(c.a,.001),c.a);}',
    }),
  );
  sheet.frustumCulled = false;
  const words = new THREE.Scene().add(sheet),
    nothing = new THREE.Scene(),
    flat = new THREE.Camera();
  // the press: inks a hair out of line, on rough paper
  const press = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      depthTest: false,
      uniforms: { map: { value: full.texture }, off: { value: new THREE.Vector2() }, flash: { value: 0 } },
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:
        'varying vec2 vUv;uniform sampler2D map;uniform vec2 off;uniform float flash;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}void main(){vec3 c=vec3(texture2D(map,vUv+off).r,texture2D(map,vUv).g,texture2D(map,vUv-off).b);c=mix(c,vec3(1.,.976,.925),.035);c*=.965+.05*h(floor(gl_FragCoord.xy));c*=vec3(1.,.985,.95);gl_FragColor=vec4(mix(c,vec3(1.),flash),1.);}',
    }),
  );
  press.frustumCulled = false;
  const last = new THREE.Scene().add(press);

  const layout = (i) => (i ? (phone ? (W > 760 ? TALLER : TALL) : WIDE[(i - 1) % 3]) : phone ? COVER_TALL : COVER),
    tall = () => H - top;
  /** Loud lettering: leaning, stacked deep, with a thick black line. */
  function shout(c, text, x, y, w, h, tilt, ink, block) {
    c.save();
    c.translate(x + w / 2, y + h / 2);
    c.rotate((tilt * Math.PI) / 180);
    c.transform(1, 0, -0.14, 1, 0, 0);
    c.lineJoin = 'round';
    const deep = Math.min(w, h) * 0.13,
      wide = w - deep,
      f = fit(c, any, text, wide, 1e9),
      sy = Math.min((h - deep) / f.h, 2.3),
      put = (dx, dy, how) => {
        c.save();
        c.translate(-wide / 2 + f.left - deep / 2 + dx, (-f.h * sy) / 2 + f.up * sy + dy);
        c.scale(1, sy);
        c[how](text, 0, 0);
        c.restore();
      };
    c.fillStyle = c.strokeStyle = INK;
    c.lineWidth = Math.max(9, h * 0.075);
    for (let k = deep; k >= 0; k -= 2) put(k, k * 0.8, 'strokeText');
    c.fillStyle = block;
    for (let k = deep; k > 0; k -= 1.5) put(k, k * 0.8, 'fillText');
    c.lineWidth = Math.max(5, h * 0.03);
    put(0, 0, 'strokeText');
    const g = c.createLinearGradient(0, -f.h * 0.9, 0, f.h * 0.1);
    for (const [k, colour] of [
      [0, '#fff'],
      [0.42, '#fff'],
      [0.43, ink],
      [1, ink],
    ])
      g.addColorStop(k, colour);
    c.fillStyle = g;
    put(0, 0, 'fillText');
    c.restore();
  }
  let sheets = {};
  function lettering(i) {
    if (sheets[i]) return sheets[i];
    const el = document.createElement('canvas'),
      k = Math.min(d, 2000 / Math.max(W, H)),
      { title, fig } = layout(i),
      h = tall(),
      p = projects[i - 1];
    el.width = W * k;
    el.height = H * k;
    const c = el.getContext('2d');
    c.scale(k, k);
    c.translate(0, top);
    const [x, y, w, t, tilt] = title,
      [block, ink] = inks(i);
    // a long name takes two lines on a phone
    const parts = (i && phone && p.name.length > 7 ? p.name.split(/ |(?<=[a-z])(?=[A-Z])/) : [i ? p.name : word]).map((s) => s.toUpperCase()),
      two = parts.length > 1,
      row = two ? t * 0.72 : t;
    parts.forEach((s, n) => shout(c, s, (x + (n ? w * 0.12 : 0)) * W, (y + n * row * 0.95) * h, w * W * (two ? 0.88 : 1), row * h, tilt, ink, block));
    if (i) shout(c, p.figure, fig[0] * W, fig[1] * h, fig[2] * W, fig[3] * h, 4, block, INK);
    const map = new THREE.CanvasTexture(el);
    map.premultiplyAlpha = true;
    for (const o of Object.keys(sheets))
      if (Math.abs(o - i) > 1) {
        sheets[o].dispose();
        delete sheets[o];
      }
    return (sheets[i] = map);
  }
  function tear() {
    for (const s of Object.values(sheets)) s.dispose();
    sheets = {};
  }

  /** Draws panel n of page i, moved by (dx, dy) of the page. */
  function panel(i, n, dx, dy, t) {
    const L = layout(i),
      what = L.is[n],
      hero = what === 0,
      X = (x) => (x + dx) * W * d,
      Y = (y) => (H - top - (y + dy) * tall()) * d,
      pts = L.panels[n].map(([x, y]) => [X(x), Y(y)]),
      xs = pts.map((p) => p[0]),
      ys = pts.map((p) => p[1]),
      [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    if (x1 < 0 || x0 > W * d || y1 < 0 || y0 > H * d) return;
    pts.forEach(([x, y], k) => {
      const [u, v] = pts[(k + 1) % 4],
        len = Math.hypot(u - x, v - y),
        nx = (v - y) / len,
        ny = (x - u) / len;
      U.cut.value[k].set(nx, ny, -(nx * x + ny * y));
    });
    // whichever way round the corners run, inside is positive
    const cx = xs.reduce((s, x) => s + x, 0) / 4,
      cy = ys.reduce((s, y) => s + y, 0) / 4;
    for (const c of U.cut.value) if (c.x * cx + c.y * cy + c.z < 0) c.negate();
    const [main, other] = inks(i).map(raw),
      star = what === 2;
    U.kind.value = what;
    U.seed.value = i * 3 + what;
    U.a.value.copy(what === 1 ? other : main);
    U.b.value.copy(what === 1 ? main : other);
    if (star) U.mid.value.set(X(L.fig[0] + L.fig[2] / 2), Y(L.fig[1] + L.fig[3] / 2));
    else U.mid.value.set(cx + (hero ? L.at[0] * W * d : 0), cy + (hero ? L.at[1] * tall() * d : 0));

    const o = prop(i);
    for (const other of Object.values(props)) other.visible = other === o && !star;
    const low = i && o.tall < 0.6, // a floor plan is seen from above
      [yaw, high, far] = hero ? (low ? [L.hero[0], 0.75, L.hero[2] * 1.12] : L.hero) : [2.2 + i, 0.5, 0.95],
      boil = still ? 0 : Math.floor(t * 8), // drawn again eight times a second
      size = Math.min(x1 - x0, (y1 - y0) * 1.15) / (H * d),
      away = (far * (hero ? (phone ? 0.92 : 1.02) * 1.55 : 0.92)) / Math.max(size, 0.2);
    o.scale.setScalar(i ? 1 / Math.max(0.9, o.tall * 0.92) : 0.36);
    o.rotation.set(0, yaw + (still ? 0 : Math.sin(t * 0.6) * 0.16) + (hash(boil) - 0.5) * 0.008 + (hero ? spin : 0), hero ? -0.06 : 0.12);
    cam.aspect = W / H;
    cam.position.set(0, high * away, away);
    cam.lookAt(0, 0, 0);
    // the whole page is one view; the camera is shifted so that each panel has its own middle
    cam.setViewOffset(W, H, (0.5 - U.mid.value.x / (W * d)) * W, (U.mid.value.y / (H * d) - 0.5) * H, W, H);
    chips.forEach((c, k) => {
      c.visible = hero;
      const a = hash(k + 2) * 6.28,
        r = (0.75 + hash(k + 7) * 0.75) * away * 0.42,
        q = still ? 0 : Math.floor(t * 12) / 12;
      c.position.set(Math.cos(a) * r, Math.sin(a) * r * 0.62, 0.1 + hash(k + 11) * 0.45 * away);
      c.rotation.set(q * 0.5 + k, q * 0.4 + k * 2, k);
    });
    const left = Math.max(0, Math.floor(x0)),
      foot = Math.max(0, Math.floor(y0));
    full.scissorTest = true;
    full.scissor.set(left, foot, Math.min(W * d, Math.ceil(x1)) - left, Math.min(H * d, Math.ceil(y1)) - foot);
    gl.setRenderTarget(full);
    gl.clearDepth();
    gl.render(scene, cam);
  }
  /** The lettering of page i; `big` is how far it is thrown at you: 0 in its place, 1 gone. */
  function letters(i, big, extra, mouse) {
    if (big > 0.98) return;
    sheet.material.uniforms.map.value = lettering(i);
    sheet.material.uniforms.move.value.set(mouse.x * -0.006, 1 + big * 1.7 + extra);
    full.scissorTest = false;
    gl.setRenderTarget(full);
    gl.render(words, flat);
  }

  let at = null,
    spin = 0,
    push = 0,
    grip = 9;
  return {
    canvas: gl.domElement,
    fonts: ['italic 900 50px "Anybody Variable"'],
    refresh: tear,
    /** Dragging the big panel turns its model. */
    drag(dx) {
      push = dx * 0.012;
      spin += push;
      grip = 0;
    },
    resize(v) {
      ({ W, H, phone, top, dpr: d } = v);
      const w = Math.round(W * d),
        h = Math.round(H * d);
      gl.setPixelRatio(1);
      gl.setSize(w, h, false);
      full.setSize(w, h);
      U.starry.value = phone ? 0.52 : 1;
      U.res.value.set(w, h);
      U.dotsize.value = Math.max(5, Math.max(5, H * 0.0088) * d); // any smaller and the dots run together
      U.rim.value = Math.max(4, H * 0.0062) * d;
      lines.forEach(weigh);
      tear();
    },
    frame({ p: goal, dt, mouse, t, age }) {
      if (still) goal = Math.round(goal);
      at = still || at === null || Math.abs(goal - at) > 1.6 ? goal : at + (goal - at) * (1 - Math.exp(-dt * 8));
      if (Math.abs(goal - at) < 0.0006) at = goal;
      this.at = at;
      if ((grip += dt) > 0.05) {
        spin += push;
        push *= Math.exp(-dt * 3);
        if (Math.abs(at - Math.round(at)) > 0.4) spin = push = 0;
      }
      const i = Math.min(N, Math.floor(at)),
        k = i ? at - i : clamp((at - 0.3) / 0.7), // the cover keeps still until it is out of sight
        entering = age < 1.6 && !still && k === 0;
      U.beat.value = still ? 0 : Math.floor(t * 8);
      full.scissorTest = false;
      gl.setRenderTarget(full);
      gl.setClearColor(raw(PAPER), 1);
      gl.clear();
      let jolt = 0;
      // the page you leave is thrown out, and the next one lands on top of it
      layout(i).panels.forEach((_, n) => {
        const [x, y] = FROM[n % 3],
          out = entering ? 1 - clamp((age - 0.1 - n * 0.16) / 0.22) ** 2 : 1.3 * clamp((k - 0.08 - n * 0.1) / 0.5) ** 2;
        if (entering && out > 0 && out < 0.3) jolt = 1;
        panel(i, n, x * out * (entering ? 1 : -1), y * out * (entering ? 1 : -1), t);
      });
      const late = Math.max(0, age - 0.8);
      letters(
        i,
        entering ? 1.2 * (1 - clamp((age - 0.55) / 0.25)) : clamp((k - 0.02) / 0.2),
        entering ? Math.exp(-late * 7) * Math.sin(late * 30) * 0.06 : 0,
        mouse,
      );
      if (k > 0.2) {
        layout(i + 1).panels.forEach((_, n) => {
          const [x, y] = FROM[n % 3],
            r = clamp((k - 0.28 - n * 0.17) / 0.3),
            q = 1 - r * r; // faster and faster until it hits
          if (q > 0 && q < 0.25) jolt = 1;
          if (r > 0) panel(i + 1, n, x * q, y * q, t);
        });
        letters(i + 1, 1 - clamp((k - 0.8) / 0.16), 0, mouse);
      } else if (k === 0 && !entering) {
        // while you read, the pages before and after are lettered
        const next = [i + 1, i - 1].find((n) => n >= 0 && n <= N && !(sheets[n] && props[n]));
        if (next !== undefined) props[next] ? gl.initTexture(lettering(next)) : prop(next);
      }
      // the last thing drawn covers the whole page, because only what lies inside the scissors reaches the picture
      full.scissorTest = false;
      gl.setRenderTarget(full);
      gl.render(nothing, flat);
      const u = press.material.uniforms;
      u.off.value.set((1.1 + Math.abs(mouse.x) * 0.8 + jolt * 4) / W, 0.6 / H);
      u.flash.value = entering ? Math.max(0, 0.5 - Math.abs(age - 0.8) * 6) : 0;
      gl.setRenderTarget(null);
      gl.render(last, flat);
    },
    destroy() {
      tear();
      for (const o of [...Object.values(props), ...chips])
        o.traverse((m) => {
          m.geometry?.dispose();
          m.material?.dispose();
        });
      full.dispose();
      gl.dispose();
      gl.forceContextLoss();
    },
  };
}
