import * as THREE from 'three';
/** Shared by every look: seconds since the strike landed, where it landed, the pointer, and the clock. */
export const U = { age: { value: 99 }, hit: { value: new THREE.Vector3() }, mouse: { value: new THREE.Vector3(9, 9, 0) }, time: { value: 0 }, res: { value: new THREE.Vector2(1, 1) }, push: { value: 0 } };
export const NOISE = `
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}
// overshoots once, then settles
float spring(float t){return t<=0.?0.:1.-exp(-5.*t)*cos(9.*t);}
`;
export const mat = (vertexShader, fragmentShader, uniforms = {}, rest = {}) => new THREE.ShaderMaterial({ vertexShader: NOISE + vertexShader, fragmentShader: NOISE + fragmentShader, uniforms: { ...Object.fromEntries(['age', 'hit', 'mouse', 'time', 'res', 'push'].map((k) => [k, U[k]])), ...uniforms }, ...rest });
export const col = (...c) => ({ value: c.map((x) => new THREE.Color(x)) });
/** A picture behind everything, drawn in screen space. `uv` runs 0 to 1, `asp` is width over height. */
export function backdrop(body, uniforms = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat('varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,1.,1.);}', `varying vec2 vUv;uniform vec2 res;uniform float time,age;uniform vec3 mouse;UNIFORMS
void main(){vec2 uv=vUv;float asp=res.x/res.y;vec3 c=vec3(0.);${body}gl_FragColor=vec4(c,1.);}`.replace('UNIFORMS', Object.keys(uniforms).map((k) => `uniform ${uniforms[k].type} ${k}${uniforms[k].n ? `[${uniforms[k].n}]` : ''};`).join('')), uniforms, { depthWrite: false, depthTest: false }));
  m.frustumCulled = false;
  m.renderOrder = -100;
  return m;
}
export const NOISE3 = `
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
/** The usual way things pass their place, direction and floor to the picture. */
export const PASS = `varying vec3 vN,vW,vP;varying float vF,vT;attribute float floor,tint;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vP=position;vN=normalize(mat3(modelMatrix)*normal);vF=floor;vT=tint;gl_Position=projectionMatrix*viewMatrix*w;}`;
export const IN = 'varying vec3 vN,vW,vP;varying float vF,vT;';
export const free = (m, order) => { m.frustumCulled = false; if (order !== undefined) m.renderOrder = order; return m; };
export const GLOW = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
/** Straight pieces along the corners of a shape: [ax, ay, az, bx, by, bz]. */
export function edges(geo, angle = 25, shortest = 0) {
  const p = new THREE.EdgesGeometry(geo, angle).attributes.position.array, out = [];
  for (let i = 0; i < p.length; i += 6) if (Math.hypot(p[i] - p[i + 3], p[i + 1] - p[i + 4], p[i + 2] - p[i + 5]) >= shortest) out.push(p.slice(i, i + 6));
  return out;
}
/** On a phone: the building under the words, the name in two rows at the bottom. */
export const phone = ({ W, V, rows }, spin = 0.3) => ({
  letters: rows.two(W * 0.25).map(([x, y, s]) => ({ p: [x, y - V * 0.33, 0.2], r: [0, 0, 0], s })),
  tower: { p: [0, 0, 0], r: [0.42, 0.785, 0], s: 0.5, spin },
  model: { p: [0, V * 0.2, 0], r: [0.62, 0.6, 0], s: 1, spin },
});
export const beside = (W, spin = 0.3, s = 1.9) => ({ p: [W * 0.2, 0, 0], r: [0.62, 0.6, 0], s, spin });
/** A slow, expensive sky, drawn at a lower size. The picture behind everything and the reflections both read it. */
export function sky(body, { uniforms = {}, functions = '', size = 0.5 } = {}) {
  const target = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, depthBuffer: false }), scene = new THREE.Scene(), cam = new THREE.Camera(), quad = backdrop(body, uniforms);
  quad.material.fragmentShader = quad.material.fragmentShader.replace('void main()', `${functions}\nvoid main()`);
  scene.add(quad);
  const tex = { value: target.texture, type: 'sampler2D' };
  return { tex, scene, back: (more = '', u = {}) => backdrop(`c=texture2D(sky,uv).rgb;${more}`, { sky: tex, ...u }), render(gl) { const w = Math.round(U.res.value.x * size), h = Math.round(U.res.value.y * size); if (target.width !== w || target.height !== h) target.setSize(w, h); gl.setRenderTarget(target); gl.render(scene, cam); } };
}
