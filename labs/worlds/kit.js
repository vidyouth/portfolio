// What the five designs share: the words, the models, and the maths of moving between projects.
import * as THREE from 'three';
import modelsData from '../struck/data/models.bin';
import { readModels } from '../struck/shapes';
import { INTRO, LINE, PROJECTS } from './projects';

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k;
export const smooth = (x) => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
export const hash = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
export const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const make = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };

/** One card of words per stop: the opening, then each project. Only the one you have stopped at is shown. */
export function cards(root) {
  const cover = `<article class="card cover"><h1><span>${LINE[0]}</span> <span>${LINE[1]}</span></h1><div class="intro"><p>${INTRO}</p><button class="flip" data-go="calm">Clear the sky</button></div></article>`;
  const one = (p, i) => `<article class="card work" data-n="${i + 1}"><h2>${p.name}</h2><div class="sum"><p class="num">${p.figure}</p><p class="unit">${p.unit}</p></div><div class="more"><p class="when">${p.kind}, ${p.when}</p><p>${p.about}</p></div></article>`;
  const box = make(`<div class="cards">${cover}${PROJECTS.map(one).join('')}</div>`), list = [...box.children];
  root.append(box);
  return { box, list, show(p, near = 0.16) { list.forEach((c, i) => c.classList.toggle('on', Math.abs(p - i) < near)); } };
}

/** The site's own eight models: y up, about one unit across, standing on y = 0. */
const buffer = modelsData.slice().buffer, start = 4 + new DataView(buffer).getUint32(0, true);
const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, start - 4))), kept = {};
export const TINTS = ['terracotta', 'paper', 'ink', 'stone', 'sand'];
export function modelOf(slug) {
  if (kept[slug]) return kept[slug];
  const m = head[slug], at = start + m.at, q = 4 / 32767;
  const s16 = new Int16Array(buffer, at, m.verts * 8), s8 = new Int8Array(buffer, at, m.verts * 16), idx = new Uint16Array(buffer, at + m.verts * 16, m.indices);
  const pos = [], nor = [], tint = [];
  for (const [colour, first, count] of m.groups) for (let k = first; k < first + count; k++) {
    const i = idx[k];
    pos.push(s16[i * 8] * q, s16[i * 8 + 2] * q, -s16[i * 8 + 1] * q); nor.push(s8[i * 16 + 8] / 127, s8[i * 16 + 10] / 127, -s8[i * 16 + 9] / 127); tint.push(TINTS.indexOf(colour));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('tint', new THREE.Float32BufferAttribute(tint, 1));
  return (kept[slug] = Object.assign(g, { height: m.height }));
}

/** A printed picture of a model: flat inks, hard light, drawn once on a clear ground. `inks` = [light, middle, dark, spot]. */
let press;
export function print(slug, size, { inks, turn = 0.7, tilt = 0.55, lines = 0, edge = 1 }) {
  press ??= new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  press.setPixelRatio(1); press.setSize(size, size, false);
  const g = modelOf(slug), scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -9, 9);
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, uniforms: { inks: { value: inks.map((c) => new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace)) }, lines: { value: lines } },
    vertexShader: 'attribute float tint;varying float vT;varying vec3 vN,vP;void main(){vT=tint;vN=normal;vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform vec3 inks[4];uniform float lines;varying float vT;varying vec3 vN,vP;void main(){vec3 n=normalize(vN);float l=n.y>.5?1.:n.z>.3?.5:n.x>.3?.18:.3;vec3 c=l>.8?inks[0]:l>.4?inks[1]:inks[2];if(vT<.5)c=l>.4?inks[3]:mix(inks[3],inks[2],.55);if(vT>1.5&&vT<2.5)c=inks[2];if(lines>0.&&l<.8&&vT>.5){float s=fract((vP.y+vP.x*.4)*lines);c=s<mix(.25,.7,1.-l)?inks[2]:inks[0];}gl_FragColor=vec4(c,1.);}` });
  const mesh = new THREE.Mesh(g, m), inner = new THREE.Group().add(mesh), all = new THREE.Group().add(inner);
  if (edge) inner.add(new THREE.LineSegments(new THREE.EdgesGeometry(g, 30), new THREE.LineBasicMaterial({ color: new THREE.Color().setStyle(inks[2], THREE.LinearSRGBColorSpace) })));
  inner.rotation.y = turn; all.rotation.x = tilt; scene.add(all);
  all.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(mesh, true), c = b.getCenter(new THREE.Vector3()), r = Math.max(b.max.x - b.min.x, b.max.y - b.min.y) / 1.96;
  Object.assign(cam, { left: c.x - r, right: c.x + r, top: c.y + r, bottom: c.y - r }); cam.updateProjectionMatrix();
  press.outputColorSpace = THREE.LinearSRGBColorSpace; press.setClearColor(0, 0); press.render(scene, cam);
  const out = document.createElement('canvas'); out.width = out.height = size; out.getContext('2d').drawImage(press.domElement, 0, 0);
  m.dispose();
  return out;
}

/** The largest type size at which `text` fits in w by h, in the font already set by `font(px)`. Returns [px, metrics]. */
export function fit(pen, font, text, w, h) {
  pen.font = font(100);
  const m = pen.measureText(text), wide = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, high = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, k = Math.min(w / wide, h / high);
  pen.font = font(100 * k);
  return { px: 100 * k, w: wide * k, h: high * k, up: m.actualBoundingBoxAscent * k, left: m.actualBoundingBoxLeft * k };
}
/** Sets one line of type so that its ink fills the box exactly from its top left corner. */
export function set(pen, font, text, x, y, w, h, { stretch = false, stroke } = {}) {
  const f = fit(pen, font, text, w, stretch ? 1e9 : h), sy = stretch ? h / f.h : 1;
  pen.save(); pen.translate(x + f.left, y + f.up * sy); pen.scale(1, sy);
  if (stroke) { pen.lineJoin = 'round'; pen.strokeText(text, 0, 0); }
  pen.fillText(text, 0, 0); pen.restore();
  return { ...f, h: f.h * sy };
}

/** Draws a scene through a soft bloom and a film curve. `gain` is how far bright things spill, `cut` how bright they must be. */
export function lens(gl, { gain = 0.13, cut = 0.4, expose = 1.2, grain = 0.02 } = {}) {
  const full = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, uniforms: { map: { value: full.texture }, asp: { value: 1 }, time: { value: 0 }, flash: { value: 0 }, k: { value: new THREE.Vector4(gain, cut, expose, grain) } }, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec2 vUv;uniform sampler2D map;uniform float asp,time,flash;uniform vec4 k;void main(){vec3 c=texture2D(map,vUv).rgb,s=vec3(0.);for(int l=0;l<5;l++){float L=float(l)+2.,p=exp2(L)*.0007;for(int i=0;i<4;i++){float a=float(i)*1.5708+L*.6;s+=max(vec3(0.),min(textureLod(map,vUv+vec2(cos(a)/asp,sin(a))*p,L).rgb,vec3(5.))-k.y)*.25;}}
c+=s*k.x;c=1.-exp(-c*k.z);c=max(vec3(0.),mix(vec3(dot(c,vec3(.3,.6,.1))),c,1.15));c=mix(c,vec3(1.,.97,.9),flash);vec2 q=vUv-.5;c*=1.-dot(q,q)*.3;c+=(fract(sin(dot(vUv,vec2(12.9,78.2))+fract(time)*7.)*43758.5)-.5)*k.w;gl_FragColor=vec4(max(c,0.),1.);
#include <colorspace_fragment>
}` })); quad.frustumCulled = false;
  const scene = new THREE.Scene().add(quad), cam = new THREE.Camera(), u = quad.material.uniforms;
  return { size(w, h) { full.setSize(w, h); u.asp.value = w / h; }, draw(world, camera, t = 0, flash = 0) { u.time.value = t; u.flash.value = flash; gl.setRenderTarget(full); gl.render(world, camera); gl.setRenderTarget(null); gl.render(scene, cam); }, dispose() { full.dispose(); quad.material.dispose(); } };
}
/** The outline of one of the capitals in letters.json, `w` wide for a height of 1, standing on y = 0. */
export function capital(letter) {
  const rings = letter.r.map((r) => Array.from({ length: r.length / 2 }, (_, i) => new THREE.Vector2(r[i * 2] * letter.w, 1 - r[i * 2 + 1]))).sort((a, b) => Math.abs(THREE.ShapeUtils.area(b)) - Math.abs(THREE.ShapeUtils.area(a)));
  // a ring drawn the same way round as the biggest is another solid part (the leg of the R), the rest are holes
  const way = Math.sign(THREE.ShapeUtils.area(rings[0])), solid = (r) => Math.sign(THREE.ShapeUtils.area(r)) === way, shape = rings.filter(solid).map((r) => new THREE.Shape(r));
  shape[0].holes = rings.filter((r) => !solid(r)).map((r) => new THREE.Path(r));
  return { shape, rings, w: letter.w };
}
/** All eight models stacked into the building from the calm page, standing on y = 0. */
export function towerOf() {
  if (kept.tower) return kept.tower;
  const { tower, tall } = readModels(buffer); tower.translate(0, tall / 2, 0);
  return (kept.tower = Object.assign(tower, { height: tall }));
}
