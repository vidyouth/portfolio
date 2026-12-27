// The night side of a planet behind every page, with the sun coming up. It sinks away as you leave the cover, so that words can be read.
import * as THREE from 'three';
import { isModest, sharpness } from '../site/pace.js';
import { NOISE, clamp } from './kit';

// Everything here is measured in screen heights, from the middle of the screen.
/** The planet's middle and size. It is smaller on a phone. */
export const globe = (wide) => (wide ? { x: 0.12, y: -1.92, r: 1.75 } : { x: 0.05, y: -1.22, r: 1.05 });
const touch = matchMedia('(pointer: coarse)').matches;
const ease = (x) => ((x = clamp(x)), x * x * (3 - 2 * x));
let aside = 0; // beside the projects the sun stands further to the right, clear of the words
/** Where the sun stands `age` seconds after it starts to rise. */
export function sunAt(age, wide) {
  const a = 2.45 + (1.76 - 2.45) * ease((age - 0.1) / 2.5) - aside * (wide ? 0.16 : 0.5),
    { x, y, r } = globe(wide);
  return [x + Math.cos(a) * r, y + Math.sin(a) * r];
}
const PAIR = 'vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}';
// The lights of the towns and the clouds are most of the work and hardly move. They are drawn into a picture of their own,
// which is only made new while the page rests, so that a scrolling page has little to draw.
const ground = `${NOISE}
${PAIR}
varying vec2 vUv;uniform float asp,time;uniform vec3 globe;
void main(){float R=globe.z;vec2 p=(vUv-.5)*vec2(asp,1.)-globe.xy;float r=min(length(p),R);
 vec3 n=vec3(p,sqrt(R*R-r*r))/R;vec2 q=vec2(atan(n.x,n.z),n.y)*vec2(5.5,8.)+vec2(time*.012,0.);
 float land=smoothstep(.47,.56,fbm(q*.62+3.));float cl=fbm(q*1.6+vec2(time*.01,fbm(q*2.3)*1.3));cl=smoothstep(.45,.78,cl);
 vec2 i=floor(q*24.),f=fract(q*24.)-.5;float town=pow(fbm(q*2.1+11.),3.)*5.;float lights=step(.62,h21(i))*smoothstep(.38,.02,length(f-(h22(i)-.5)*.5))*town*land;
 gl_FragColor=vec4(sqrt(min(1.,lights*.4)),cl,0.,1.);}`;
const shader = `${NOISE}
${PAIR}
uniform sampler2D ground;
varying vec2 vUv;uniform float asp,time,low,dim;uniform vec2 sun;uniform vec3 globe;
void main(){vec3 c;float R=globe.z;vec2 p=(vUv-.5)*vec2(asp,1.)-globe.xy+vec2(0.,low);float r=length(p),h=r-R;vec2 S=sun-globe.xy;float near=length(p-S);
 vec2 g=(vUv-.5)*vec2(asp,1.)*340.;float s=h21(floor(g));vec2 q0=fract(g)-.5;c=vec3(.6,.72,1.)*step(.9975,s)*(.25+fract(s*577.)*.8)*smoothstep(.62,.30,length(q0))*smoothstep(0.,.05,h);
 float day=exp(-near*1.25)*1.6+.10;
 // the thin line of air
 c+=vec3(.10,.36,1.)*exp(-max(0.,h)*26.)*step(0.,h)*day*1.05+vec3(.55,.80,1.)*exp(-abs(h)*190.)*day*1.1;
 if(h<0.){float z=sqrt(max(0.,R*R-r*r));vec3 n=vec3(p,z)/R;vec2 made=texture2D(ground,vUv+vec2(0.,low)).rg;float lights=made.r*made.r*2.5,cl=made.g;
  float edge=pow(1.-n.z,3.);
  c=vec3(.0015,.004,.012)+vec3(.006,.016,.042)*cl+vec3(1.,.62,.26)*lights*(1.-cl*.85)*.95*smoothstep(.0,.35,n.z);
  c+=vec3(.05,.20,.62)*edge*day*.55+vec3(.75,.42,.26)*cl*exp(-near*4.2)*.55;
  // storms down below, seen from above
  for(int k=0;k<4;k++){float t=time*.33+float(k)*.27,b=floor(t);vec2 w=(h22(vec2(b,float(k)))-.5)*vec2(asp*.95,.34)+vec2(-globe.x,R-.2);float e=exp(-fract(t)*7.)*(1.+.5*sin(fract(t)*60.)*exp(-fract(t)*18.));c+=vec3(.55,.68,1.)*exp(-length((p-w)*vec2(1.,1.7))*17.)*e*(.12+cl)*1.5;}
 }
 // sunrise
 c+=vec3(1.,.95,.88)*(exp(-near*30.)*4.5+exp(-near*8.)*.55)*smoothstep(-.075,.012,h+.02)+vec3(1.,.55,.25)*exp(-near*4.)*.13;c+=vec3(1.,.8,.6)*exp(-abs(p.y-S.y)*210.)*exp(-near*2.6)*.4;
 c=mix(c,vec3(.0035,.006,.016),dim);gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 gl_FragColor.rgb+=(h21(vUv*913.)-.5)*.008;}`;

/** `struck` when it has just been chosen, so that the sun rises. Returns { draw(now, depth), stop } or null. `depth` is 0 where the planet is the picture, and 1 behind text; `away` is 1 when you have left the cover. */
export function mountPlanet({ calm, struck }) {
  let gl;
  try {
    gl = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'low-power' });
  } catch {
    return null; // the stylesheet has a plain sky
  }
  const c = gl.domElement;
  c.className = 'sky';
  c.setAttribute('aria-hidden', 'true');
  document.body.append(c);
  const u = {
      asp: { value: 1 },
      time: { value: 3 },
      low: { value: 0 },
      dim: { value: 0 },
      sun: { value: new THREE.Vector2() },
      globe: { value: new THREE.Vector3() },
      ground: { value: null },
    },
    vertexShader = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
    still = { asp: u.asp, globe: u.globe, time: { value: 3 } },
    drawn = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false }),
    below = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({ depthTest: false, uniforms: still, vertexShader, fragmentShader: ground }),
    ),
    quad = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        depthTest: false,
        uniforms: u,
        vertexShader,
        fragmentShader: shader,
      }),
    ),
    scene = new THREE.Scene().add(quad),
    under = new THREE.Scene().add(below),
    camera = new THREE.Camera();
  quad.frustumCulled = below.frustumCulled = false;
  u.ground.value = drawn.texture;
  let since = struck && !calm ? null : -99,
    last = -9,
    made = -9, // when the ground was drawn
    at = 0,
    rested = 0, // the page has stood still since then
    key = '',
    down = null;
  return {
    /** Seconds since the sun started to rise. */
    set age(s) {
      since = performance.now() / 1000 - s;
    },
    /** `always` draws even if nothing has changed. */
    draw(now, depth, away, always) {
      since ??= now;
      if (scrollY !== at) rested = now;
      at = scrollY;
      const w = c.clientWidth,
        h = c.clientHeight,
        goal = ease(depth / 0.9);
      if (!w || !h) return;
      down = down === null || calm ? goal : down + (goal - down) * 0.12;
      if (Math.abs(goal - down) < 0.002) down = goal;
      aside = calm || Math.abs(away - aside) < 0.004 ? away : aside + (away - aside) * 0.07;
      const dots = sharpness(touch ? 1.1 : 1, isModest() ? 1 : 1.25),
        now_ = `${w},${h},${dots},${down},${aside}`,
        moving = now - rested < 0.2,
        rest = calm || (moving && down === 1) ? 1e9 : down < 1 ? 1 / 40 : 0.5; // clouds are slow: no need to draw them each time
      if (!always && now_ === key && now - last < rest) return;
      if (key.split(',', 3).join() !== `${w},${h},${dots}`) {
        gl.setPixelRatio(dots);
        gl.setSize(w, h, false);
        drawn.setSize(c.width, c.height);
        made = -9;
      }
      key = now_;
      last = now;
      u.asp.value = w / h;
      u.time.value = calm ? 3 : now;
      const wide = w / h > 0.95,
        g = globe(wide);
      u.sun.value.set(...sunAt(now - since, wide));
      u.globe.value.set(g.x, g.y, g.r);
      u.low.value = down * 0.42;
      u.dim.value = down * 0.35;
      if (made < 0 || (!calm && !moving && now - made > 1 / 15)) {
        if (!calm && made > 0) still.time.value += Math.min(now - made, 0.5); // the clouds never jump
        made = now;
        gl.setRenderTarget(drawn);
        gl.render(under, camera);
        gl.setRenderTarget(null);
      }
      gl.render(scene, camera);
    },
    stop() {
      c.remove();
      for (const m of [quad, below]) {
        m.geometry.dispose();
        m.material.dispose();
      }
      drawn.dispose();
      gl.dispose();
      gl.forceContextLoss();
    },
  };
}
