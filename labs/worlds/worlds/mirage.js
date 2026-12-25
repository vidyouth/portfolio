// Mirage: a desert crossed in one day. Every project is a mirrored monument, and its shadow spells its name on the sand.
import * as THREE from 'three';
import LETTERS from '../data/letters.json';
import { cards, clamp, hash, mix, modelOf, set, still } from '../kit';
import { PROJECTS } from '../projects';
const S = 130, FAR = 84, any = (px) => `900 ${px}px Any`, raw = (c) => new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace);
// one hour of the day per stop: [top of the sky, horizon, sand in light, sand in shade, sun, silk, words]
const HOURS = [
  ['#e23a26', '#ffb765', '#ff9c5c', '#8a1a2c', '#fff3cf', '#fff1dc', '#3d0610'], ['#ff9f1c', '#ffeab0', '#ffd074', '#a83c12', '#fffdf0', '#e0231c', '#2a0d02'], ['#0d9a97', '#f0fadb', '#ffe9bd', '#0f7078', '#fffef0', '#ff3a1c', '#04302f'],
  ['#1257e0', '#d3ecff', '#f4f1ea', '#2f56bd', '#ffffff', '#ff3a1c', '#071340'], ['#6a25cf', '#ffa8c4', '#f2a0d0', '#481390', '#fff0dc', '#ffc21a', '#22054a'], ['#ff5a9d', '#ffdccb', '#ffc4bb', '#a31c5e', '#fff6ea', '#c4002f', '#43031f'],
  ['#f02a14', '#ff9d45', '#ff7a38', '#780b1c', '#fff0c4', '#fff1dc', '#3d0408'], ['#2a1278', '#ff7048', '#d8608a', '#24104f', '#ffe2a8', '#ff3a1c', '#200a45'], ['#070f3c', '#2b5be0', '#7ba2ff', '#070d3a', '#f2f6ff', '#f2f6ff', '#01030f'],
].map((l) => [...l.slice(0, 6).map(raw), l[6]]);

/* ---- the lie of the land, the same for the ground and for everything that stands on it ---- */
const bump = (x, a, b) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const crest = (a) => { const f = a / 6.28318 - Math.floor(a / 6.28318), up = 0.68; return f < up ? (f / up) ** 1.25 : (1 - (f - up) / (1 - up)) ** 1.6; }; // a long climb and a steep fall
function ground(x, z) {
  const side = Math.abs(x), open = bump(side, 26, 120), d = (((-z) % S) + S) % S;
  let h = 1.1 * Math.sin(x * 0.055 + z * 0.03) + 0.8 * Math.sin(z * 0.075 - x * 0.03) + 0.5 * Math.sin(x * 0.13 + z * 0.11);
  h += open * (30 * crest(x * 0.021 + z * 0.030 + 1.3 * Math.sin(z * 0.011) + 2) + 13 * crest(z * 0.05 - x * 0.028 + Math.sin(x * 0.02)) + 5);
  // a ridge after every monument hides the next one until you are over it
  h += 13 * Math.exp(-(((d - 108 - 6 * Math.sin(x * 0.03)) / 12) ** 2)) * (0.75 + 0.35 * Math.sin(x * 0.024 + 1));
  return h;
}

export default function mirage(root) {
  const gl = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); root.append(gl.domElement); gl.outputColorSpace = THREE.LinearSRGBColorSpace;
  gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;
  const words = cards(root), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(45, 1, 0.5, 900), eye = new THREE.PerspectiveCamera(45, 1, 0.5, 900);
  const C = () => ({ value: new THREE.Color() }), blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blank.needsUpdate = true;
  const U = { top: C(), low: C(), lit: C(), deep: C(), sunC: C(), silk: C(), sun: { value: new THREE.Vector3(0, 0.2, -1) }, high: { value: new THREE.Vector3(0, 0.4, -1) }, time: { value: 0 }, dust: { value: 0 }, night: { value: 0 } };
  const SKY = `uniform vec3 top,low,lit,deep,sunC,silk,sun,high;uniform float time,dust,night;
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return .5*vn(p)+.25*vn(p*2.03+7.)+.125*vn(p*4.1+3.)+.06*vn(p*8.3);}
vec3 air(vec3 d){float y=max(d.y,0.);vec3 c=mix(low,top,pow(smoothstep(0.,.62,y),.72));float a=max(dot(d,sun),0.);c+=(sunC-c)*(.38*pow(a,14.)+.25*pow(a,70.));return c;}
vec3 sky(vec3 d){vec3 c=air(d);float a=acos(clamp(dot(d,sun),-1.,1.));
 // long thin bands of cloud, lit from below
 vec2 p=vec2(atan(d.x,-d.z)*3.,d.y*16.);float cl=smoothstep(.52,.8,fbm(p*vec2(.7,1.)+vec2(time*.012,3.)))*smoothstep(.02,.1,d.y)*smoothstep(.6,.25,d.y);c=mix(c,mix(low,sunC,.35),cl*.42*(1.-night*.7));
 vec2 g=vec2(atan(d.x,-d.z),d.y)*170.;float st=step(.985,h2(floor(g)))*smoothstep(.45,.0,length(fract(g)-.5));c+=st*night*h2(floor(g)+3.)*1.4*smoothstep(.04,.3,d.y);
 float disc=smoothstep(.104,.1015,a);vec3 face=sunC*1.12;face=mix(face,face*(.80+.25*fbm(d.xy*34.)),night);c=mix(c,face,disc);return c;}`;
  const AT = 'varying vec3 vAt,vN;void main(){vec4 w=modelMatrix*vec4(position,1.);vAt=w.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}';
  const FOG = 'vec3 haze(vec3 c,vec3 at){vec3 d=at-cameraPosition;float l=length(d);d/=l;float k=1.-exp(-pow(l*.0042,1.7));k=max(k,(1.-exp(-l*.09))*dust);return mix(c,air(vec3(d.x,max(d.y,.015),d.z))*mix(1.,.96,dust),k);}';
  const mat = (vertexShader, fragmentShader, uniforms = {}, rest = {}) => new THREE.ShaderMaterial({ vertexShader, fragmentShader: SKY + FOG + 'varying vec3 vAt,vN;' + fragmentShader, uniforms: { ...U, ...uniforms }, ...rest });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(700, 48, 24), mat(AT, 'void main(){vec3 d=normalize(vAt-cameraPosition);vec3 c=d.y<.0?air(vec3(d.x,.0,d.z)):sky(d);c=mix(c,air(d),dust*.9);gl_FragColor=vec4(c,1.);}', {}, { side: THREE.BackSide, depthWrite: false })); dome.frustumCulled = false; dome.renderOrder = -5; scene.add(dome);

  /* ---- sand ---- */
  const lamp = new THREE.DirectionalLight('#fff', 1); lamp.castShadow = true; lamp.shadow.mapSize.set(2048, 2048); lamp.shadow.bias = -0.0012; lamp.shadow.normalBias = 0.25; lamp.shadow.radius = 2.5;
  Object.assign(lamp.shadow.camera, { left: -95, right: 95, top: 60, bottom: -60, near: 10, far: 520 }); scene.add(lamp, lamp.target);
  const N = { maskA: { value: blank }, maskB: { value: blank }, fromA: { value: new THREE.Matrix4() }, fromB: { value: new THREE.Matrix4() }, zone: { value: new THREE.Vector4() }, swing: { value: new THREE.Vector4() } };
  const sandLight = new THREE.ShaderMaterial({ lights: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.lights), ...U, ...N },
    vertexShader: `#include <common>
#include <shadowmap_pars_vertex>
varying vec3 vAt,vN;void main(){vec3 objectNormal=normal;vec3 transformedNormal=normalMatrix*normal;vec4 worldPosition=modelMatrix*vec4(position,1.);vAt=worldPosition.xyz;vN=normal;gl_Position=projectionMatrix*viewMatrix*worldPosition;
#include <shadowmap_vertex>
}`,
    fragmentShader: `#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
${SKY}${FOG}varying vec3 vAt,vN;uniform sampler2D maskA,maskB;uniform mat4 fromA,fromB;uniform vec4 zone,swing;
// the name as seen from where you stop; away from there it leans, stretches and softens like the shadow on a sundial
float name(sampler2D m,mat4 from,float off,float pivot){vec4 q=from*vec4(vAt,1.);if(q.w<=0.)return 0.;vec2 s=q.xy/q.w;float o=abs(off);float dy=s.y-pivot;s.x-=dy*off*1.5;s.y=pivot+dy/(1.+o*.9);vec2 uv=s*.5+.5;return textureLod(m,uv,o*5.).r*smoothstep(.95,.35,o);}
void main(){vec3 v=cameraPosition-vAt;float l=length(v);v/=l;vec3 n=normalize(vN);
 float near=exp(-l*.018);vec2 p=vAt.xz;float w=fbm(p*.09)*7.;
 // wind ripples, finer up close
 float a=p.y*2.6+p.x*.55+w,b=p.y*.62-p.x*.16+w*.6;vec2 g=vec2(.55,2.6)*cos(a)*.055*near+vec2(-.16,.62)*cos(b)*.17*exp(-l*.006);n=normalize(n+vec3(-g.x,0.,-g.y));
 float sh=getShadowMask();float k=smoothstep(-.02,.46,dot(n,high))*mix(.18,1.,sh);k=mix(k,k*(.86+.28*fbm(p*.035)),.8);
 k=max(k,.72*smoothstep(48.,24.,l)*sh);
 // sand carried along the surface by the wind
 float drift=smoothstep(.55,.9,fbm(vec2(p.x*.05-time*1.1,p.y*.35+w*.2)))*smoothstep(0.,.5,k);
 float on=vAt.z<zone.x&&vAt.z>zone.y?name(maskA,fromA,swing.x,swing.z):0.;if(vAt.z<zone.z&&vAt.z>zone.w)on=max(on,name(maskB,fromB,swing.y,swing.w));
 k*=1.-on*.96;vec3 c=mix(deep*mix(1.,.72,on),lit,k);c+=(sunC-c)*drift*.22*(1.-on*.6);
 // light coming low across the grains
 vec3 h=normalize(sun+v);float road=pow(max(dot(n,h),0.),26.)*sh*(1.-on);c+=(sunC-c)*road*.55;
 vec2 cell=floor(p*9.);float gl=step(.9935,h2(cell))*pow(.5+.5*sin(time*1.5+h2(cell+9.)*90.+dot(v,vec3(60.))),8.)*smoothstep(75.,6.,l)*(1.-on);c+=sunC*gl*(.35+road*2.);
 c=mix(c,mix(lit,low,.5),.16*pow(1.-max(dot(n,v),0.),4.));
 gl_FragColor=vec4(haze(c,vAt),1.);}`.replace('getShadowMask()', 'getShadow(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,directionalLightShadows[0].shadowIntensity,directionalLightShadows[0].shadowBias,directionalLightShadows[0].shadowRadius,vDirectionalShadowCoord[0])') });
  Object.assign(sandLight.uniforms, U, N);
  // the ground comes in strips, so that only what is near is drawn
  const strips = Array.from({ length: 11 }, (_, i) => {
    const g = new THREE.PlaneGeometry(440, S, 200, 72).rotateX(-Math.PI / 2), z0 = 65 - i * S, p = g.attributes.position, n = g.attributes.normal, e = 0.6;
    for (let k = 0; k < p.count; k++) { const u = p.getX(k) / 220, x = Math.sign(u) * Math.abs(u) ** 1.5 * 220, z = p.getZ(k) + z0; p.setXYZ(k, x, ground(x, z), z); const nx = ground(x - e, z) - ground(x + e, z), nz = ground(x, z - e) - ground(x, z + e), q = Math.hypot(nx, 2 * e, nz); n.setXYZ(k, nx / q, 2 * e / q, nz / q); }
    const m = new THREE.Mesh(g, sandLight); m.receiveShadow = m.castShadow = true; m.frustumCulled = false; scene.add(m); return { m, z0 };
  });

  /* ---- mirrored things ---- */
  const mirrorOf = (u = {}) => mat('attribute float tint;varying float vT;' + AT.replace('main(){', 'main(){vT=tint;'), `varying float vT;void main(){vec3 v=normalize(cameraPosition-vAt),n=normalize(vN);if(dot(n,v)<0.)n=-n;
 n=normalize(n+.035*vec3(sin(vAt.y*.5+vAt.x*.3),cos(vAt.x*.4),sin(vAt.z*.5+vAt.y*.35)));vec3 r=reflect(-v,n);r=normalize(r+vec3(vAt.x*.010,(vAt.y-foot)*.030-.36,0.));
 vec3 dune=mix(lit,deep,.35+.65*smoothstep(-.02,-.5,r.y)+.25*sin(r.x*9.+vAt.x*.2)*smoothstep(0.,-.2,r.y));vec3 c=r.y>0.?sky(r):dune;c=mix(c,low,smoothstep(.05,0.,abs(r.y))*.5);
 float f=1.-max(dot(n,v),0.);vec3 body=vT<.5?silk*.9:vT<1.5?vec3(1.):vT<2.5?vec3(.42):vec3(.78);c*=mix(body*.86,vec3(1.),pow(f,3.));
 c+=sunC*pow(max(dot(r,sun),0.),60.)*.9;c=mix(c,deep*.8,.5*exp(-max(vAt.y-foot,0.)*.32));gl_FragColor=vec4(haze(c,vAt),1.);}`.replace('void main()', 'uniform float foot;void main()'), { foot: { value: 0 }, ...u }, { side: THREE.DoubleSide });
  const monuments = PROJECTS.map((project, n) => {
    const i = n + 1, g = modelOf(project.slug), x = [11, -10, 9, -12, 10, -9, 11, -10][n], z = -i * S - FAR, y = ground(x, z) - 0.6, k = Math.min(17, 27 / g.height), m = new THREE.Mesh(g, mirrorOf({ foot: { value: y } }));
    m.position.set(x, y, z); m.k = k; m.rotation.y = i % 2 ? -0.55 : 0.6; m.castShadow = false; scene.add(m);
    return { i, m, x, wide: x, y, z };
  });
  const nameParts = [...'VIDYUTH'].map((ch, n) => {
    const rings = LETTERS[ch].r.map((r) => Array.from({ length: r.length / 2 }, (_, i) => new THREE.Vector2(r[i * 2] * LETTERS[ch].w, 1 - r[i * 2 + 1]))).sort((a, b) => Math.abs(THREE.ShapeUtils.area(b)) - Math.abs(THREE.ShapeUtils.area(a)));
    const shape = new THREE.Shape(rings[0]); shape.holes = rings.slice(1).map((r) => new THREE.Path(r));
    const g = new THREE.ExtrudeGeometry(shape, { depth: 0.2, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelOffset: -0.012, bevelSegments: 2 }); g.translate(-LETTERS[ch].w / 2, 0, -0.1);
    g.setAttribute('tint', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(1), 1));
    const m = new THREE.Mesh(g, mirrorOf()); m.castShadow = true; m.w = LETTERS[ch].w; m.n = n; scene.add(m); return m;
  });

  /* ---- a line of people in long coats, crossing every ridge ---- */
  const profile = [[0, 0], [0.25, 0.02], [0.2, 0.5], [0.135, 1.0], [0.19, 1.36], [0.15, 1.46], [0.07, 1.52], [0.075, 1.6], [0.09, 1.66], [0.095, 1.76], [0.06, 1.85], [0, 1.9]].map(([a, b]) => new THREE.Vector2(a, b));
  const people = new THREE.InstancedMesh(new THREE.LatheGeometry(profile, 10), mat(AT.replace('modelMatrix*vec4(position,1.)', 'modelMatrix*instanceMatrix*vec4(position,1.)'), 'void main(){vec3 c=mix(deep*.35,silk,.0);float r=pow(1.-abs(dot(normalize(vN),normalize(cameraPosition-vAt))),2.);c+=sunC*r*.35;gl_FragColor=vec4(haze(c,vAt),1.);}'), 9 * 15); people.frustumCulled = false; people.castShadow = true; scene.add(people);

  /* ---- one endless piece of silk ---- */
  const silk = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 420, 18), mat(`uniform float time,camZ;varying vec3 vAt,vN;varying vec2 vQ;
vec3 mid(float z){float a=-z/${S}.*6.28318;return vec3(23.*cos(a*1.+2.5)+7.*sin(a*2.+time*.35)+3.*sin(z*.13+time*.9),24.+7.*sin(a+.6)+3.*sin(a*3.-time*.6)+1.6*sin(z*.17+time*1.3),z);}
vec3 cloth(float z,float q,out vec3 up){vec3 c=mid(z),t=normalize(mid(z-1.)-c);float tw=sin(z*.045+time*.45)*1.25+.5*sin(z*.11-time*.8)+.35;vec3 s=normalize(cross(t,vec3(0.,1.,0.))),u=cross(s,t);float w=6.4+1.8*sin(z*.05);
vec3 across=s*cos(tw)+u*sin(tw);up=-s*sin(tw)+u*cos(tw);return c+across*q*w+up*(1.1*sin(q*9.+z*.21+time*1.6)+.5*sin(q*19.-z*.37+time*2.3))*(.45+abs(q));}
void main(){float z=camZ+34.-uv.x*250.,q=uv.y-.5;vec3 up,x;vec3 p=cloth(z,q,up),a=cloth(z-.25,q,x)-p,b=cloth(z,q+.01,x)-p;vec3 n=normalize(cross(a,b));vAt=p;vN=dot(n,up)<0.?-n:n;vQ=vec2(z,q);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`, `varying vec2 vQ;void main(){vec3 n=normalize(vN),v=normalize(cameraPosition-vAt);if(dot(n,v)<0.)n=-n;
 float front=max(dot(n,sun),0.),through=max(dot(-n,sun),0.);float s=pow(max(dot(n,normalize(sun+v)),0.),18.);vec3 dark=silk*mix(.34,.5,max(n.y*.5+.5,0.));vec3 c=mix(dark,silk*1.12,smoothstep(0.,.8,front+through*.85));c+=(sunC-c)*(s*.65+.35*pow(through,3.));c=mix(c,air(reflect(-v,n)),.13);gl_FragColor=vec4(haze(c,vAt),1.);}`, { camZ: { value: 0 } }, { side: THREE.DoubleSide })); silk.frustumCulled = false; scene.add(silk);
  // grains in the air, between you and the light
  const M = 700, grain = new THREE.BufferGeometry(); grain.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: M * 3 }, (_, i) => hash(i + 0.3)), 3));
  const air = new THREE.Points(grain, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, tall: { value: 900 } }, vertexShader: 'uniform float time,tall,dust;varying float vA;void main(){vec3 b=vec3(90.,30.,80.);vec3 p=position*b+vec3(time*(7.+dust*40.)*(.6+position.z*.8),sin(time*.8+position.x*40.)*1.2,0.);p=mod(p-vec3(cameraPosition.x,0.,cameraPosition.z),b)-b*vec3(.5,.0,1.);p.x+=cameraPosition.x;p.z+=cameraPosition.z;vec4 v=viewMatrix*vec4(p,1.);vA=smoothstep(80.,20.,-v.z)*(.35+dust);gl_Position=projectionMatrix*v;gl_PointSize=clamp(tall*.055/-v.z,1.,5.);}', fragmentShader: 'uniform vec3 sunC;varying float vA;void main(){gl_FragColor=vec4(sunC,vA*smoothstep(.5,.1,length(gl_PointCoord-.5)));}' })); air.frustumCulled = false; scene.add(air);

  /* ---- a soft bloom, and film grain ---- */
  const full = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, uniforms: { map: { value: full.texture }, asp: { value: 1 }, time: U.time }, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: 'varying vec2 vUv;uniform sampler2D map;uniform float asp,time;void main(){vec3 c=texture2D(map,vUv).rgb,s=vec3(0.);for(int l=0;l<5;l++){float L=float(l)+2.,p=exp2(L)*.0007;for(int i=0;i<4;i++){float a=float(i)*1.5708+L*.6;s+=max(vec3(0.),min(textureLod(map,vUv+vec2(cos(a)/asp,sin(a))*p,L).rgb,vec3(2.))-.82)*.25;}}c+=s*.24;vec2 q=vUv-.5;c*=1.-dot(q,q)*.22;c+=(fract(sin(dot(vUv,vec2(12.9,78.2))+fract(time)*7.)*43758.5)-.5)*.028;gl_FragColor=vec4(c,1.);}' })); quad.frustumCulled = false;
  const last = new THREE.Scene().add(quad), flat = new THREE.Camera();
  let W = 1, H = 1, top = 0, phone = false, masks = {}; const look = new THREE.Vector3(), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), Sc = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  /** Where you are after p stops. You swing round each monument and climb over the ridge behind it. */
  function stand(c, p) {
    const i = Math.min(8, Math.floor(p)), f = p - i, z = -p * S, m = i ? monuments[i - 1].x : 0, around = Math.exp(-(((f - 0.62) / 0.2) ** 2)), x = f ? -Math.sign(m || -1) * 27 * around : 0;
    const base = i === p ? 0 : Math.max(0, ground(x, z), ground(x, z - 9) * 0.9) * Math.sin(Math.PI * f), y = 15 + base;
    c.position.set(x, y, z); look.set(x * 0.25 + (f > 0.55 ? 0 : m * 0.15 * Math.sin(Math.PI * f)), y - (phone ? 13 : 9.5) + 7 * Math.sin(Math.PI * f) ** 2, z - 70); c.lookAt(look); c.updateMatrixWorld();
  }
  function shadowName(i) {
    if (!i || i > 8) return null; if (masks[i]) return masks[i];
    const k = Math.min(1, 1500 / Math.max(W, H)) * Math.min(devicePixelRatio, 1.35), el = document.createElement('canvas'); el.width = W * k; el.height = H * k; const c = el.getContext('2d'); c.scale(k, k); c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    const m = monuments[i - 1], p = PROJECTS[i - 1], mid = new THREE.Vector3(m.x, m.y + 0.5, m.z); stand(eye, i); mid.project(eye); const bx = (mid.x * 0.5 + 0.5) * W, by = (0.5 - mid.y * 0.5) * H;
    const parts = phone && p.name.length > 6 ? p.name.toUpperCase().split(' ').length > 1 ? p.name.toUpperCase().split(' ') : p.name.split(/(?<=[a-z])(?=[A-Z])/).map((s) => s.toUpperCase()) : [p.name.toUpperCase()];
    const pad = W * (phone ? 0.05 : 0.03), high = phone ? H * 0.1 : H * 0.205, y0 = Math.min(by + H * (phone ? 0.05 : 0.055), H * (phone ? 0.515 : 0.565)), gap = H * 0.014;
    // the shadow leaves the foot of the monument and opens out into the letters
    const g = c.createLinearGradient(0, by, 0, y0 + high * 0.5), foot = (phone ? 0.13 : 0.07) * W; g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.55, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g;
    for (let n = 0; n < 15; n++) { const a = n / 15, b = (n + 0.55) / 15; c.beginPath(); c.moveTo(bx + (a - 0.5) * foot * 2, by - 3); c.lineTo(bx + (b - 0.5) * foot * 2, by - 3); c.lineTo(pad + b * (W - pad * 2), y0 + high * 0.5); c.lineTo(pad + a * (W - pad * 2), y0 + high * 0.5); c.fill(); }
    c.fillStyle = '#fff'; parts.forEach((s, n) => set(c, any, s, pad, y0 + n * (high + gap), W - pad * 2, high, { stretch: true }));
    const tex = new THREE.CanvasTexture(el); tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.anisotropy = 4;
    for (const o of Object.keys(masks)) if (Math.abs(o - i) > 1) { masks[o].tex.dispose(); delete masks[o]; }
    return (masks[i] = { tex, from: new THREE.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse), pivot: 1 - (by / H) * 2 });
  }
  const KEYS = ['top', 'low', 'lit', 'deep', 'sunC', 'silk'];
  return {
    resize(v) {
      ({ W, H, top, phone } = v); const d = Math.min(v.dpr, 1.5), w = Math.round(W * d), h = Math.round(H * d); gl.setPixelRatio(d); gl.setSize(W, H, false); full.setSize(w, h); air.material.uniforms.tall.value = h; quad.material.uniforms.asp.value = W / H;
      for (const c of [cam, eye]) { c.aspect = W / H; c.fov = phone ? 60 : 45; c.updateProjectionMatrix(); }
      const zn = -72, span = 2 * Math.tan((cam.fov * Math.PI) / 360) * 72 * cam.aspect * 0.88, g = 0.12, sum = nameParts.reduce((n, m) => n + m.w + g, -g), s = span / sum; let x = -span / 2;
      for (const m of nameParts) { const px = x + (m.w * s) / 2, high = phone ? 19 : 19.5, z = zn + [0, 3, -2, 1, -3, 2, -1][m.n]; m.scale.set(s, high, 17); m.position.set(px, Math.min(ground(px, z), 1.2) - 1.2 - [0, 0.6, 0.2, 1.2, 0.3, 0.9, 0.1][m.n], z); m.rotation.set([-0.03, 0.02, 0, 0.03, -0.02, 0.02, -0.03][m.n], [0.1, -0.08, 0.06, 0, -0.07, 0.09, -0.1][m.n], [0.02, -0.025, 0.012, 0.0, -0.015, 0.03, -0.02][m.n]); x += (m.w + g) * s; }
      for (const o of monuments) { o.x = o.wide * (phone ? 0.3 : 1); o.m.position.x = o.x; o.m.scale.setScalar(o.m.k * (phone ? 0.72 : 1)); }
      Object.values(masks).forEach((m) => m.tex.dispose()); masks = {};
    },
    frame({ p, mouse, t, age }) {
      const i = Math.min(8, Math.floor(p)), j = Math.min(8, i + 1), k = clamp(p - i), live = still ? 0 : 1, ease = k * k * (3 - 2 * k);
      KEYS.forEach((key, n) => U[key].value.copy(HOURS[i][n]).lerp(HOURS[j][n], ease)); U.night.value = clamp((p - 6.6) / 1.4);
      // the strike lifts a wall of sand; as it settles, the sun is standing behind your name
      const storm = still ? 0 : age < 2.6 ? (1 - clamp(age / 2.6)) ** 1.6 : 0; U.dust.value = Math.max(storm, 0.16 * Math.sin(Math.PI * k) ** 2); U.time.value = t;
      stand(cam, p); cam.position.y += storm * 26; cam.position.x += mouse.x * 2.4 * live; cam.position.y -= mouse.y * 1.1 * live; cam.lookAt(look); cam.rotateZ(-mouse.x * 0.008 * live); cam.updateMatrixWorld();
      // the sun swings across between stops, so every shadow turns like a clock hand
      const m0 = i ? monuments[i - 1].x : -10, m1 = monuments[j - 1].x, at = (m) => Math.atan2(m, FAR) + (m > 0 ? -0.13 : 0.13), swing = Math.sin(Math.PI * k), az = mix(i ? at(m0) : 0.16, at(m1), ease) + swing * 0.5 * (i % 2 ? 1 : -1), el = 0.155 + swing * 0.12;
      U.sun.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).normalize();
      const cz = cam.position.z - 62; lamp.target.position.set(0, 0, cz); // the light that casts shadows stands higher than the sun you see, so that the ridges don't put everything in the shade
      const lift = el + (i || k > 0.5 ? 0.24 : 0.46); U.high.value.set(Math.sin(az) * Math.cos(lift), Math.sin(lift), -Math.cos(az) * Math.cos(lift)); dome.position.copy(cam.position);
      lamp.position.copy(U.high.value).multiplyScalar(260).add(lamp.target.position); lamp.target.updateMatrixWorld();
      const a = shadowName(i), b = k > 0.25 || age > 3 ? shadowName(j === i ? 0 : j) : masks[j] ?? null; N.maskA.value = a?.tex ?? blank; N.maskB.value = b?.tex ?? blank; if (a) N.fromA.value.copy(a.from); if (b) N.fromB.value.copy(b.from);
      N.zone.value.set(-i * S - 1, i ? monuments[i - 1].z + 2 : 9e9, -j * S - 1, monuments[j - 1].z + 2); N.swing.value.set(k * 1.6, (k - 1) * 1.6, a?.pivot ?? 0, b?.pivot ?? 0);
      for (const s of strips) s.m.visible = s.z0 - 65 < cam.position.z + 10 && s.z0 + 65 > cam.position.z - 330;
      for (const m of monuments) m.m.visible = m.z < cam.position.z + 20 && m.z > cam.position.z - 330; for (const m of nameParts) m.visible = p < 1;
      let n = 0; for (let s = 0; s < 9; s++) for (let q = 0; q < 15; q++) { const w = t * 0.85 * live + q * 4.6 + (q % 3) * 0.7 + s * 13, x = ((w % 78) - 39) * (s % 2 ? -1 : 1), z = -s * S - 104 - 5 * Math.sin(x * 0.03); P.set(x, ground(x, z) + Math.abs(Math.sin(t * 3 + q)) * 0.05 * live, z); Q.setFromAxisAngle(UP, q); people.setMatrixAt(n++, M4.compose(P, Q, Sc.setScalar(1.55 + 0.2 * hash(q)))); } people.instanceMatrix.needsUpdate = true;
      silk.material.uniforms.camZ.value = cam.position.z;
      gl.setRenderTarget(full); gl.render(scene, cam); gl.setRenderTarget(null); gl.render(last, flat);
      root.style.setProperty('--ink', HOURS[Math.round(p)][6]); words.show(p, 0.1);
    },
    destroy() { Object.values(masks).forEach((m) => m.tex.dispose()); full.dispose(); scene.traverse((o) => o.geometry?.dispose()); gl.dispose(); gl.forceContextLoss(); },
  };
}
