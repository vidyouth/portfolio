// Glass: lightning really does melt sand into glass. Every wall becomes a coloured pane, and the panes stain the light behind them.
import * as THREE from 'three';
import { backdrop, mat } from './common';
const PANES = ['#ff2a3d', '#ffb300', '#00a878', '#2f6bff', '#ff6a00', '#8fd400', '#ff4fa0', '#00b8d9'];
const LETTER = ['#ff2a3d', '#ffb300', '#00a878', '#ff6a00', '#2f6bff', '#ff4fa0', '#8fd400'];
const MELT = `
uniform float age,time;uniform vec3 hit;
vec3 melt(vec3 w){float t=age-distance(w,hit)*.17;float a=step(0.,t)*exp(-t*2.1);w.y-=a*.9*sin(min(t*2.5,1.57));w+=vec3(sin(w.y*4.+t*11.),cos(w.x*3.+t*9.),sin(w.x*3.7+t*10.))*a*.3;return w;}`;
export default function glass() {
  const scene = new THREE.Scene(), cast = new THREE.WebGLRenderTarget(512, 512, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, type: THREE.HalfFloatType });
  const shiny = [], back = backdrop(`
 vec3 top=vec3(.97,.955,.93),low=vec3(1.,.86,.72);c=mix(low,top,smoothstep(-.1,.8,uv.y));
 vec2 p=(uv-.5)*.9+.5+vec2(-.05,.075);
 vec3 s=vec3(0.);for(int i=0;i<4;i++){float f=float(i);s+=textureLod(stain,p+vec2(f*.012,-f*.016)+vec2(sin(uv.y*24.+time*.5+f),cos(uv.x*21.+time*.4))*.0035,2.2+f*.8).rgb;}s*=.25;
 s=mix(vec3(dot(s,vec3(.33))),s,1.5);
 // bright threads where the light bends
 float k=pow(fbm(uv*vec2(asp,1.)*7.+vec2(time*.06,0.)+s.rg),5.)*2.4;
 float shade=1.-dot(s,vec3(.333));
 c*=mix(vec3(1.),clamp(s,0.,1.),.9);c+=s*k*shade*2.;`, { stain: { value: cast.texture, type: 'sampler2D' } });
  scene.add(back);
  const V = `varying vec3 vN,vW;varying float vF;attribute float floor,tint;${MELT}
void main(){vec3 w=melt((modelMatrix*vec4(position,1.)).xyz);vW=w;vN=normalize(mat3(modelMatrix)*normal);vF=floor+TINT*3.;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`.replace('TINT', 'tint');
  const palette = (list) => ({ value: list.map((c) => new THREE.Color(c)) });
  const dye = (list, deep, low, side) => mat(V, `varying vec3 vN,vW;varying float vF;uniform vec3 pane[8];uniform float deep,low;
void main(){vec3 v=normalize(cameraPosition-vW);float f=abs(dot(normalize(vN),v));vec3 c=pane[int(mod(vF+.5,8.))];
 c=clamp(c,low,.99);vec3 t=pow(c,vec3(deep*(.42+.22/(f+.22))));gl_FragColor=vec4(t,1.);}`, { pane: palette([...list, ...list].slice(0, 8)), deep: { value: deep }, low: { value: low } },
    { side, transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor });
  const shine = (gain) => mat(V, `varying vec3 vN,vW;varying float vF;uniform float gain,time;uniform vec3 mouse;
void main(){vec3 v=normalize(cameraPosition-vW),n=normalize(vN);if(dot(n,v)<0.)n=-n;vec3 r=reflect(-v,n);
 float f=.05+.95*pow(1.-max(dot(n,v),0.),4.);
 vec3 q=normalize(vW*.35+r*2.);
 // two tall windows and a strip light, seen in the glass
 float w=smoothstep(.13,.1,abs(q.x+.42+mouse.x*.03))*smoothstep(-.35,.1,q.y)+smoothstep(.05,.03,abs(q.x+.2+mouse.x*.03))*smoothstep(-.35,.1,q.y);
 w+=smoothstep(.07,.03,abs(q.y-.62))*.7;
 vec3 c=vec3(1.,.98,.95)*min(1.,(w*(.4+f)+f*.5)*gain);gl_FragColor=vec4(c,1.);}`, { gain: { value: gain } },
    { side: THREE.DoubleSide, transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneMinusDstColorFactor, blendDst: THREE.OneFactor });
  const edge = (list) => mat(V.replace('attribute float floor,tint;', 'attribute float floor;').replace('+tint*3.', '').replace('normalize(mat3(modelMatrix)*normal)', 'vec3(0.,0.,1.)'), `varying float vF;varying vec3 vN,vW;uniform vec3 pane[8];void main(){vec3 c=pane[int(mod(vF+.5,8.))];gl_FragColor=vec4(pow(clamp(c,.1,.96),vec3(.7)),1.);}`, { pane: palette([...list, ...list].slice(0, 8)) },
    { transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor });
  return {
    scene, camera: { fov: 30 },
    dress(geo, kind) {
      const g = new THREE.Group(), list = kind === 'letter' ? LETTER : PANES;
      const lines = new THREE.EdgesGeometry(geo, 25), n = lines.attributes.position.count, f = new Float32Array(n);
      // each edge takes the colour of the floor it belongs to
      if (kind === 'letter') f.fill(geo.attributes.floor.getX(0));
      else if (kind === 'tower') { const p = geo.attributes.position, fl = geo.attributes.floor, tops = []; for (let i = 0; i < p.count; i++) { const k = fl.getX(i); tops[k] = Math.max(tops[k] ?? -9, p.getY(i)); } for (let i = 0; i < n; i++) { const y = lines.attributes.position.getY(i); f[i] = tops.reduce((b, t, k) => (y <= t + 0.005 && (b < 0 || t < tops[b]) ? k : b), -1); } }
      lines.setAttribute('floor', new THREE.BufferAttribute(f, 1));
      const a = new THREE.Mesh(geo, dye(list, ...(kind === 'letter' ? [1.05, 0.12, THREE.DoubleSide] : [0.95, 0.03, THREE.DoubleSide]))), b = new THREE.Mesh(geo, shine(0.5)), c = new THREE.LineSegments(lines, edge(list));
      shiny.push(b);
      if (kind !== 'letter') {
        // eight floors of glass over each other go black, so only the nearest pane of the building colours the light
        const near = new THREE.Mesh(geo, mat(V, 'void main(){gl_FragColor=vec4(1.);}', {}, { side: THREE.DoubleSide, colorWrite: false, transparent: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 }));
        near.renderOrder = 0; near.frustumCulled = false; g.add(near);
        a.material.depthTest = b.material.depthTest = c.material.depthTest = true;
      }
      a.renderOrder = 1; c.renderOrder = 2; b.renderOrder = 3;
      for (const m of [a, b, c]) { m.frustumCulled = false; g.add(m); }
      return g;
    },
    before(renderer, camera) {
      for (const m of shiny) m.visible = false;
      back.visible = false; scene.background = new THREE.Color('#ffffff');
      renderer.setRenderTarget(cast); renderer.render(scene, camera);
      for (const m of shiny) m.visible = true;
      back.visible = true; scene.background = null;
    },
    poses({ W, V, wide, rows }) {
      const gap = 1.7, r = rows.one(W * 0.99 - gap, V * 0.5, 0.74).map(([x, s], i) => [x + (i < 3 ? -gap / 2 : gap / 2), s]), two = !wide && rows.two(W * 0.44);
      return {
        letters: r.map(([x, s], i) => (wide ? { p: [x, [0.5, -0.45, 0.25, -0.3, 0.45, -0.5, 0.2][i] * 1.5 - 0.15, (i % 3) * 0.7 - 1.6], r: [0, [0.35, -0.3, 0.25, 0.4, -0.35, 0.3, -0.4][i], 0], s: s * 1.12, sway: 0.16 } : { p: [two[i][0], two[i][1] - V * 0.32, -1 + (i % 3) * 0.4], r: [0, (i % 2 ? 1 : -1) * 0.3, 0], s: two[i][2] * 1.1, sway: 0.14 })),
        tower: { p: wide ? [r[2][0] + r[2][1] * 0.42 + gap / 2, 0.15, 1] : [0, -V * 0.05, 1], r: [0.36, 0.785, 0], s: wide ? 0.98 : 0.5, spin: 0.35 },
        model: { p: wide ? [W * 0.2, 0, 0] : [0, V * 0.2, 0], r: [0.6, 0.6, 0], s: wide ? 2 : 1.05, spin: 0.3 },
      };
    },
  };
}
