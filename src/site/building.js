// The building: nine rooms cut open at z = 0, drawn with baked light. Each room's
// artwork is projected onto it from one viewpoint, like paint, so it breaks apart
// when you leave that spot and lines up when you come back.
// Geometry, light and artwork come from scripts/building.
import * as THREE from 'three';
import { garden } from './garden.js';
import { PREVIEW } from './rooms.js';

const BASE = `${PREVIEW ? '' : '/'}building/`;

const VERT = /* glsl */ `
attribute vec2 light;
attribute vec4 tint;
varying vec2 vLight;
varying vec4 vTint;
varying vec3 vPos;
varying vec3 vNorm;
void main() {
  vLight = light;
  vTint = tint;
  vNorm = normal;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vPos = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uLight, uArt, uDepth;
uniform vec3 uEye;      // the viewpoint the artwork is painted from
uniform vec4 uRect;     // the artwork on the cut: centre and size
uniform float uAligned; // 1 when the visitor stands exactly on the viewpoint
uniform float uPaint;   // 0 until the artwork has loaded
varying vec2 vLight;
varying vec4 vTint;
varying vec3 vPos;
varying vec3 vNorm;

vec3 toLinear(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
vec3 toSrgb(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }

// A thin line at every whole number, one pixel wide at any distance.
float line(float x, float w) {
  float f = fwidth(x);
  float d = abs(fract(x - 0.5) - 0.5);
  return (1.0 - smoothstep(w, w + f * 1.2, d)) * clamp(w / max(f, 1e-5) * 1.6, 0.0, 1.0);
}

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
float noise(vec2 p) {
  vec2 i = floor(p), f = p - i;
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

void main() {
  vec3 base = toLinear(vTint.rgb);
  vec3 e = texture2D(uLight, vLight).rgb;
  vec3 lum = e * e * 5.0;
  lum = 1.05 * (1.0 - exp(-1.32 * lum));

  // What a surface is made of; build.py writes it in the alpha of the colour. It shows through the paint too.
  float marks = 1.0;
  vec2 q = abs(vNorm.y) > 0.5 ? vPos.xz : abs(vNorm.x) > 0.5 ? vPos.zy : vPos.xy;
  if (vTint.a > 0.9) { // plaster, brushed on by hand
    marks = 0.955 + 0.055 * noise(q * vec2(1.3, 0.9)) + 0.035 * noise(q * vec2(9.0, 2.2) + noise(q * 2.0));
  } else if (abs(vNorm.y) > 0.5 && vTint.a > 0.5) { // checks
    vec2 g = q / 1.0, f = fwidth(g) + 1e-4;
    vec2 t = clamp((abs(fract(g * 0.5) - 0.5) - 0.25) / f * 2.0, -0.5, 0.5);
    marks = 1.0 - 0.17 * (0.5 - 2.0 * t.x * t.y) * clamp(1.6 - 2.0 * max(f.x, f.y), 0.0, 1.0);
  } else if (abs(vNorm.y) > 0.5 && vTint.a > 0.2) { // floorboards
    float row = floor(q.y / 0.55);
    float board = floor((q.x + hash(vec2(row, 3.0)) * 5.0) / 5.0);
    marks = (0.93 + 0.07 * hash(vec2(row, board))) * (1.0 - 0.22 * line(q.y / 0.55, 0.014) - 0.2 * line((q.x + hash(vec2(row, 3.0)) * 5.0) / 5.0, 0.002));
  }

  vec3 ray = vPos - uEye;
  vec2 hit = uEye.xy + ray.xy * (uEye.z / -ray.z);
  vec2 uv = (hit - uRect.xy) / uRect.zw + 0.5;
  if (uPaint > 0.0 && all(greaterThan(uv, vec2(0.0))) && all(lessThan(uv, vec2(1.0)))) {
    vec4 art = texture2D(uArt, uv);
    float slope = abs(dot(vNorm, normalize(ray)));
    float facing = smoothstep(0.015, 0.07, dot(vNorm, -normalize(ray)));
    float seen = 0.0;
    vec2 px = 0.8 / vec2(textureSize(uDepth, 0));
    float depth = length(ray);
    for (int i = 0; i < 4; i++) {
      vec2 o = vec2(i < 2 ? -px.x : px.x, i == 0 || i == 2 ? -px.y : px.y);
      seen += step(depth, texture2D(uDepth, uv + o).r + 0.05 + 0.012 / max(slope, 0.05)) * 0.25;
    }
    // From the viewpoint itself, everything you can see is painted.
    float cover = art.a * uPaint * mix(facing * seen, 1.0, smoothstep(0.9, 1.0, uAligned));
    base = mix(base, toLinear(art.rgb), cover);
    lum = mix(lum, vec3(1.0), cover * uAligned * 0.34);
  }
  base *= marks;
  gl_FragColor = vec4(toSrgb(base * lum), 1.0);
}`;

const DEPTH_FRAG = /* glsl */ `
precision highp float;
uniform vec3 uEye;
varying vec3 vPos;
void main() { gl_FragColor = vec4(length(vPos - uEye), 0.0, 0.0, 1.0); }`;

/** A camera that always looks straight ahead: `rect` is what it frames on the cut, `eye` is where it stands. */
export function frame(cam, eye, rect) {
  const n = 0.5,
    k = n / eye.z;
  cam.position.set(eye.x, eye.y, eye.z);
  cam.projectionMatrix.makePerspective(
    (rect.x - rect.w / 2 - eye.x) * k,
    (rect.x + rect.w / 2 - eye.x) * k,
    (rect.y + rect.h / 2 - eye.y) * k,
    (rect.y - rect.h / 2 - eye.y) * k,
    n,
    200,
  );
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  cam.updateMatrixWorld();
}

export async function createBuilding(canvas, { background, changed }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // the shaders do their own
  const plan = await (await fetch(BASE + 'building.json')).json();
  const scene = new THREE.Scene(),
    cam = new THREE.Camera(),
    [CW, CH] = plan.cell,
    T = plan.wall;
  const raw = (h) => new THREE.Color().setStyle(h, THREE.LinearSRGBColorSpace);
  scene.background = raw(background);

  // The cut itself: the edges of the walls and floors, like the front of a doll's house.
  const cut = new THREE.MeshBasicMaterial({ color: raw('#FFF4EC') });
  const bar = (x, y, w, h) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.04, h + 0.04), cut);
    m.position.set(x, y, 0.001);
    scene.add(m);
  };
  for (let i = -1; i <= 2; i++) {
    bar((i - 0.5) * CW, 0, T, 3 * CH + T);
    bar(0, (i - 0.5) * CH, 3 * CW + T, T);
  }

  const outside = garden(3 * CW + T, 3 * CH + T);
  scene.add(outside);

  const files = new THREE.FileLoader().setResponseType('arraybuffer'),
    images = new THREE.ImageLoader();
  const blank = new THREE.DataTexture(new Uint8Array([200, 200, 200, 255]), 1, 1);
  blank.needsUpdate = true;
  const depthCam = new THREE.Camera(),
    depthMat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: DEPTH_FRAG, uniforms: { uEye: { value: new THREE.Vector3() } } });

  const rooms = plan.rooms.map((r, i) => ({
    ...r,
    i,
    eye: new THREE.Vector3(r.at[0], r.at[1], plan.eye),
    rect: { x: r.art[0], y: r.art[1], w: r.art[2], h: r.art[3] },
    mesh: null,
    asked: false,
  }));

  /** Turns an SVG into a sharp texture. */
  async function artwork(name, rect, size) {
    const img = await images.loadAsync(`${BASE}art/${name}.svg`);
    const c = document.createElement('canvas');
    c.width = Math.round(rect.w >= rect.h ? size : (size * rect.w) / rect.h);
    c.height = Math.round(rect.w >= rect.h ? (size * rect.h) / rect.w : size);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.NoColorSpace;
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    t.premultiplyAlpha = false;
    return t;
  }

  async function load(i) {
    const r = rooms[i];
    if (!r || r.asked) return;
    r.asked = true;
    try {
      const small = Math.min(innerWidth, innerHeight) < 600;
      const [buf, light, art] = await Promise.all([
        files.loadAsync(`${BASE}room-${i}.bin`),
        images.loadAsync(`${BASE}room-${i}${small ? '-s' : ''}.webp`),
        artwork(r.file, r.rect, small ? 1200 : 2000),
      ]);
      const [nv, ni] = new Uint32Array(buf, 0, 2);
      const at = (Type, off, n, norm) => {
        // Interleaved data of mixed types: give three.js a view per type over the same bytes.
        const src = new DataView(buf, 8),
          out = new Type(nv * n),
          size = Type.BYTES_PER_ELEMENT,
          get = { Int16Array: 'getInt16', Uint16Array: 'getUint16', Int8Array: 'getInt8', Uint8Array: 'getUint8' }[Type.name];
        for (let v = 0; v < nv; v++) for (let k = 0; k < n; k++) out[v * n + k] = src[get](v * 20 + off + k * size, true);
        return new THREE.BufferAttribute(out, n, norm);
      };
      const g = new THREE.BufferGeometry();
      const pos = at(Int16Array, 0, 3, false);
      g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(pos.array, (v) => v / 2000), 3));
      g.setAttribute('light', at(Uint16Array, 8, 2, true));
      g.setAttribute('normal', at(Int8Array, 12, 3, true));
      g.setAttribute('tint', at(Uint8Array, 16, 4, true));
      g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf.slice(8 + nv * 20, 8 + nv * 20 + ni * 2)), 1));
      const lt = new THREE.Texture(light);
      lt.generateMipmaps = true;
      lt.anisotropy = 4;
      lt.needsUpdate = true;
      const depth = new THREE.WebGLRenderTarget(small ? 960 : 1600, small ? 960 : 1600, { type: THREE.FloatType, format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
      const mat = new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: FRAG,
        side: THREE.DoubleSide,
        uniforms: {
          uLight: { value: lt },
          uArt: { value: art },
          uDepth: { value: depth.texture },
          uEye: { value: r.eye },
          uRect: { value: new THREE.Vector4(r.rect.x, r.rect.y, r.rect.w, r.rect.h) },
          uAligned: { value: 0 },
          uPaint: { value: 1 },
        },
      });
      const mesh = new THREE.Mesh(g, mat);
      mesh.position.set(r.at[0], r.at[1], 0);
      mesh.updateMatrixWorld();
      // What the viewpoint can see, so that paint doesn't pass through things.
      const only = new THREE.Scene();
      mesh.material = depthMat;
      depthMat.uniforms.uEye.value.copy(r.eye);
      only.add(mesh);
      frame(depthCam, r.eye, r.rect);
      renderer.setRenderTarget(depth);
      renderer.setClearColor(0xffffff, 1);
      renderer.clear();
      renderer.render(only, depthCam);
      renderer.setRenderTarget(null);
      mesh.material = mat;
      scene.add(mesh);
      r.mesh = mesh;
      changed();
    } catch (err) {
      r.asked = false;
      console.warn('Room did not load', i, err);
    }
  }

  return {
    rooms,
    plan,
    attic: outside.userData.cat,
    drift: outside.userData.drift,
    load,
    ready: (i) => !!rooms[i]?.mesh,
    /** Paints different artwork in a room, from the same viewpoint. */
    async paint(i, name) {
      const r = rooms[i];
      if (!r?.mesh || r.painted === name) return;
      r.painted = name;
      const t = await artwork(name, r.rect, 1800);
      if (r.painted !== name) return t.dispose();
      const u = r.mesh.material.uniforms.uArt;
      if (u.value !== r.first) r.first ??= u.value;
      u.value = t;
      changed();
    },
    size(w, h, dpr) {
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
    },
    draw(eye, rect) {
      for (const r of rooms) {
        if (!r.mesh) continue;
        r.mesh.visible = Math.abs(r.at[0] - rect.x) < (rect.w + CW) / 2 && Math.abs(r.at[1] - rect.y) < (rect.h + CH) / 2;
        const off = Math.hypot(eye.x - r.eye.x, eye.y - r.eye.y, (eye.z - r.eye.z) * 0.6);
        r.mesh.material.uniforms.uAligned.value = Math.max(0, 1 - off / 1.1);
      }
      frame(cam, eye, rect);
      renderer.render(scene, cam);
    },
  };
}
