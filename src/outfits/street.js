// City: a wet street at night where every project has its own giant screen, with the model climbing out of it.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import LETTERS from './outlines.json';
import { clamp, hash } from './kit';
import { set } from './type';
import { standing } from './shapes';
const GAP = 64; // from one project to the next
const any = (px) => `900 ${px}px "Anybody Variable"`,
  wide = (px) => `900 expanded ${px}px "Anybody Variable"`;
/** The light of the street: at the start, then at each project. */
export const LIGHT = ['#ff2a4d', '#ff2a4d', '#2a6bff', '#ffab0a', '#8a3dff', '#ff5a14', '#00b8d9', '#ff3d9a', '#2ad16b'];
const raw = (c) => new THREE.Color(c);

/** `projects` are { slug, name, figure }, `meshes` the site's models in the same order. */
export default function city({ projects: PROJECTS, meshes, word, calm: still }) {
  const N = PROJECTS.length,
    light = (i) => LIGHT[i % LIGHT.length];
  const gl = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  gl.domElement.className = 'street';
  gl.domElement.setAttribute('aria-hidden', 'true');
  const scene = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(55, 1, 0.3, 420),
    mirror = new THREE.PerspectiveCamera();
  const U = { time: { value: 0 }, fog: { value: new THREE.Color() }, res: { value: new THREE.Vector2() } };
  const HAZE =
    'uniform vec3 fog;uniform float time;varying vec3 vAt;vec3 haze(vec3 c){float d=length(vAt-cameraPosition);return mix(c,fog*(.05+.42*exp(-max(vAt.y,0.)*.05)),1.-exp(-d*.0052));}float h1(float n){return fract(sin(n*127.1)*43758.5453);}float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}';
  const AT =
    'varying vec3 vAt;varying vec2 vUv;varying vec3 vN;void main(){vUv=uv;vN=mat3(modelMatrix)*normal;vec4 w=modelMatrix*vec4(position,1.);vAt=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';
  const mat = (fragmentShader, uniforms = {}, rest = {}) =>
    new THREE.ShaderMaterial({
      vertexShader: AT,
      fragmentShader: HAZE + 'varying vec2 vUv;varying vec3 vN;' + fragmentShader,
      uniforms: { ...U, ...uniforms },
      side: THREE.DoubleSide,
      ...rest,
    });

  /* ---- the buildings, all one shape ---- */
  const blocks = [],
    signs = [];
  for (let i = -1; i < (N * GAP + 90) / 25; i++)
    for (const side of [-1, 1]) {
      const n = i * 2 + (side + 1) / 2,
        d = 17 + hash(n) * 10,
        h = 26 + hash(n + 50) * 58,
        z = 12 - i * 25 - hash(n + 9) * 3;
      blocks.push(new THREE.BoxGeometry(24, h, d).translate(side * (24.5 + hash(n + 3) * 1.5), h / 2, z));
      blocks.push(new THREE.BoxGeometry(17, h * 0.4, d * 0.7).translate(side * 28, h * 1.2, z));
      // smaller screens all the way up, in the colour of the nearest project
      const zone = clamp(Math.round((-z - 20) / GAP), 0, N);
      for (let k = 0, y = 4 + hash(n + 5) * 2; y < Math.min(h - 5, 46); k++) {
        const w = d * (0.35 + hash(n * 7 + k) * 0.55),
          e = 3 + hash(n * 11 + k) * 7,
          face = hash(n * 5 + k) > 0.3;
        const g = new THREE.PlaneGeometry(face ? w : 3.2, face ? e : e * 1.7),
          o = hash(n * 3 + k) * (d - w) - (d - w) / 2;
        if (face) g.rotateY((-side * Math.PI) / 2).translate(side * 12.1, y + e / 2, z + o);
        else g.translate(side * 10.6, y + e * 0.85, z + d / 2 - 1 - hash(k + n) * 4);
        // no small screen hangs between you and a project's own
        const b = Math.round((-(z + o) - 30) / GAP),
          near = -(z + o) - (b * GAP + 30);
        const hides = b > 0 && b <= N && side === (b % 2 ? 1 : -1) && y < 25 && near < 12 && near > (face ? -22 : -44);
        if (!hides) signs.push({ g, zone, kind: Math.floor(hash(n * 13 + k * 3) * 6), seed: hash(n * 17 + k), asp: face ? w / e : 3.2 / (e * 1.7) });
        y += e * (face ? 1 : 1.7) + 1 + hash(k + n * 2) * 3;
      }
    }
  scene.add(
    new THREE.Mesh(
      mergeGeometries(blocks),
      mat(
        `void main(){vec2 p=abs(vN.x)>.5?vAt.zy:vAt.xy;vec2 g=p/vec2(.95,1.6),i=floor(g),f=fract(g);float r=h2(i+floor(vAt.x*.05)*7.);float win=step(.14,f.x)*step(f.x,.86)*step(.22,f.y)*step(f.y,.8);float on=step(.78,r)*step(h2(floor(i*vec2(.2,1.))),.75);vec3 c=vec3(.012,.012,.02)+fog*.03;c+=win*mix(vec3(.02,.022,.035),mix(vec3(1.,.72,.42),vec3(.75,.85,1.),step(.93,r))*(.25+.5*fract(r*31.)),on);if(abs(vN.y)>.5)c=vec3(.01);gl_FragColor=vec4(haze(c),1.);}`,
      ),
    ),
  );
  /* ---- what plays on the small screens ---- */
  const strip = document.createElement('canvas');
  strip.width = 2048;
  strip.height = 1024;
  const write = () => {
    const c = strip.getContext('2d');
    c.fillStyle = '#000';
    c.fillRect(0, 0, 2048, 1024);
    c.fillStyle = '#fff';
    [word, ...PROJECTS.slice(0, 7).map((p) => p.name.toUpperCase())].forEach((s, i) => set(c, any, s, 20, i * 128 + 16, 2008, 96, { stretch: true }));
  };
  write();
  const names = new THREE.CanvasTexture(strip);
  names.wrapS = THREE.RepeatWrapping;
  names.anisotropy = 8;
  const signMesh = mergeGeometries(
    signs.map(({ g, zone, kind, seed, asp }) => {
      const n = g.attributes.position.count,
        c = raw(light(zone)),
        put = (name, size, f) => g.setAttribute(name, new THREE.Float32BufferAttribute(Array.from({ length: n }, f).flat(), size));
      put('tone', 3, () => c.toArray());
      put('what', 3, () => [kind, seed, asp]);
      return g;
    }),
  );
  scene.add(
    new THREE.Mesh(
      signMesh,
      new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        uniforms: { ...U, names: { value: names } },
        vertexShader:
          'attribute vec3 tone,what;varying vec3 vAt,vT,vK;varying vec2 vUv;void main(){vUv=uv;vT=tone;vK=what;vAt=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
        fragmentShader: `${HAZE}varying vec3 vT,vK;varying vec2 vUv;uniform sampler2D names;void main(){vec2 u=vUv;float s=vK.y,t=time*(.3+s*.5);vec2 p=u*vec2(vK.z,1.);vec3 c;float v;
if(!gl_FrontFacing)u.x=1.-u.x;
if(vK.x<1.)v=step(.5,fract((p.x+p.y)*2.2-t));
else if(vK.x<3.){vec2 q=vK.z<1.?vec2(1.-u.y,u.x):u;float row=floor(s*8.);v=texture2D(names,vec2(q.x*.8+t*.12,(row+.06+q.y*.88)/8.)).r;if(vK.x<2.)v=1.-v;}
else if(vK.x<4.)v=step(length(fract(p*3.)-.5),.12+.36*(.5+.5*sin(t*3.+floor(p.x*3.)+floor(p.y*3.)*1.3)));
else if(vK.x<5.){float r=length(p-vec2(vK.z*.5,.5));v=step(.5,fract(r*4.-t));}
else v=step(u.y,.15+.8*h1(floor(u.x*14.)+floor(t*4.)));
c=s>.62?mix(vT*1.5,vec3(1.5),v):s>.3?mix(vec3(.02),vT*1.8,v):mix(vec3(1.35),vT*.8,v);
vec2 d=fract(vAt.zy*8.+vAt.xx*8.);c*=.86+.14*step(.2,d.x)*step(.2,d.y);
vec2 e=min(u,1.-u)*vec2(vK.z,1.);c*=step(.02,min(e.x,e.y));gl_FragColor=vec4(haze(c),1.);}`,
      }),
    ),
  );

  /* ---- the name, hung across the street ---- */
  const nameGroup = new THREE.Group(),
    lamps = [];
  for (const ch of word) {
    const rings = LETTERS[ch].r
      .map((r) => Array.from({ length: r.length / 2 }, (_, i) => new THREE.Vector2(r[i * 2] * LETTERS[ch].w, 1 - r[i * 2 + 1])))
      .sort((a, b) => Math.abs(THREE.ShapeUtils.area(b)) - Math.abs(THREE.ShapeUtils.area(a)));
    const shape = new THREE.Shape(rings[0]);
    shape.holes = rings.slice(1).map((r) => new THREE.Path(r));
    const g = new THREE.ExtrudeGeometry(shape, { depth: 0.24, bevelEnabled: false });
    g.translate(-LETTERS[ch].w / 2, -0.5, 0);
    const on = { value: 1 };
    lamps.push(on);
    const m = new THREE.Mesh(
      g,
      mat(
        'uniform vec3 tone;uniform float on;void main(){vec3 c=vN.z>.5?mix(vec3(.05),vec3(1.25,1.2,1.16),on):tone*(.35+.9*on)*(.6+.4*abs(vN.y));gl_FragColor=vec4(haze(c),1.);}',
        { tone: { value: raw(LIGHT[0]) }, on },
      ),
    );
    m.w = LETTERS[ch].w;
    nameGroup.add(m);
  }
  scene.add(nameGroup);

  /* ---- a giant screen for each project ---- */
  let W = 1,
    H = 1,
    phone = false,
    dpr = 1;
  const boards = PROJECTS.map((project, n) => {
    const i = n + 1,
      side = i % 2 ? 1 : -1,
      group = new THREE.Group(),
      tone = raw(light(i));
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      mat(
        'uniform sampler2D map;void main(){vec2 d=fract(vUv*vec2(420.,240.));vec3 c=texture2D(map,vUv).rgb;c*=1.12*(.9+.1*step(.25,d.x)*step(.25,d.y));gl_FragColor=vec4(haze(c),1.);}',
        { map: { value: null } },
      ),
    );
    const inside = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      mat(
        'uniform vec3 tone;void main(){float g=smoothstep(-.5,.5,vUv.x);gl_FragColor=vec4(haze(tone*(.45+.9*g)),1.);}',
        { tone: { value: tone } },
        { side: THREE.BackSide },
      ),
    );
    const frame = new THREE.Group(),
      steel = mat('uniform vec3 tone;void main(){gl_FragColor=vec4(haze(tone*(.3+.5*abs(vN.y))),1.);}', { tone: { value: tone } });
    for (let k = 0; k < 4; k++) frame.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), steel));
    const model = new THREE.Mesh(
      standing(meshes[n]),
      new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        uniforms: { ...U, tone: { value: tone } },
        vertexShader:
          'attribute float tint;varying float vT;varying vec3 vAt,vN;void main(){vT=tint;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vAt=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
        fragmentShader: `${HAZE}uniform vec3 tone;varying float vT;varying vec3 vN;void main(){vec3 n=normalize(vN);float l=clamp(dot(n,normalize(vec3(-.3,.75,.6)))*.5+.5,0.,1.);l*=l;vec3 base=vT<.5?tone*1.5:vT<1.5?vec3(1.5):vT<2.5?vec3(.07):vec3(.75);vec3 c=base*(.12+1.05*l)+tone*(.35*max(0.,-n.y)+.22*(1.-l));gl_FragColor=vec4(haze(c),1.);}`,
      }),
    );
    const pivot = new THREE.Group().add(model);
    pivot.rotation.x = 0.35;
    group.add(inside, screen, frame, pivot);
    scene.add(group);
    return { i, side, group, screen, inside, frame, model, pivot, project, tex: null, at: new THREE.Vector3(side * 6.5, 13.5, -i * GAP - 30) };
  });
  function picture(b) {
    if (b.tex) return;
    const w = phone ? 900 : 1600,
      h = Math.round((w * b.h) / b.w),
      el = document.createElement('canvas');
    el.width = w;
    el.height = h;
    const c = el.getContext('2d'),
      p = b.project,
      m = w * 0.085;
    c.fillStyle = light(b.i);
    c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(0,0,0,.16)';
    for (let r = 5; r > 0; r -= 2)
      for (const q of [r, r - 1]) {
        c.fillStyle = q % 2 ? 'rgba(0,0,0,.13)' : light(b.i);
        c.beginPath();
        c.arc(w * (phone ? 0.5 : 0.7), h * 0.62, q * h * 0.14, 0, 7);
        c.fill();
      }
    c.fillStyle = '#fff';
    const parts = phone && p.name.length > 6 ? p.name.split(/ |(?<=[a-z])(?=[A-Z])/) : [p.name];
    parts.forEach((s, n) => set(c, any, s.toUpperCase(), m, h * 0.07 + n * h * 0.165, w - m * 2, phone ? h * 0.15 : h * 0.36, { stretch: true }));
    c.fillStyle = '#0a0a0c';
    set(c, wide, p.figure, m, h * (phone ? 0.86 : 0.76), w * (phone ? 0.6 : 0.4), h * (phone ? 0.1 : 0.17));
    b.tex = new THREE.CanvasTexture(el);
    b.tex.anisotropy = 8;
    b.tex.colorSpace = THREE.SRGBColorSpace;
    b.screen.material.uniforms.map.value = b.tex;
  }

  /* ---- the wet road, and traffic ---- */
  const wet = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(90, 900).rotateX(-Math.PI / 2).translate(0, 0, -380),
    mat(
      `uniform sampler2D wet;uniform vec2 res;float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 s=gl_FragCoord.xy/res;float a=n2(vAt.xz*.35)*.6+n2(vAt.xz*1.3)*.4,pool=smoothstep(.42,.6,a);vec2 r=(vec2(n2(vAt.xz*vec2(9.,3.)),n2(vAt.zx*vec2(7.,4.)))-.5)*mix(.03,.006,pool);
vec3 c=vec3(0.);for(int i=0;i<5;i++)c+=textureLod(wet,s+r+vec2(0.,(float(i)-2.)*mix(.014,.002,pool)),mix(3.,.6,pool)).rgb*.2;
float side=smoothstep(9.,9.3,abs(vAt.x));c*=mix(.62,1.,pool)*(1.-side*.35);
float dash=step(abs(vAt.x),.16)*step(.5,fract(vAt.z*.09));vec3 base=vec3(.006)+dash*vec3(.16);gl_FragColor=vec4(base+c,1.);}`,
      { wet: { value: wet.texture } },
    ),
  );
  scene.add(road);
  const cars = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.07, 1), mat('void main(){gl_FragColor=vec4(haze(vec3(2.6,.12,.1)),1.);}'), 60),
    heads = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.07, 1), mat('void main(){gl_FragColor=vec4(haze(vec3(2.4,2.2,1.9)),1.);}'), 60),
    M = new THREE.Matrix4();
  cars.frustumCulled = heads.frustumCulled = false;
  scene.add(cars, heads);

  /* ---- light spilling off bright things ---- */
  const full = new THREE.WebGLRenderTarget(4, 4, {
    type: THREE.HalfFloatType,
    samples: 4,
    resolveDepthBuffer: false,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
  });
  const quad = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      depthTest: false,
      uniforms: { map: { value: full.texture }, asp: { value: 1 }, time: U.time },
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `varying vec2 vUv;uniform sampler2D map;uniform float asp,time;void main(){vec3 c=texture2D(map,vUv).rgb,s=vec3(0.);for(int l=0;l<5;l++){float L=float(l)+2.,p=exp2(L)*.0007;for(int i=0;i<4;i++){float a=float(i)*1.5708+L*.6;s+=max(vec3(0.),min(textureLod(map,vUv+vec2(cos(a)/asp,sin(a))*p,L).rgb,vec3(4.))-.35)*.25*(1.-float(l)*.1);}}c+=s*.13;c=1.-exp(-c*1.25);c=mix(vec3(dot(c,vec3(.3,.6,.1))),c,1.18);gl_FragColor=vec4(max(c,0.),1.);
#include <colorspace_fragment>
gl_FragColor.rgb+=(fract(sin(dot(vUv,vec2(12.9,78.2))+time)*43758.5)-.5)*.018;
}`,
    }),
  );
  quad.frustumCulled = false;
  const last = new THREE.Scene().add(quad),
    flat = new THREE.Camera(),
    A = new THREE.Vector3(),
    B = new THREE.Vector3(),
    la = new THREE.Vector3(),
    lb = new THREE.Vector3(),
    mid = new THREE.Vector3();
  scene.background = new THREE.Color();
  /** Where the camera stops for i, and what it looks at. */
  function stop(i, eye, look) {
    if (!i) {
      eye.set(0, 2.1, 22);
      look.set(0, phone ? 7.5 : gaze, 0);
      return;
    }
    const b = boards[i - 1],
      far = Math.max(
        b.w / (2 * Math.tan((cam.fov * Math.PI) / 360) * cam.aspect * (phone ? 0.92 : 0.78)),
        b.h / (2 * Math.tan((cam.fov * Math.PI) / 360) * 0.72),
      ),
      turn = -b.side * 0.3;
    eye.set(b.at.x + Math.sin(turn) * far, 2.6, b.at.z + Math.cos(turn) * far);
    eye.x = clamp(eye.x, -8.5, 8.5);
    look.copy(b.at);
    look.y -= phone ? 3.6 : 1.8;
  }
  let at = null,
    gaze = 7.6, // how high you look on the cover
    spin = 0,
    push = 0,
    grip = 9;
  return {
    canvas: gl.domElement,
    fonts: ['900 50px "Anybody Variable"', '900 expanded 50px "Anybody Variable"'],
    /** Dragging a screen turns the model that climbs out of it. */
    drag(dx) {
      push = dx * 0.012;
      spin += push;
      grip = 0;
    },
    resize(v) {
      ({ W, H, phone } = v);
      dpr = v.dpr;
      gl.setPixelRatio(dpr);
      gl.setSize(W, H, false);
      const w = Math.round(W * dpr),
        h = Math.round(H * dpr);
      full.setSize(w, h);
      wet.setSize(w >> 1, h >> 1);
      U.res.value.set(w, h);
      quad.material.uniforms.asp.value = cam.aspect = W / H;
      cam.fov = phone ? 68 : 52;
      cam.updateProjectionMatrix();
      for (const b of boards) {
        b.w = phone ? 11 : 21;
        b.h = phone ? 16 : 11.8;
        b.tex?.dispose();
        b.tex = null;
        const deep = 0.7;
        b.at.x = b.side * (phone ? 3 : 4.5);
        b.at.y = phone ? 13.5 : 12.2;
        b.group.position.copy(b.at);
        b.group.rotation.y = -b.side * 0.3;
        b.screen.scale.set(b.w, b.h, 1);
        b.screen.position.z = -deep + 0.02;
        b.inside.scale.set(b.w, b.h, deep);
        b.inside.position.z = -deep / 2;
        [
          [0, b.h / 2, b.w + 0.8, 0.4],
          [0, -b.h / 2, b.w + 0.8, 0.4],
          [-b.w / 2, 0, 0.4, b.h],
          [b.w / 2, 0, 0.4, b.h],
        ].forEach(([x, y, sx, sy], k) => {
          const f = b.frame.children[k];
          f.position.set(x, y, -deep / 2);
          f.scale.set(sx, sy, deep + 0.6);
        });
        const s = (phone ? 4.5 : 5.1) / Math.max(1, b.model.geometry.height * 0.85);
        b.model.scale.setScalar(s);
        b.model.position.y = -(b.model.geometry.height * s) / 2;
        b.pivot.position.set(phone ? 0 : b.w * 0.24, phone ? -1.7 : -3, 0.6);
      }
      // seven letters in one line, or VID over YUTH on a phone
      const all = nameGroup.children,
        line = (l, y, z, span, h) => {
          const g = 0.06,
            sum = l.reduce((n, m) => n + m.w + g, -g),
            s = span / sum;
          let x = -span / 2;
          for (const m of l) {
            m.scale.set(s, h, 5);
            m.position.set(x + (m.w * s) / 2, y, z);
            x += (m.w + g) * s;
          }
        };
      if (phone) {
        line(all.slice(0, 3), 14.4, 0, 12.4, 6.2);
        line(all.slice(3), 7.6, 0, 12.4, 6.2);
      } else {
        // the name is as wide as the screen, and hangs a little above its middle, whatever the shape of the screen
        const tan = Math.tan((cam.fov * Math.PI) / 360),
          away = 21.6 / (2 * tan * cam.aspect * 0.87);
        line(all, 6.35, 22 - away, 21.6, Math.min(5.2, 0.4 * 2 * away * tan));
        gaze = 2.1 + 22 * Math.tan(Math.atan((6.35 - 2.1) / away) - Math.atan(0.12 * tan));
      }
    },
    frame({ p: goal, dt, mouse, t, age }) {
      // you drive there, unless it is far away
      at = still || at === null || Math.abs(goal - at) > 1.6 ? goal : at + (goal - at) * (1 - Math.exp(-dt * 6));
      if (Math.abs(goal - at) < 0.0004) at = goal;
      const p = at;
      this.at = p;
      if ((grip += dt) > 0.05) {
        spin += push;
        push *= Math.exp(-dt * 3);
        if (Math.abs(p - Math.round(p)) > 0.4) spin = push = 0;
      }
      const i = Math.min(N, Math.floor(p)),
        k = p - i,
        live = still ? 0 : 1;
      stop(i, A, la);
      stop(Math.min(N, i + 1), B, lb);
      cam.position.lerpVectors(A, B, k);
      const swing = Math.sin(k * Math.PI);
      cam.position.x *= 1 - swing * 0.75;
      cam.position.y += swing * 1.6;
      // between stops you look down the street rather than from sign to sign
      mid.copy(cam.position).add(la.set(0, 2.5, -40));
      stop(i, A, la);
      look: {
        const q = clamp(k * 2.2),
          r = clamp((k - 0.45) * 1.85),
          s = (x) => x * x * (3 - 2 * x);
        la.lerp(mid, s(q)).lerp(lb, s(r));
      }
      const fall = age < 1.8 ? (1 - clamp(age / 1.8)) ** 4 : 0;
      cam.position.z += fall * 26;
      cam.position.y += fall * 5;
      cam.position.x += mouse.x * 0.9 * live;
      cam.position.y = Math.max(1.2, cam.position.y - mouse.y * 0.5 * live);
      cam.lookAt(la);
      cam.rotateZ(-mouse.x * 0.012 * live + swing * 0.02 * (i % 2 ? 1 : -1));
      cam.updateMatrixWorld();
      U.time.value = t;
      U.fog.value.copy(raw(light(i))).lerp(raw(light(Math.min(N, i + 1))), k);
      scene.background.copy(U.fog.value).multiplyScalar(0.1);
      lamps.forEach((l, n) => {
        const a = age - 0.25 - n * 0.09;
        l.value = a < 0 ? 0 : a < 0.35 ? (hash(Math.floor(a * 40) + n) > 0.45 ? 1 : 0.1) : 1;
      });
      nameGroup.visible = p < 1.2;
      for (const b of boards) {
        b.group.visible = Math.abs(b.i - p) < 2.6 || (b.i > p && b.i - p < 4);
        if (b.group.visible) {
          picture(b);
          b.model.rotation.y = 0.6 + (b.i - p) * 1.6 + Math.sin(t * 0.4) * 0.3 * live + (Math.abs(b.i - p) < 0.5 ? spin : 0);
        }
      }
      for (let n = 0; n < 60; n++) {
        const lane = hash(n) > 0.5 ? 6.4 : 3.1,
          v = 16 + hash(n + 4) * 12,
          len = 1.6 + hash(n + 8) * 3,
          span = 300,
          q = (hash(n + 2) * span + t * v * live) % span;
        for (const [m, s, z] of [
          [cars, 1, -q + 30],
          [heads, -1, q - span + 40],
        ]) {
          M.makeScale(0.16, 1, len);
          M.setPosition(s * lane + (n % 2 ? 0.75 : -0.75), 0.75, z + cam.position.z - 20);
          m.setMatrixAt(n, M);
        }
      }
      cars.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = true;
      // the same street upside down, for the road to reflect
      mirror.projectionMatrix.copy(cam.projectionMatrix);
      mirror.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
      mirror.matrixAutoUpdate = mirror.matrixWorldAutoUpdate = false;
      mirror.matrixWorld.makeScale(1, -1, 1).multiply(cam.matrixWorld);
      mirror.matrixWorldInverse.copy(mirror.matrixWorld).invert();
      road.visible = false;
      gl.setRenderTarget(wet);
      gl.render(scene, mirror);
      road.visible = true;
      gl.setRenderTarget(full);
      gl.render(scene, cam);
      gl.setRenderTarget(null);
      gl.render(last, flat);
    },
    refresh() {
      write();
      names.needsUpdate = true;
      for (const b of boards) {
        b.tex?.dispose();
        b.tex = null;
      }
    },
    destroy() {
      boards.forEach((b) => b.tex?.dispose());
      full.dispose();
      wet.dispose();
      gl.dispose();
      gl.forceContextLoss();
    },
  };
}
