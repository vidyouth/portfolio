// Rooms: a house of one-colour rooms in hard sunlight. Each name is painted across walls, stairs and columns,
// and only comes together from the one spot where you stop.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { cards, clamp, fit, mix, modelOf, set, still } from '../kit';
import { PROJECTS } from '../projects';
const L = 16, HW = 7.5, HIGH = 8.4, EYE = 2.5, anton = (px) => `${px}px Anton`;
// [room, its shade, its paint, the paint's shade, words]
const PAINT = [
  ['#ff4a22', '#a81603', '#fff4e6', '#e79d86', '#fff'], ['#ffc81c', '#cf7a00', '#14110c', '#1c0f00', '#14110c'], ['#2447ff', '#0c1696', '#ffffff', '#93a6ff', '#fff'],
  ['#f7f3ea', '#b3aca4', '#ff3a1a', '#9c1c0c', '#14110c'], ['#00a868', '#005a42', '#ffe14a', '#b59a14', '#fff'], ['#ff9ab8', '#c94474', '#7a0024', '#4d0018', '#4d0018'],
  ['#8fd0ff', '#3f7fc4', '#0b1c7a', '#070f4a', '#0b1c7a'], ['#ff7a12', '#b83c00', '#fff4e6', '#f0ab78', '#1c0a00'], ['#2a2a30', '#08080b', '#ff4a22', '#8a1a08', '#fff'],
];
const DOOR = [3.2, -3.4, 0.4, 3.6, -3.2, 2.6, -2.8, 3.4, 0];
/** What stands in each room, as boxes: [x, bottom, z from the way in, width, height, depth]. */
const FURNISH = [
  () => [-5.6, -3.7, -1.8].map((x, i) => [x, 0, 9.5 - i * 1.7, 0.75, HIGH, 0.75]).concat([[5.9, 0, 9.4, 3.2, 4.9, 2.4], [6.3, 0, 7.4, 2.4, 2.6, 2]]),
  () => Array.from({ length: 11 }, (_, i) => [5.4, 0, 14.6 - i * 0.72, 4.2, 6.6 - i * 0.6, 0.74]).concat([[-7, 0, 9, 1, 5.6, 3], [0.2, 0, 12.6, 1, HIGH, 1]]),
  () => Array.from({ length: 6 }, (_, i) => [-6.9 + i * 0.5, 0, 14.2 - i * 1.35, 1.4 + i * 0.2, HIGH - i * 0.7, 0.35]).concat(Array.from({ length: 5 }, (_, i) => [6.9 - i * 0.42, 0, 14 - i * 1.35, 1.4 + i * 0.2, HIGH - i * 1, 0.35])),
  () => [[-5.6, 0, 12.4, 3.4, 5.2, 3.4], [-6.4, 5.2, 13, 2.2, 2.2, 2.2], [-4.6, 0, 9.4, 1.8, 2.2, 1.8], [0, 0, 13.4, 1.6, 7, 1.6], [6.9, 0, 9, 1.2, 6.2, 1.2]],
  () => Array.from({ length: 9 }, (_, i) => [-5.6, 0, 14.6 - i * 0.7, 4.6, 5.6 - i * 0.6, 0.72]).concat([[4.6, 0, 10.4, 0.8, HIGH, 0.8], [6.4, 0, 12.4, 0.8, HIGH, 0.8], [2.2, 0, 13, 0.8, HIGH, 0.8]]),
  () => [[0, 5.6, 9.4, 15, 0.7, 0.9], [0, 6.6, 11.6, 15, 0.7, 0.9], [-6, 0, 11, 2.4, 4.4, 2.4], [-3.2, 0, 13.2, 1.6, 6.4, 1.6], [6.6, 0, 9.4, 0.9, 5.6, 0.9]],
  () => Array.from({ length: 7 }, (_, i) => [1.2 + i * 1, 0, 14.4 - (i % 2) * 2.2 - i * 0.3, 0.55, HIGH - (i % 3) * 1.5, 0.55]).concat([[-6.6, 0, 10, 1.6, 3.2, 5]]),
  () => [[-6, 0, 13, 3, 6.8, 3], [-5, 0, 10.4, 3, 4.2, 2.2], [-4.2, 0, 8.6, 3, 2, 1.6], [1, 0, 13.6, 0.8, HIGH, 0.8], [6.7, 0, 10.6, 1.4, HIGH, 0.4], [6.7, 0, 8.8, 1.4, HIGH, 0.4]],
  () => [[-6, 0, 11, 0.9, HIGH, 0.9], [-3.4, 0, 13, 0.9, HIGH, 0.9], [3.4, 0, 13, 0.9, HIGH, 0.9], [6, 0, 11, 0.9, HIGH, 0.9], [0, 0, 14.2, 5, 1.2, 2.6], [0, 1.2, 14.6, 3.6, 1.2, 1.8]],
];
const box = (x, y, z, w, h, d) => new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z);

export default function rooms(root) {
  const gl = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); root.append(gl.domElement);
  gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.outputColorSpace = THREE.LinearSRGBColorSpace;
  const words = cards(root), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, 0.1, 200), raw = (c) => new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace);
  scene.background = raw('#7cc4ff');
  const sun = new THREE.DirectionalLight('#fff', 3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03; sun.shadow.radius = 2;
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 22, bottom: -22, near: 1, far: 90 }); scene.add(sun, sun.target);
  const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blank.needsUpdate = true;
  /** One flat colour, lit by the sun into a light and a deep version of itself. */
  function colour(a, b, c, d) {
    const u = { a: { value: raw(a) }, b: { value: raw(b) }, c: { value: raw(c ?? a) }, d: { value: raw(d ?? b) }, mask: { value: blank }, from: { value: new THREE.Matrix4() } };
    const m = new THREE.MeshLambertMaterial({ color: '#fff', side: THREE.DoubleSide });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;varying vec3 vNw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt=(modelMatrix*vec4(position,1.)).xyz;vNw=mat3(modelMatrix)*normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;varying vec3 vNw;uniform vec3 a,b,c,d;uniform sampler2D mask;uniform mat4 from;')
        .replace('#include <opaque_fragment>', `float lit=clamp(dot(outgoingLight,vec3(.3333)),0.,1.);vec3 nw=normalize(vNw);
float sky=.18+.16*max(nw.y,0.)+.10*abs(nw.z)+.05*nw.x+.10*smoothstep(0.,7.,vAt.y);
float corner=1.-.45*exp(-vAt.y*1.1)*(1.-abs(nw.y))-.3*exp(-(${HW}-abs(vAt.x))*1.2)*(1.-abs(nw.x));
float k=clamp(sky*corner+lit*.86,0.,1.);
vec4 q=from*vec4(vAt,1.);float on=q.w>0.?texture2D(mask,q.xy/q.w*.5+.5).r:0.;
vec3 room=mix(b,a,k),paint=mix(d,c,k);outgoingLight=mix(room,paint,on);
#include <opaque_fragment>`);
    };
    return Object.assign(m, { u });
  }
  const list = PAINT.map(([a, b, c, d], i) => {
    const g = [], x = DOOR[i], z = -i * L, dw = 1.5, dh = 4.3, end = L - 0.4;
    // floor, side walls, and a far wall with a way through it
    g.push(box(0, -0.4, L / 2, HW * 2 + 1, 0.4, L), box(-HW - 0.25, 0, L / 2, 0.5, HIGH, L), box(HW + 0.25, 0, L / 2, 0.5, HIGH, L));
    if (i < 8) g.push(box((-HW + x - dw) / 2, 0, end, x - dw + HW, HIGH, 0.8), box((HW + x + dw) / 2, 0, end, HW - x - dw, HIGH, 0.8), box(x, dh, end, dw * 2, HIGH - dh, 0.8));
    else g.push(box(0, 0, end, HW * 2, HIGH, 0.8));
    // beams across the open roof stripe the sun
    const over = []; if (i % 3 !== 1) for (let n = 0; n < 7; n++) over.push(box(0, HIGH - 0.5, 1.2 + n * 2.1, HW * 2 + 1, 0.5, 0.42));
    for (const [bx, y, bz, w, h, e] of FURNISH[i]()) g.push(box(bx, y, bz, w, h, e));
    g.push(box(DOOR[i] > 0.5 ? 0.3 : 1.7, 0, 9, 2.2, 0.9, 2.2));
    // the boxes were laid out walking away from you
    const geo = mergeGeometries(g); geo.scale(1, 1, -1); geo.computeVertexNormals();
    const m = colour(a, b, c, d), room = new THREE.Mesh(geo, m); room.position.z = z; room.castShadow = room.receiveShadow = true;
    let beams = null; if (over.length) { const o = mergeGeometries(over); o.scale(1, 1, -1); o.computeVertexNormals(); beams = new THREE.Mesh(o, m); beams.castShadow = beams.receiveShadow = true; room.add(beams); }
    const slug = i ? PROJECTS[i - 1].slug : 'intentbridge', art = new THREE.Mesh(modelOf(slug), colour(c, d)); art.castShadow = art.receiveShadow = true;
    art.position.set(DOOR[i] > 0.5 ? 0.3 : 1.7, 0.9, z - 9); art.scale.setScalar(Math.min(2, 2.2 / modelOf(slug).height)); art.rotation.y = i % 2 ? 0.8 : -0.5;
    scene.add(room, art);
    return { room, art, m, beams, words: null };
  });
  let W = 1, H = 1, top = 0, phone = false; const eye = new THREE.PerspectiveCamera(50, 1, 0.1, 200), look = new THREE.Vector3();
  /** Where you stand (i whole) or walk (between), and what you look at. */
  function stand(c, p) {
    const i = Math.min(8, Math.floor(p)), f = p - i, z0 = -i * L - 0.9, z = z0 - f * L, x = i < 8 ? DOOR[i] : 0;
    const through = Math.sin(clamp(f / 0.9) * Math.PI) ** 1.4 * (f < 0.9 ? 1 : 0), near = clamp(1 - Math.abs(f - 0.88) / 0.88);
    c.position.set(x * Math.min(1, near * 1.7) * (f > 0 ? 1 : 0), EYE - 0.5 * through, z);
    look.set(x * near * 0.9, EYE + 0.75 * (1 - near), z - 9); c.lookAt(look); c.updateMatrixWorld();
  }
  function paint(i) {
    const r = list[i]; if (r.words) return;
    const k = Math.min(1, 1600 / Math.max(W, H)) * Math.min(devicePixelRatio, 1.4), el = document.createElement('canvas'); el.width = W * k; el.height = H * k;
    const c = el.getContext('2d'); c.scale(k, k); c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.fillStyle = '#fff';
    const name = (i ? PROJECTS[i - 1].name : 'Vidyuth').toUpperCase(), pad = W * (phone ? 0.05 : 0.03), y = top + H * (phone ? 0.1 : 0.045);
    const parts = phone && name.length > 7 ? (i ? PROJECTS[i - 1].name : 'Vidyuth').split(/ |(?<=[a-z])(?=[A-Z])/).map((s) => s.toUpperCase()) : [name];
    const high = phone ? H * 0.27 : H * 0.55, each = (high - (parts.length - 1) * H * 0.015) / parts.length;
    parts.forEach((s, n) => set(c, anton, s, pad, y + n * (each + H * 0.015), W - pad * 2, each, { stretch: true }));
    if (i) { const f = PROJECTS[i - 1].figure, h = phone ? H * 0.075 : H * 0.15; fit(c, anton, f, W * (phone ? 0.6 : 0.36), h); set(c, anton, f, pad, phone ? H * 0.725 : H - pad - h - H * 0.075, W * (phone ? 0.6 : 0.36), h); }
    const tex = new THREE.CanvasTexture(el); tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter; tex.anisotropy = 4;
    r.words = r.m.u.mask.value = tex;
    stand(eye, i); r.m.u.from.value.copy(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
  }
  return {
    resize(v) {
      ({ W, H, top, phone } = v); gl.setPixelRatio(Math.min(v.dpr, 1.75)); gl.setSize(W, H, false);
      for (const c of [cam, eye]) { c.aspect = W / H; c.fov = phone ? 78 : clamp(58 / Math.max(1, (W / H) / 2.1), 40, 58); c.updateProjectionMatrix(); }
      list.forEach((r) => { r.words?.dispose(); r.words = null; r.room.scale.y = phone ? 1.6 : 1; r.art.position.y = 0.9 * r.room.scale.y; if (r.beams) r.beams.visible = !phone; }); // a tall screen gets taller rooms, with nothing across the words
    },
    frame({ p, mouse, t, age }) {
      stand(cam, p); const i = Math.round(p), f = Math.min(8, Math.floor(p));
      // leaning to one side pulls the painted words apart
      const lean = still ? 0 : 1, fall = age < 1.4 ? (1 - clamp(age / 1.4)) ** 3 : 0;
      cam.position.x += mouse.x * 0.55 * lean - fall * 2.6; cam.position.y += -mouse.y * 0.28 * lean + fall * 1.6; cam.rotation.y += -mouse.x * 0.035 * lean + fall * 0.1;
      list.forEach((r, n) => { r.room.visible = r.art.visible = n >= f - 1 && n <= f + 3; if (phone && !n) r.art.visible = false; if (!still) r.art.rotation.y += 0.0025; });
      for (let n = f; n <= Math.min(8, f + 1); n++) paint(n);
      const z = cam.position.z - 12, s = Math.sin(t * 0.05) * 1.5 * lean; sun.target.position.set(0, 0, z); sun.position.set(-13 + s, 25, z + 13); sun.target.updateMatrixWorld();
      gl.render(scene, cam);
      root.style.setProperty('--ink', PAINT[i][4]); words.show(p, 0.1);
    },
    destroy() { list.forEach((r) => r.words?.dispose()); gl.dispose(); gl.forceContextLoss(); },
  };
}
