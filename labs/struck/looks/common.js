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
