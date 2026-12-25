// What every outfit is cut from: the clock and pointer its shaders share, and a few tools.
import * as THREE from 'three';

/** Seconds since the look was put on, where it began, the pointer (z is how hard it presses), the clock, and the picture's size in pixels. */
export const U = {
  age: { value: 99 },
  hit: { value: new THREE.Vector3() },
  mouse: { value: new THREE.Vector3(99, 99, 0) },
  time: { value: 0 },
  res: { value: new THREE.Vector2(1, 1) },
};
export const NOISE = `
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}
`;
/** The direction a surface faces. A floor of the building is a squeezed model, which would tilt it. */
const FACING = 'vec3 facing(vec3 n){mat3 m=mat3(modelMatrix);return normalize(m*(n/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]))));}\n';
export const mat = (vertexShader, fragmentShader, uniforms = {}, rest = {}) =>
  new THREE.ShaderMaterial({ vertexShader: NOISE + FACING + vertexShader, fragmentShader: NOISE + fragmentShader, uniforms: { ...U, ...uniforms }, ...rest });
/** Light that is added to what is behind it. It leaves the picture see-through, so that the page shows. */
export const GLOW = {
  transparent: true,
  depthWrite: false,
  blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneFactor,
  blendSrcAlpha: THREE.ZeroFactor,
  blendDstAlpha: THREE.OneFactor,
};
export const free = (m, order) => {
  m.frustumCulled = false;
  if (order !== undefined) m.renderOrder = order;
  return m;
};
/** Straight pieces along the corners of a shape: [ax, ay, az, bx, by, bz]. */
export function edges(geo, angle = 25, shortest = 0) {
  const p = new THREE.EdgesGeometry(geo, angle).attributes.position.array,
    out = [];
  for (let i = 0; i < p.length; i += 6) if (Math.hypot(p[i] - p[i + 3], p[i + 1] - p[i + 4], p[i + 2] - p[i + 5]) >= shortest) out.push(p.slice(i, i + 6));
  return out;
}
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a, b, k) => a + (b - a) * k;
export const hash = (n) => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};
