// The night side of a planet behind every page, with the sun coming up. It sinks away as you leave the cover, so that words can be read.
import * as THREE from 'three';
import { NOISE, clamp } from './kit';

const R = 3; // everything here is measured in screen heights, from the middle of the screen
const TOP = -0.12; // where the horizon is on the cover
const ease = (x) => ((x = clamp(x)), x * x * (3 - 2 * x));
/** Where the sun stands `age` seconds after the strike. */
export function sunAt(age) {
  const a = 2.02 + (1.655 - 2.02) * ease((age - 0.1) / 2.5);
  return [Math.cos(a) * R, TOP - R + Math.sin(a) * R];
}
const shader = `${NOISE}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}
varying vec2 vUv;uniform float asp,time,low,dim,px;uniform vec2 sun;const float R=${R.toFixed(1)};
void main(){vec3 c;vec2 p=(vUv-.5)*vec2(asp,1.)-vec2(0.,${TOP.toFixed(2)}-R-low);float r=length(p),h=r-R;vec2 S=sun-vec2(0.,${TOP.toFixed(2)}-R);float near=length(p-S);
 vec2 g=(vUv-.5)*vec2(asp,1.)*340.;float s=h21(floor(g));vec2 q0=fract(g)-.5;c=vec3(.6,.72,1.)*step(.9975,s)*(.25+fract(s*577.)*.8)*smoothstep(.45,.15,length(q0))*smoothstep(0.,.05,h);
 float day=exp(-near*1.25)*1.6+.10;
 // the thin line of air
 c+=vec3(.10,.36,1.)*exp(-max(0.,h)*26.)*step(0.,h)*day*1.05+vec3(.55,.80,1.)*exp(-abs(h)*190.)*day*1.1;
 if(h<0.){float z=sqrt(max(0.,R*R-r*r));vec3 n=vec3(p,z)/R;vec2 q=vec2(atan(n.x,n.z),n.y)*vec2(5.5,8.)*1.55+vec2(time*.012,0.);
  float land=smoothstep(.47,.56,fbm(q*.62+3.));float cl=fbm(q*1.6+vec2(time*.01,fbm(q*2.3)*1.3));cl=smoothstep(.45,.78,cl);
  vec2 i=floor(q*24.),f=fract(q*24.)-.5;float town=pow(fbm(q*2.1+11.),3.)*5.;float lights=step(.62,h21(i))*smoothstep(.38,.02,length(f-(h22(i)-.5)*.5))*town*land;
  float edge=pow(1.-n.z,3.);
  c=vec3(.0015,.004,.012)+vec3(.006,.016,.042)*cl+vec3(1.,.62,.26)*lights*(1.-cl*.85)*.7*smoothstep(.0,.35,n.z);
  c+=vec3(.05,.20,.62)*edge*day*.55+vec3(.75,.42,.26)*cl*exp(-near*4.2)*.55;
  // storms down below, seen from above
  for(int k=0;k<4;k++){float t=time*.33+float(k)*.27,b=floor(t);vec2 w=(h22(vec2(b,float(k)))-.5)*vec2(asp*.95,.3)+vec2(0.,R-.2);float e=exp(-fract(t)*7.)*(1.+.5*sin(fract(t)*60.)*exp(-fract(t)*18.));c+=vec3(.55,.68,1.)*exp(-length((p-w)*vec2(1.,1.7))*17.)*e*(.12+cl)*1.1;}
 }
 // sunrise
 c+=vec3(1.,.95,.88)*(exp(-near*30.)*4.5+exp(-near*8.)*.55)*smoothstep(-.075,.012,h+.02)+vec3(1.,.55,.25)*exp(-near*4.)*.13;c+=vec3(1.,.8,.6)*exp(-abs(p.y-S.y)*210.)*exp(-near*2.6)*.4;
 c=mix(c,vec3(.0035,.006,.016),dim);gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 gl_FragColor.rgb+=(h21(vUv*913.)-.5)*.008;}`;

/** `struck` when it comes with a strike, so that the sun rises. Returns { draw(now, depth), stop } or null. `depth` is how far down the page you are, in screens. */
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
  const u = { asp: { value: 1 }, time: { value: 3 }, low: { value: 0 }, dim: { value: 0 }, sun: { value: new THREE.Vector2() } },
    quad = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        depthTest: false,
        uniforms: u,
        vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader: shader,
      }),
    ),
    scene = new THREE.Scene().add(quad),
    camera = new THREE.Camera();
  quad.frustumCulled = false;
  let since = struck && !calm ? null : -99,
    last = -9,
    key = '',
    down = null;
  return {
    draw(now, depth) {
      since ??= now;
      const w = c.clientWidth,
        h = c.clientHeight,
        goal = ease(depth / 0.9);
      if (!w || !h) return;
      down = down === null || calm ? goal : down + (goal - down) * 0.12;
      if (Math.abs(goal - down) < 0.002) down = goal;
      const now_ = `${w},${h},${down}`,
        rest = calm ? 1e9 : down < 1 ? 1 / 40 : 0.5; // clouds are slow: no need to draw them each time
      if (now_ === key && now - last < rest) return;
      if (key.split(',', 2).join() !== `${w},${h}`) {
        gl.setPixelRatio(Math.min(devicePixelRatio, 1.25));
        gl.setSize(w, h, false);
      }
      key = now_;
      last = now;
      u.asp.value = w / h;
      u.time.value = calm ? 3 : now;
      const [x, y] = sunAt(now - since);
      u.sun.value.set(x, y);
      u.low.value = down * 0.42;
      u.dim.value = down * 0.35;
      gl.render(scene, camera);
    },
    stop() {
      c.remove();
      quad.geometry.dispose();
      quad.material.dispose();
      gl.dispose();
      gl.forceContextLoss();
    },
  };
}
