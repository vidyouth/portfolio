// House: the building of the site, cut open. Every project has a room, and the name is painted across all of them, so that
// it is whole from one place only: where you stand when you arrive. Scrolling takes you into the first room and on through the house.
// The rooms and the light that bounces around in them come from Blender (scripts/artwork/house.py). The sun is drawn here, so it can move.
import * as THREE from 'three';
import { clamp, mix } from './kit';
import { MOVES, WALKS, walk } from './moves';

const ORDER = ['intro', 'referrai', 'rectifyclip', 'logpulse', 'vuln-triage', 'intentbridge', 'floorplan-rlvr', 'quill', 'hackforge'];
const FIELD = { intro: '#f1eee7', referrai: '#b94b32', rectifyclip: '#d8d0c1', logpulse: '#262623', 'vuln-triage': '#a7a69b', intentbridge: '#b94b32', 'floorplan-rlvr': '#f1eee7', quill: '#d8d0c1', hackforge: '#262623' };
/** What the name and the title are painted in: light on dark walls, dark on light ones. */
const PAINT = { intro: '#20201e', referrai: '#f1eee7', rectifyclip: '#20201e', logpulse: '#f1eee7', 'vuln-triage': '#20201e', intentbridge: '#f1eee7', 'floorplan-rlvr': '#20201e', quill: '#20201e', hackforge: '#f1eee7' };
/** paper, ink, terracotta, stone, sand, the wall itself, the cut through the building */
const TINT = ['#f1eee7', '#262623', '#b94b32', '#a7a69b', '#d8d0c1', null, '#f1eee7'];
/** Where each room is in the house: column and row. You walk through it like a snake, so the next room is always next door. */
const PLACE = [[0, 0], [1, 0], [2, 0], [2, 1], [1, 1], [0, 1], [0, 2], [1, 2], [2, 2], [0, 0]]; // and at the end back into the first one
const COLS = 3,
  ROWS = 3;
const TALL = 10, // a storey with its floor
  WALL = 0.5,
  LENS = 30;
const SHAPES = { wide: { slab: 1.5, w: 16.6, deep: 7 }, tall: { slab: 2.9, w: 4.75, deep: 4.4 } };
const CAP = 0.72; // how tall a capital is
const RAISED = [5, 1.7]; // how high the eye is above the middle of the picture: before the house, and in a room
const SPAN = 12,
  MOST = 1.6;
const DAY = new THREE.Color('#f1eee7'),
  NIGHT = new THREE.Color('#20201e');
/** Where you stand while you read about a choice: how far round, how high, and how far away. */
const SPOTS = [[0.42, 0.16, 1], [-0.3, 0.5, 0.92], [0.1, 0.05, 0.74], [-0.5, 0.24, 1.02], [0.5, 0.55, 0.9], [0, 0.3, 1.1]];
const ease = (t) => ((t = clamp(t)), t * t * (3 - 2 * t));
const raw = (hex) => new THREE.Color(hex);
const heros = (px, bold = true) => `${bold ? 700 : 400} ${px}px Heros`;

const LIGHT = /* glsl */ `
uniform sampler2D day,night,parts,name,titles,figure,grain;
uniform highp sampler2DShadow sunMap;
uniform mat4 sunAt,nameAt,titleAt[9],figureAt;
uniform vec2 told;
uniform vec3 sun,sunTone,origin[9],field[9],paint[9],tint[7];
uniform float stretch,inner,nights,named[9],titled[9],lit[9],soft;
`;
const VERTEX = /* glsl */ `
attribute vec4 look; // colour, part, room, stretch
attribute vec3 alt; // the way to its other shape
varying vec3 vAt,vN,vOwn;
varying vec2 vUv;
varying vec4 vSun;
varying float vHeat;
flat varying int vRoom,vTint;
vec3 spin(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
vec3 place(out vec3 n){
  int part=int(look.y+.5);
  vec4 q=texelFetch(parts,ivec2(0,part),0),m=texelFetch(parts,ivec2(1,part),0),c=texelFetch(parts,ivec2(2,part),0);
  vHeat=texelFetch(parts,ivec2(3,part),0).x;
  vec3 p=spin(q,(position+alt*c.w-c.xyz)*vec3(1.,m.w,1.))+c.xyz+m.xyz;
  n=spin(q,normal);
  p.x+=look.w*stretch;
  if(look.x>5.5&&abs(position.x)>inner+.1)p.x*=1.002; // no gap between two rooms
  return p;
}`;

/** `about` is what worlds.js knows about the site. */
export default function house({ projects, word, calm, area }) {
  const gl = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  gl.domElement.className = 'house';
  gl.autoClear = false;
  gl.setClearColor('#f1eee7');
  const cam = new THREE.PerspectiveCamera(),
    scene = new THREE.Scene(),
    shade = new THREE.Scene();
  const sheet = (draw) => {
    const el = document.createElement('canvas');
    const t = new THREE.CanvasTexture(el);
    t.colorSpace = THREE.NoColorSpace;
    t.anisotropy = 8;
    t.paint = () => {
      draw(el, el.getContext('2d'));
      t.dispose();
      t.needsUpdate = true;
    };
    return t;
  };
  let W = 1,
    H = 1,
    bar = 0,
    phone = false,
    shape = null, // the rooms that are loaded
    cell = 17, // how wide a room is with its walls
    ready = false,
    gone = false;

  const depth = new THREE.DepthTexture(2048, 2048, THREE.UnsignedIntType);
  depth.compareFunction = THREE.LessEqualCompare;
  depth.minFilter = depth.magFilter = THREE.LinearFilter;
  const sunView = new THREE.WebGLRenderTarget(2048, 2048, { depthTexture: depth });
  const sunCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 60, 104);

  /* ---- paint ---- */
  /** The name, from the floor to the ceiling of the last storey, or of more storeys where the page is narrow. */
  let sign = null; // what is painted at the end of the page, in place of the name
  const name = sheet((el, c) => {
    const w = (el.width = phone ? 1280 : 2048),
      h = (el.height = Math.round((w * (H - bar)) / W)),
      room = (h / ROWS) * (1 - SHAPES[shape].slab / TALL), // from floor to ceiling
      edge = w * (phone ? 0.03 : 0.0165),
      left = sign !== null && !phone ? w / COLS + edge : edge, // the first rooms are behind the form then
      said = sign ?? word,
      em = (text) => {
        c.font = heros(100);
        c.letterSpacing = '-4px';
        return (c.measureText(text).width + 4) / 100;
      },
      split = (n) => Array.from({ length: n }, (_, i) => said.slice(Math.ceil((said.length * i) / n), Math.ceil((said.length * (i + 1)) / n))),
      fit = (text) => (w - edge - left) / em(text),
      lines = [3, 2, 1].map(split).find((l) => fit(l[0]) * CAP < room * 1.12) ?? [said];
    c.fillStyle = '#000';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#fff';
    lines.forEach((text, i) => {
      const px = Math.min(fit(text), room / CAP),
        wide = Math.min(sign ? 1 : 1.16, fit(text) / px), // a low window gets broader letters, and then more air
        air = sign ? 0 : ((fit(text) - px * wide) * em(text)) / Math.max(1, text.length - 1);
      c.save();
      c.translate(left, (h * (ROWS - lines.length + i)) / ROWS + room / 2 + (px * CAP) / 2);
      c.scale(wide, 1);
      c.font = heros(px);
      c.letterSpacing = `${-0.04 * px + air / wide}px`;
      c.fillText(text, 0, 0);
      c.restore();
    });
  });
  /** The figure of the project you read about, as wide as its room. */
  let told = 0;
  const figure = sheet((el, c) => {
    const w = (el.width = phone ? 800 : 1600),
      h = (el.height = Math.round((w * (H - bar)) / W)),
      room = h * (1 - SHAPES[shape].slab / TALL),
      edge = phone ? (WALL / 2 / cell + 0.045) * w : w * 0.035,
      text = projects[told - 1]?.figure ?? '';
    c.fillStyle = '#000';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#fff';
    c.font = heros(100);
    c.letterSpacing = '-6px';
    const px = Math.min(((w - edge * 2) / (c.measureText(text).width + 6)) * 100, (room * 0.8) / CAP);
    c.font = heros(px);
    c.letterSpacing = `${-0.06 * px}px`;
    c.fillText(text, edge - px * 0.03, room * (phone ? 0.34 : 0.5) + (px * CAP) / 2);
  });
  /** The titles, one tile for each room. */
  const titles = sheet((el, c) => {
    const w = phone ? 640 : 1360,
      h = phone ? 1024 : 680;
    el.width = w * 3;
    el.height = h * 3;
    c.fillStyle = '#000';
    c.fillRect(0, 0, el.width, el.height);
    c.fillStyle = '#fff';
    // in the first room you read who this is
    const words = (document.querySelector('.say h2')?.textContent ?? '').split(' '),
      // in lines that are as short as they can be
      split = (from, rows) => {
        if (rows === 1) return [words.slice(from).join(' ')];
        const long = (l) => Math.max(...l.map((s) => s.length));
        return words.slice(from + 1).map((_, i) => [words.slice(from, from + 1 + i).join(' '), ...split(from + 1 + i, rows - 1)]).reduce((a, b) => (long(b) < long(a) ? b : a), [words.slice(from).join(' ')]);
      },
      hall = split(0, phone ? 3 : 2);
    [{ slug: 'intro', name: '' }, ...projects].forEach((p, i) => {
      const lines = !i ? hall : (!phone && p.slug === 'intentbridge' ? null : LINES[p.slug]) ?? [p.name], // above the arch
        { slab } = SHAPES[shape ?? 'wide'],
        room = h * (1 - slab / TALL);
      c.save();
      c.translate((i % 3) * w, Math.floor(i / 3) * h);
      c.beginPath();
      c.rect(0, 0, w, h);
      c.clip();
      c.font = heros(100, false);
      c.letterSpacing = '-6px';
      const edge = phone ? (WALL / 2 / cell + 0.03) * w : 0, // clear of the walls
        widest = Math.max(...lines.map((s) => c.measureText(s).width + 6)),
        // the letters keep their form, although a tile is as wide as the screen
        flat = (H - bar) / W / (h / w),
        px = Math.min(((phone ? w - edge * 2 : w * (lines.length > 1 || p.slug === 'quill' ? 0.6 : 0.64)) / flat / widest) * 100, (room * (phone ? 0.36 : 0.62)) / (0.86 * lines.length));
      c.scale(flat, 1);
      c.font = heros(px, false);
      c.letterSpacing = `${-0.06 * px}px`;
      const right = RIGHT.has(p.slug) && !phone;
      lines.forEach((s, k) => {
        const long = c.measureText(s).width + 0.06 * px,
          x = right ? w / flat - long - h * 0.05 : phone ? edge / flat : h * 0.045;
        c.fillText(s, x, h * 0.04 + px * (0.77 + k * 0.86));
      });
      c.restore();
    });
  });
  const grain = (() => {
    const n = 256,
      d = new Uint8Array(n * n * 4);
    let s = 7;
    const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    // plaster: fine sand over soft trowel marks that repeat without a seam
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const a = (x / n) * 6.2832,
          b = (y / n) * 6.2832,
          v = 0.5 + 0.16 * Math.sin(a * 2 + Math.sin(b * 3) * 1.4) * Math.sin(b * 2 + Math.cos(a * 3)) + (r() - 0.5) * 0.5 + (r() > 0.985 ? -0.35 : 0);
        d.fill(clamp(v) * 255, (y * n + x) * 4, (y * n + x) * 4 + 3);
      }
    const t = new THREE.DataTexture(d, n, n);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 4;
    t.needsUpdate = true;
    return t;
  })();

  const each = (f) => ORDER.map(f),
    U = {
      day: { value: null },
      night: { value: null },
      parts: { value: null },
      name: { value: name },
      titles: { value: titles },
      figure: { value: figure },
      figureAt: { value: new THREE.Matrix4() },
      told: { value: new THREE.Vector2() }, // the room it is in, and how much of it is there
      grain: { value: grain },
      sunMap: { value: depth },
      sunAt: { value: new THREE.Matrix4() },
      nameAt: { value: new THREE.Matrix4() },
      titleAt: { value: each(() => new THREE.Matrix4()) },
      sun: { value: new THREE.Vector3() },
      sunTone: { value: raw('#ffeedd').multiplyScalar(0.74) },
      origin: { value: each(() => new THREE.Vector3()) },
      field: { value: each((s) => raw(FIELD[s])) },
      paint: { value: each((s) => raw(PAINT[s])) },
      tint: { value: TINT.map((c) => raw(c ?? '#fff')) },
      stretch: { value: 0 },
      inner: { value: 0 }, // half of how wide a room was made
      nights: { value: 0 },
      named: { value: each(() => 1) },
      titled: { value: each(() => 0) },
      lit: { value: each(() => 1) },
      soft: { value: 1 },
    };
  const wallMat = new THREE.ShaderMaterial({
    uniforms: U,
    side: THREE.DoubleSide,
    vertexShader: `${LIGHT}${VERTEX}
void main(){
  vec3 n,p=place(n);
  vRoom=int(look.z+.5);vTint=int(look.x+.5);
  vOwn=position;vUv=uv;vN=n;vAt=p+origin[vRoom];
  vSun=sunAt*vec4(vAt+n*.03,1.);
  gl_Position=projectionMatrix*viewMatrix*vec4(vAt,1.);
}`,
    fragmentShader: `precision highp sampler2DShadow;
${LIGHT}
varying vec3 vAt,vN,vOwn;
varying vec2 vUv;
varying vec4 vSun;
varying float vHeat;
flat varying int vRoom,vTint;
/** Letters with a clean edge, however large they are drawn. */
float ink(sampler2D sheet,vec2 at){
  float v=texture2D(sheet,at).r,w=clamp(fwidth(v)*.8,.06,.5);
  return smoothstep(.5-w,.5+w,v);
}
float reach(vec3 n){
  float d=dot(n,sun);
  if(d<=0.)return 0.;
  vec3 s=vSun.xyz;
  if(s.x<0.||s.x>1.||s.y<0.||s.y>1.)return d;
  float a=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)*.8,v=0.;
  for(int i=0;i<6;i++){
    float r=sqrt((float(i)+.5)/6.)*soft,t=float(i)*2.39996+a;
    v+=texture(sunMap,vec3(s.xy+r*vec2(cos(t),sin(t)),s.z-.0007));
  }
  return d*v/6.;
}
void main(){
  vec3 n=normalize(vN);
  if(!gl_FrontFacing)n=-n;
  vec3 base=vTint==5?field[vRoom]:tint[vTint];
  if(vTint!=6)base=mix(base,tint[2],clamp(vHeat,0.,1.));
  // paint goes on whatever stands in its way, like a slide on a wall
  vec4 q=nameAt*vec4(vAt,1.);
  vec2 at=q.xy/q.w*.5+.5;
  float k=0.;
  if(named[vRoom]>0.)k=ink(name,at)*named[vRoom];
  if(titled[vRoom]>0.&&vTint!=6){
    q=titleAt[vRoom]*vec4(vAt,1.);
    at=q.xy/q.w*.5+.5;
    if(at.x>0.&&at.x<1.&&at.y>0.&&at.y<1.){
      vec2 tile=vec2(float(vRoom%3),float(2-vRoom/3));
      k=max(k,ink(titles,(tile+at)/3.)*titled[vRoom]);
    }
  }
  if(told.y>0.&&vRoom==int(told.x+.5)&&vTint!=6){
    q=figureAt*vec4(vAt,1.);
    at=q.xy/q.w*.5+.5;
    if(at.x>0.&&at.x<1.&&at.y>0.&&at.y<1.)k=max(k,ink(figure,at)*told.y);
  }
  base=mix(base,vTint==6?tint[1]:paint[vRoom],k);
  // plaster
  vec3 w=abs(n);
  vec2 g=w.x>w.y&&w.x>w.z?vOwn.zy:w.y>w.z?vOwn.xz:vOwn.xy;
  float sand=texture2D(grain,g*.8).r-.5;
  base*=1.+sand*.06;
  vec3 light=texture2D(day,vUv).rgb*${MOST.toFixed(1)}*(1.-nights)*lit[vRoom];
  light+=(texture2D(night,vUv).rgb*${(MOST * 1.55).toFixed(2)}+vec3(.13,.11,.1)*max(0.,n.z))*nights*lit[vRoom];
  light+=sunTone*reach(normalize(n+vec3(sand*.12)))*(1.-nights)*(.08+.92*lit[vRoom]);
  vec3 c=base*light;
  // a soft shoulder, so that paper in the sun is paper and not a lamp
  c=c/(1.+max(vec3(0.),c-.72)*.55);
  // letters stay readable in the shade
  c=mix(c,base*.92,k*.5*(1.-.5*nights));
  if(vTint==6)c=mix(base,mix(tint[1]*.742,paint[1],k),nights);
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`,
  });
  const shadeMat = new THREE.ShaderMaterial({
    uniforms: U,
    side: THREE.DoubleSide,
    colorWrite: false,
    vertexShader: `${LIGHT}${VERTEX}
void main(){vec3 n,p=place(n);gl_Position=projectionMatrix*viewMatrix*vec4(p+origin[int(look.z+.5)],1.);}`,
    fragmentShader: 'void main(){gl_FragColor=vec4(1.);}',
  });
  shadeMat.uniforms = { ...U, sunMap: { value: null } };
  let mesh = null,
    under = null;

  /* ---- the rooms ---- */
  const loads = {};
  const load = (kind) =>
    (loads[kind] ??= (async () => {
      const pictures = new THREE.TextureLoader();
      const [buffer, day, night] = await Promise.all([
        shapes(kind),
        pictures.loadAsync(`/house/${kind}-day.webp`),
        pictures.loadAsync(`/house/${kind}-night.webp`),
      ]);
      for (const t of [day, night]) Object.assign(t, { colorSpace: THREE.SRGBColorSpace, generateMipmaps: true, anisotropy: 4 });
      const start = 4 + new DataView(buffer).getUint32(0, true),
        head = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, start - 4))),
        verts = ORDER.reduce((s, id) => s + head[id].verts, 0),
        corners = ORDER.reduce((s, id) => s + head[id].indices, 0),
        position = new Float32Array(verts * 3),
        normal = new Int8Array(verts * 4),
        uv = new Uint16Array(verts * 2),
        look = new Float32Array(verts * 4),
        alt = new Float32Array(verts * 3),
        index = new Uint32Array(corners),
        first = {};
      let v = 0,
        n = 0,
        parts = 0;
      ORDER.forEach((id, room) => {
        const { at, verts: count, indices, parts: own } = head[id],
          view = new DataView(buffer, start + at);
        first[id] = parts;
        for (let i = 0; i < count; i++) {
          const o = i * 24;
          for (let a = 0; a < 3; a++) {
            position[(v + i) * 3 + a] = (view.getInt16(o + a * 2, true) / 32767) * SPAN;
            normal[(v + i) * 4 + a] = view.getInt8(o + 8 + a);
            alt[(v + i) * 3 + a] = (view.getInt16(o + 16 + a * 2, true) / 32767) * SPAN;
          }
          uv[(v + i) * 2] = view.getUint16(o + 12, true);
          uv[(v + i) * 2 + 1] = view.getUint16(o + 14, true);
          look.set([view.getUint8(o + 7), parts + view.getUint8(o + 11), room, view.getInt8(o + 6) / 127], (v + i) * 4);
        }
        const from = new Uint16Array(buffer, start + at + count * 24, indices);
        for (let i = 0; i < indices; i++) index[n + i] = from[i] + v;
        v += count;
        n += indices;
        parts += own;
      });
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(position, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(normal, 4, true));
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2, true));
      geo.setAttribute('look', new THREE.BufferAttribute(look, 4));
      geo.setAttribute('alt', new THREE.BufferAttribute(alt, 3));
      geo.setIndex(new THREE.BufferAttribute(index, 1));
      // how each part has moved: its turn, where it went (with how tall it is), the point it turns about (with its shape), and its colour
      const moves = new Float32Array(parts * 16);
      for (let i = 0; i < parts; i++) moves.set(REST, i * 16);
      const table = new THREE.DataTexture(moves, 4, parts, THREE.RGBAFormat, THREE.FloatType);
      table.needsUpdate = true;
      return { geo, day, night, table, moves, first, head };
    })());
  let rooms = null;
  async function furnish(kind) {
    const r = await load(kind);
    if (gone || kind !== shape) return;
    rooms = r;
    Object.assign(U.day, { value: r.day });
    Object.assign(U.night, { value: r.night });
    U.parts.value = r.table;
    mesh?.removeFromParent();
    under?.removeFromParent();
    mesh = new THREE.Mesh(r.geo, wallMat);
    under = new THREE.Mesh(r.geo, shadeMat);
    mesh.frustumCulled = under.frustumCulled = false;
    scene.add(mesh);
    shade.add(under);
    ready = true;
    stale = true;
  }
  let stale = true; // the shadows have to be drawn again

  /* ---- what moves ---- */
  const runs = new Map(), // rooms that are busy, and since when
    played = new Set(),
    rounds = new Set(); // rooms whose object you have walked round
  const Q = new THREE.Quaternion(),
    TURN = new THREE.Euler();
  /** Puts one part of the building somewhere else. */
  function put(part, b, { x = 0, y = 0, z = 0, h = 1, turn = 0, roll = 0, alt = 0, heat = 0, about = b }) {
    Q.setFromEuler(TURN.set(roll, turn, 0, 'YXZ'));
    rooms.moves.set([Q.x, Q.y, Q.z, Q.w, x, y, z, h, (about[0] + about[3]) / 2, roll ? (b[1] + b[4]) / 2 : b[1], (about[2] + about[5]) / 2, alt, heat, 0, 0, 0], part * 16);
  }
  /** Moves everything that is busy. `p` is where you stand. */
  function stir(p, now, dt) {
    let busy = false;
    for (const [i, s] of runs) {
      const id = ORDER[i],
        { time, at } = MOVES[id],
        { form, box } = rooms.head[id],
        from = rooms.first[id] + form[0],
        boxes = (rooms.head[id].forms ??= box.slice(form[0], form[0] + form[1]));
      runs.set(i, s + dt);
      if (s + dt >= time) {
        runs.delete(i);
        for (let n = 0; n < form[1]; n++) rooms.moves.set(REST, (from + n) * 16);
      } else at(s + dt, (n, how) => put(from + n, boxes[n], how), boxes);
      busy = true;
    }
    if (!calm && !phone)
      ORDER.forEach((id, i) => {
        if (p > 0.6 && Math.abs(p - i) > 1) return;
        const [n, reach] = WALKS[id],
          one = rooms.head[id].people[n];
        if (one === undefined) return;
        const { x, way, rock, up } = walk(now, reach, i),
          b = rooms.head[id].box[one];
        Q.setFromEuler(TURN.set(0, way < 0 ? Math.PI : 0, rock));
        rooms.moves.set([Q.x, Q.y, Q.z, Q.w, x, up, 0, 1, (b[0] + b[3]) / 2, b[1], (b[2] + b[5]) / 2, 0, 0, 0, 0, 0], (rooms.first[id] + one) * 16);
        busy = true;
      });
    if (busy) rooms.table.needsUpdate = stale = true;
  }

  /* ---- where you stand ---- */
  const far = TALL / 2 / Math.tan((LENS * Math.PI) / 360);
  const centre = (i, v = new THREE.Vector3()) => v.set((PLACE[i][0] - (COLS - 1) / 2) * cell, ((ROWS - 1) / 2 - PLACE[i][1]) * TALL, 0);
  const middle = new THREE.Vector3();
  const A = new THREE.Vector3(),
    B = new THREE.Vector3();
  /**
   * Looks straight at the house from a distance of `z`, with the cut face of the house filling the page around `x`, `y`.
   * `ox` and `oy` move the eye and not the picture, like the shift lens of an architect: walls stay upright, and what is
   * painted or written on the cut face stays where it is. `half` is half of how much of the house is as high as the page.
   */
  function aimed(c, x, y, z, ox, oy, head = true, half = z * Math.tan((LENS * Math.PI) / 360)) {
    const
      wide = (half * W) / (H - bar),
      top = half * (head ? 1 + (2 * bar) / (H - bar) : 1), // the running head covers the top of the canvas
      near = z * 0.5,
      k = near / z;
    c.position.set(x + ox, y + oy, z);
    c.updateMatrixWorld(true);
    c.projectionMatrix.makePerspective((-wide - ox) * k, (wide - ox) * k, (top - oy) * k, (-half - oy) * k, near, z + 14);
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    c.matrixWorldInverse.copy(c.matrixWorld).invert();
  }
  function lay() {
    const { slab, w } = SHAPES[shape];
    cell = (TALL * W) / (H - bar);
    U.inner.value = w / 2;
    U.stretch.value = (cell - WALL - w) / 2;
    ORDER.forEach((_, i) => {
      centre(i, U.origin.value[i]);
      U.origin.value[i].y += slab - TALL / 2;
    });
    // paint is thrown from where you stand
    aimed(cam, 0, 0, far * ROWS, 0, RAISED[0], false);
    U.nameAt.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    title(false);
    stale = true;
  }
  /** Throws the titles into the rooms: from inside each room, or all of them from in front of the house. */
  function title(outside) {
    fromOutside = outside;
    ORDER.forEach((_, i) => {
      centre(i, A);
      if (outside) aimed(cam, A.x, A.y, far * ROWS, -A.x, RAISED[0] - A.y, false, TALL / 2);
      else aimed(cam, A.x, A.y, far, 0, RAISED[1], false);
      U.titleAt.value[i].multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    });
  }
  /** p: 0 the whole house, 1 the first room, 1.5 between the first and the second. */
  function stand(p, eye, leg = null) {
    if (leg ? !leg[0] : p <= 1) {
      const t = ease(leg ? leg[2] : p),
        z = far * Math.exp(mix(Math.log(ROWS), 0, t)), // every moment comes closer by the same part
        k = (far * ROWS - z) / (far * (ROWS - 1));
      centre(leg?.[1] ?? 1, B);
      return eye.set(B.x * k, B.y * k, z);
    }
    const i = leg?.[0] ?? Math.min(PLACE.length - 1, Math.floor(p)),
      j = leg?.[1] ?? Math.min(PLACE.length - 1, i + 1),
      t = leg?.[2] ?? p - i;
    centre(i, A);
    centre(j, B);
    eye.lerpVectors(A, B, t);
    eye.z = far * (1 + Math.min(0.8, 0.32 * Math.hypot((A.x - B.x) / cell, (A.y - B.y) / TALL)) * Math.sin(Math.PI * t) ** 2);
    return eye;
  }

  let inside = 0; // 0 in front of the house, 1 in a room
  let flight = null; // from one place in the house straight to another
  const stood = { p: 0, t: -9, seat: false, eye: new THREE.Vector3() };
  /** When you jump to another room, you step back until you see both, and go in there. Moves `eye`. */
  function fly(p, dt, t, seat) {
    if (!calm && Math.abs(p - stood.p) > 0.6 && t - stood.t < 0.5 && !seat && !stood.seat) {
      const from = stood.eye.clone();
      flight = { from, t: 0, back: Math.min(0.9, Math.hypot(from.x - eye.x, from.y - eye.y) / cell / 3) };
    }
    if (flight) {
      flight.t += dt / (1.05 + flight.back * 0.5);
      const { from, back } = flight,
        e = ease(flight.t),
        z = Math.exp(mix(Math.log(from.z), Math.log(eye.z), e)),
        k = Math.abs(from.z - eye.z) > far * 0.4 ? (from.z - z) / (from.z - eye.z) : e;
      if (flight.t >= 1) flight = null;
      else eye.set(mix(from.x, eye.x, k), mix(from.y, eye.y, k), Math.min(far * ROWS, z * (1 + back * Math.sin(Math.PI * e) ** 2)));
    }
    Object.assign(stood, { p, t, seat });
    stood.eye.copy(eye);
  }
  /** Walks round what stands in room `i`. */
  function around(i, { w, h, k, spot = null, aside = 0, above = 0 }, mouse, dt) {
    const { mid, reach } = (rooms.head[ORDER[i]].stands ??= stands(i)),
      side = Math.sign(mid[0]) || 1,
      half = Math.tan((walker.fov * Math.PI) / 360),
      want = spot === null ? [phone ? mix(-0.36, 0.36, k) * Math.min(1, (h / w) ** 2) : side * mix(-0.62, 0.34, k), mix(0.1, 0.42, Math.sin(k * Math.PI)), 1] : SPOTS[spot % SPOTS.length].map((v, a) => (a ? v : v * -side * (phone ? 0.55 : 1)));
    // along the page you walk with your finger, and from choice to choice by yourself
    if (spot === null || calm || view.i !== i || now - view.t > 0.4) view.at = want;
    else view.at = view.at.map((v, a) => v + (want[a] - v) * (1 - Math.exp(-dt * 3.2)));
    Object.assign(view, { i, t: now });
    const turn = view.at[0] + mouse.x * 0.16,
      up = view.at[1] - mouse.y * 0.07,
      far = Math.max((reach[0] * (phone ? 1.02 : 1.12)) / (half * Math.min(1, (w / h) * (aside ? 0.5 : 1))), (reach[1] * 1.5) / half) * view.at[2];
    walker.aspect = w / h;
    centre(i, A);
    A.x += mid[0] + side * Math.abs(mid[0] > 1 || mid[0] < -1 ? U.stretch.value * 0.42 : 0);
    A.y += SHAPES[shape].slab - TALL / 2 + mid[1];
    A.z += mid[2];
    walker.position.set(A.x + Math.sin(turn) * Math.cos(up) * far, A.y + Math.sin(up) * far, A.z + Math.cos(turn) * Math.cos(up) * far);
    walker.lookAt(A);
    walker.updateProjectionMatrix();
    walker.projectionMatrix.elements[8] = -aside; // beside the words
    walker.projectionMatrix.elements[9] = -above;
    walker.projectionMatrixInverse.copy(walker.projectionMatrix).invert();
    walker.updateMatrixWorld(true);
  }
  /** From there to the one place where the figure on the walls can be read. */
  function front(i, k, mouse) {
    centre(i, A);
    if (told !== i) {
      told = i;
      figure.paint();
      aimed(cam, A.x, A.y, far, 0, RAISED[1], false);
      U.figureAt.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    }
    aimed(cam, A.x, A.y, far, mouse.x * 2.6, RAISED[1] - mouse.y * 1.3, false);
    walker.position.lerp(cam.position, k);
    walker.quaternion.slerp(cam.quaternion, k);
    const from = walker.projectionMatrix.elements,
      to = cam.projectionMatrix.elements;
    for (let n = 0; n < 16; n++) from[n] = mix(from[n], to[n], k);
    walker.projectionMatrixInverse.copy(walker.projectionMatrix).invert();
    walker.updateMatrixWorld(true);
  }
  let now = 0;
  const view = { i: 0, t: -1, at: null };
  /** The middle of the object in room `i`, and how far it reaches to the side and up. */
  function stands(i) {
    const { form, box } = rooms.head[ORDER[i]],
      all = box.slice(form[0], form[0] + form[1]),
      low = [0, 1, 2].map((a) => Math.min(...all.map((b) => b[a]))),
      high = [3, 4, 5].map((a) => Math.max(...all.map((b) => b[a])));
    return { mid: low.map((v, a) => (v + high[a]) / 2), reach: [(high[0] - low[0]) / 2, (high[1] - low[1]) / 2] };
  }
  const walker = new THREE.PerspectiveCamera(38, 1, 1, 90);

  const eye = new THREE.Vector3(),
    air = new THREE.Color(), // around the house
    sunWas = new THREE.Vector3(),
    boxWas = new THREE.Vector4(),
    X = new THREE.Vector3(),
    Y = new THREE.Vector3();
  const was = { x: 0, y: 0 };
  let fromOutside = false,
    lampsOn = false,
    evening = null, // how dark it is outside
    struck = 9, // seconds since the lamps went on
    lamps = null, // the rooms that are chosen
    since = 0; // for how long
  let loose = 0; // how much the pointer has moved lately
  function sunlight(mouse, p) {
    // the light falls to the right and into the rooms; the pointer moves the sun
    U.sun.value.set(-0.62 + mouse.x * 0.5, 0.55 - mouse.y * 0.22, 1).normalize();
    const { sun } = U,
      half = (eye.z * Math.tan((LENS * Math.PI) / 360)) * 1.08,
      wide = (half * W) / (H - bar),
      deep = SHAPES[shape].deep;
    sunCam.position.set(eye.x, eye.y, -deep / 2).addScaledVector(sun.value, 80);
    sunCam.up.set(0, 1, 0);
    sunCam.lookAt(eye.x, eye.y, -deep / 2);
    sunCam.updateMatrixWorld(true);
    // as large as what you see of the house, seen from the sun
    X.setFromMatrixColumn(sunCam.matrixWorld, 0);
    Y.setFromMatrixColumn(sunCam.matrixWorld, 1);
    const w = Math.abs(X.x) * wide + Math.abs(X.y) * half + (Math.abs(X.z) * deep) / 2 + 0.5,
      h = Math.abs(Y.x) * wide + Math.abs(Y.y) * half + (Math.abs(Y.z) * deep) / 2 + 0.5;
    if (!stale && sunWas.distanceToSquared(sun.value) < 1e-7 && Math.abs(boxWas.x - eye.x) + Math.abs(boxWas.y - eye.y) + Math.abs(boxWas.z - w) + Math.abs(boxWas.w - h) < 1e-3) return;
    sunWas.copy(sun.value);
    boxWas.set(eye.x, eye.y, w, h);
    Object.assign(sunCam, { left: -w, right: w, top: h, bottom: -h });
    sunCam.updateProjectionMatrix();
    U.sunAt.value.makeTranslation(0.5, 0.5, 0.5).multiply(new THREE.Matrix4().makeScale(0.5, 0.5, 0.5)).multiply(sunCam.projectionMatrix).multiply(sunCam.matrixWorldInverse);
    U.soft.value = 0.05 / (2 * h);
    gl.setRenderTarget(sunView);
    gl.clear();
    gl.render(shade, sunCam);
    gl.setRenderTarget(null);
    stale = false;
  }

  return {
    canvas: gl.domElement,
    fonts: ['700 50px Heros', '400 50px Heros'],
    resize(v) {
      ({ W, H, phone } = v);
      bar = v.top;
      gl.setPixelRatio(v.dpr);
      gl.setSize(W, H, false);
      const kind = phone ? 'tall' : 'wide';
      if (kind !== shape) {
        shape = kind;
        furnish(kind);
      }
      lay();
      name.paint();
      titles.paint();
      told = 0;
    },
    refresh() {
      if (!shape) return;
      name.paint();
      titles.paint();
    },
    /** Settles when the rooms are here. */
    get arrived() {
      return loads[shape];
    },
    /** How far you are inside, 0 to 1. After a jump that takes a moment. */
    get inside() {
      return inside;
    },
    /** 1 when you stand still, and less while you fly to another room. */
    get landed() {
      return flight ? ease(flight.t * 3 - 2) : 1;
    },
    /** The object in room `i` does what it does. False when it is still at it. */
    run(i) {
      if (!ready || runs.has(i) || !MOVES[ORDER[i]]) return false;
      played.add(i);
      runs.set(i, 0);
      return true;
    },
    /** What is painted at the end of the page: a greeting, or the name of whoever is writing. */
    greet(text) {
      const now = text.trim().toLocaleUpperCase().slice(0, 14) || 'HELLO';
      if (!shape || now === sign || sign === null) return;
      sign = now;
      name.paint();
    },
    /**
     * At the end of the page the whole house comes back. `dusk` is how far the evening is, `seat` where the house stands on
     * the page ({ x, y, w } in pixels, and `k`: 0 it fills the page, 1 it stands there), `chosen` the projects whose lamps
     * are on, and `greeting` whether the visitor is greeted. `night` is when the visitor has put the lamps on.
     * On a project page you also walk round what stands in the room: `near` is where on the page you see that
     * ({ x, y, w, h } in pixels, and `k`, how far round you are, or `spot`, the how manyeth place you look from, and
     * `aside` and `above`, how far it stands to the right and up, and
     * `front`, how far you have walked to where the figure of the project can be read). `room` is the room, where that is
     * not the one you are in, and `also` says when the house stands on the page 'above' or 'below' it.
     */
    frame({ p, leg = null, dt, t, age, mouse, pick = -1, step = 0, dusk = 0, seat = null, chosen = null, greeting = false, night = false, near = null }) {
      if (!ready) return;
      now = t;
      if (greeting !== (sign !== null)) {
        sign = greeting ? (area.dataset.greet || 'HELLO') : null;
        name.paint();
      }
      if (night !== lampsOn) {
        lampsOn = night;
        // the sun goes down, and then the lamps go on, room by room
        if (evening !== null && night && !calm) U.lit.value.fill(0.12);
        struck = 0;
      }
      struck += dt;
      evening = evening === null || calm ? +night : clamp(evening + (night ? dt : -dt) / 0.7);
      U.nights.value = Math.max(ease(dusk), ease(evening));
      stand(p, eye, leg);
      eye.z *= 1 - 0.13 * ease(step); // a step into the room
      eye.y -= 0.35 * ease(step);
      fly(p, dt, t, !!seat);
      inside = 1 - clamp(Math.log(eye.z / far) / Math.log(ROWS));
      // the first time you stand in a room, it shows you what it does
      const here = near?.room ?? Math.round(p);
      if (!calm && here && Math.abs(p - here) < 0.03 && (!leg || leg[0] === here || leg[1] === here) && !flight && !played.has(here)) this.run(here);
      if (near && near.k > 0.12 && !calm && !rounds.has(here)) {
        rounds.add(here);
        this.run(here);
      }
      stir(p, t, dt);
      // the picture comes apart while the pointer moves, and settles again when it rests
      const by = Math.hypot(mouse.x - was.x, mouse.y - was.y) / Math.max(dt, 0.004);
      was.x = mouse.x;
      was.y = mouse.y;
      loose = Math.max(loose - dt * 0.9, Math.min(1.15, loose + by * dt * 2.2));
      const much = ease(loose),
        on = calm ? { x: 0, y: 0 } : { x: mouse.x * much, y: mouse.y * much },
        sway = mix(6, 2.6, inside);
      if (U.nights.value < 1 || !sunWas.lengthSq()) sunlight(on, p); // once at least, because the shader wants its shadows
      const come = calm ? 0 : (1 - clamp(age / 2.8)) ** 4 * (1 - inside); // you arrive from the side, and the name falls into place
      const ox = on.x * sway - come * 34,
        oy = mix(...RAISED, inside) - on.y * sway * 0.5 + come * 12,
        aside = seat ? ease(seat.k) : 0;
      if (aside > 0 !== fromOutside) title(aside > 0);
      if (aside) {
        // the eye stays where it is, and the picture gets wider around the house
        const s = (seat.w / W) ** aside,
          u = (TALL * ROWS) / ((H - bar) * s),
          x = (W / 2 - mix(0, seat.x, aside) - (W * s) / 2) * u,
          y = (mix(bar, seat.y, aside) + ((H - bar) * s) / 2 - (H + bar) / 2) * u;
        aimed(cam, x, y, eye.z, ox - x, oy - y, true, ((H - bar) / 2) * u);
      } else aimed(cam, eye.x, eye.y, eye.z, ox, oy);
      U.paint.value[4].copy(DAY).lerp(NIGHT, 1 - Math.max(aside, p ? evening : 0)); // a wall that is dim by lamplight
      if (chosen !== lamps) [lamps, since] = [chosen, 0];
      since += dt;
      ORDER.forEach((_, i) => {
        // the room you point at is lit, and the others stand back
        let want = p > 0.2 || pick < 0 ? 1 : pick === i - 1 ? 1.25 : 0.8;
        // the ones you did not ask for stay dark, until you are in a room
        if (chosen && i && !aside && pick !== i - 1) want = chosen.has(ORDER[i]) ? 1.12 : mix(0.1, 1, clamp(inside * 1.2 - 0.2));
        // and the lamps go on and off one after the other
        if (chosen && i && aside) want = since < i * 0.055 && !calm ? U.lit.value[i] : chosen.has(ORDER[i]) ? 1.5 : 0.1;
        else if (aside) want = 1.15;
        if (night && struck < 0.45 + i * 0.09 && U.lit.value[i] < want) want = U.lit.value[i];
        U.lit.value[i] += (want - U.lit.value[i]) * (1 - Math.exp(-dt * 9));
        const n = i || ORDER.length, // the first room comes again at the end
          beside = !leg || leg[0] === n || leg[1] === n ? clamp(1.35 - Math.abs(p - n) * (leg ? 1.6 / Math.max(1, Math.abs(leg[1] - leg[0])) : 1.6)) : 0;
        U.titled.value[i] = aside && !i ? 0 : aside ? aside : near && !near.also ? 0 : ease(beside) * (flight ? ease(flight.t * 2 - 1) : 1);
        U.named.value[i] = (1 - ease(clamp((flight ? inside : p / (leg && !leg[0] ? leg[1] : 1)) * 1.5))) * (1 - clamp(aside * 2.5));
      });
      U.told.value.set(here, near?.front ? clamp(near.front * 4 - 0.6) : 0);
      gl.setClearColor(air.copy(DAY).lerp(NIGHT, U.nights.value)); // after the shadows, which leave a colour of their own
      if (near) {
        gl.setScissorTest(true);
        if (near.also) {
          if (near.also === 'above') gl.setScissor(0, H - near.y, W, Math.max(0, near.y));
          else gl.setScissor(0, 0, W, Math.max(0, H - near.y - near.h));
          gl.clear();
          gl.render(scene, cam);
        }
        gl.setScissor(near.x, H - near.y - near.h, near.w, near.h);
        gl.setViewport(near.x, H - near.y - near.h, near.w, near.h);
        around(here, near, on, dt);
        if (near.front) front(here, ease(near.front), on);
      }
      const written = U.named.value[here];
      if (near) U.named.value[here] = 0;
      gl.clear();
      gl.render(scene, near ? walker : cam);
      U.named.value[here] = written;
      if (near) {
        gl.setScissorTest(false);
        gl.setViewport(0, 0, W, H);
      }
    },
    destroy() {
      gone = true;
      for (const t of [name, titles, figure, grain, U.day.value, U.night.value, U.parts.value]) t?.dispose();
      mesh?.geometry.dispose();
      wallMat.dispose();
      shadeMat.dispose();
      sunView.dispose();
      depth.dispose();
      gl.dispose();
      gl.forceContextLoss();
    },
  };
}
/** A part where it was built: its turn, where it went and how tall it is, its middle and its shape, its colour. */
const REST = [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0];
/** The rooms, packed where the browser can unpack them: that is less than half as much to load. */
async function shapes(kind) {
  const packed = 'DecompressionStream' in window,
    r = await fetch(packed ? `/house/${kind}.pack` : `/house/${kind}.bin`);
  if (!r.ok) throw new Error(`House: ${r.status}`);
  return packed ? new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : r.arrayBuffer();
}
/** Titles that are painted in more than one line. */
const LINES = { 'vuln-triage': ['Vulnerability', 'Triage'], 'floorplan-rlvr': ['Floor', 'Plans'], rectifyclip: ['Rectify', 'CLIP'], intentbridge: ['Intent', 'Bridge'], hackforge: ['Hack', 'Forge'], logpulse: ['Log', 'Pulse'], referrai: ['Referr', 'AI'] };
/** Rooms where the object stands on the left. */
const RIGHT = new Set(['rectifyclip', 'vuln-triage', 'quill']);
