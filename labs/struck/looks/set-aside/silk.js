// Silk: a sheet of satin falls over the whole page and is pulled tight, until the building and the name press through.
import * as THREE from 'three';
import { IN, NOISE3, PASS, backdrop, beside, free, mat, phone } from '../common';
export default function silk() {
  const scene = new THREE.Scene(), under = new THREE.WebGLRenderTarget(1024, 1024, { type: THREE.HalfFloatType });
  const soft = [512, 512, 256, 256, 128, 128].map((n) => new THREE.WebGLRenderTarget(n, n, { type: THREE.HalfFloatType, depthBuffer: false }));
  // cloth can't follow a sharp corner, so what is underneath is blurred three times, each softer than the last
  const blur = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null }, d: { value: new THREE.Vector2() } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 v;uniform sampler2D t;uniform vec2 d;void main(){float s=0.,w=0.;for(int i=-8;i<9;i++){float x=float(i),k=exp(-x*x*.045);s+=texture2D(t,v+d*x).x*k;w+=k;}gl_FragColor=vec4(s/w,0.,0.,1.);}' }));
  blur.frustumCulled = false; const blurScene = new THREE.Scene().add(blur), blurCam = new THREE.Camera();
  scene.background = null;
  const floor = new THREE.Color().setRGB(0.3, 0, 0);
  const lift = mat(PASS, `${IN}void main(){gl_FragColor=vec4(.52+vW.z*.17+clamp(vN.z,0.,1.)*.05,1.,0.,1.);}`, {}, { side: THREE.DoubleSide });
  const cloth = backdrop(`
 float tight=smoothstep(.0,1.7,age)*(1.-.07*sin(age*7.)*exp(-age*1.1));
 vec2 E=vec2(1./res.y*2.4,0.);vec2 P=uv*vec2(asp,1.);
 #define T(u,l) cubic(l,(u)/vec2(asp,1.))
 #define FOLD(p) fold(p,tight)
 #define H(p) ((T(p,soft0)*.34+T(p,soft1)*.44+T(p,soft2)*.22)*tight*.5+FOLD(p))
 float h0=H(P),hx=H(P+E.xy),hy=H(P+E.yx);
 vec3 n=normalize(vec3(-(hx-h0)/E.x,-(hy-h0)/E.x,1.35));
 // fine threads
 n.xy+=(h21(floor(uv*res))-.5)*.012;n=normalize(n);
 vec3 l1=normalize(vec3(-.65+mouse.x*.05,.75+mouse.y*.04,.62)),l2=normalize(vec3(.85,-.15,.45)),v=vec3(0.,0.,1.);
 float d=max(0.,dot(n,l1)),s=pow(max(0.,dot(n,normalize(l1+v))),26.),s2=pow(max(0.,dot(n,normalize(l2+v))),12.),rim=pow(1.-n.z,1.6);
 vec3 deep=vec3(.004,.012,.17),mid=vec3(.012,.07,.72);
 c=mix(deep,mid,smoothstep(.12,.95,d));c+=vec3(.42,.6,1.)*s*.95+vec3(.10,.2,.95)*s2*.45+vec3(.03,.10,.6)*rim*.55;
 float ao=clamp((T(P,soft2)-T(P,soft0))*2.6*tight,0.,.7);c*=1.-ao;
 c*=1.08-.5*length(uv-.5);`, Object.fromEntries([0, 1, 2].map((i) => ['soft' + i, { value: soft[i * 2 + 1].texture, type: 'sampler2D' }])));
  cloth.material.fragmentShader = cloth.material.fragmentShader.replace('void main()', `
uniform vec3 hit;
float cubic(sampler2D t,vec2 u){vec2 n=vec2(textureSize(t,0)),p=u*n-.5,f=fract(p);p-=f;vec2 f2=f*f,f3=f2*f,w0=(1.-3.*f+3.*f2-f3)/6.,w1=(4.-6.*f2+3.*f3)/6.,w3=f3/6.,w2=1.-w0-w1-w3,a=w0+w1,b=w2+w3,A=(p-.5+w1/a)/n,B=(p+1.5+w3/b)/n;return a.y*(a.x*texture2D(t,A).x+b.x*texture2D(t,vec2(B.x,A.y)).x)+b.y*(a.x*texture2D(t,vec2(A.x,B.y)).x+b.x*texture2D(t,B).x);}
float fold(vec2 p,float tight){
 vec2 q=p*1.15;q+=vec2(fbm(q*.9+time*.035),fbm(q*.9+7.-time*.03))*.95;
 float big=sin(q.x*4.2+q.y*6.1+time*.16)*.5+.5;big=pow(big,2.);float small=pow(.5+.5*sin(q.x*10.5-q.y*7.+fbm(q*2.)*4.),3.);
 float f=big*.15+small*.03;
 // the pull: slack and stormy at first, then nearly still
 f*=mix(2.3,.72,tight);
 vec2 m=p-(mouse.xy/6.3+vec2(res.x/res.y,1.)*.5);float r=length(m);f+=exp(-r*r*26.)*.075+sin(r*34.-time*5.)*exp(-r*7.)*.007;
 vec2 c=p-(hit.xy/6.3+vec2(res.x/res.y,1.)*.5);float R=length(c)-age*.95;f+=.12*exp(-R*R*42.)*exp(-age*1.);
 return f;}
void main()`);
  scene.add(cloth);
  return {
    scene, camera: { fov: 24 }, letterShape: { depth: 0.34, bevel: 0.05 },
    dress(geo) { const m = free(new THREE.Mesh(geo, lift)); m.layers.set(1); return m; },
    before(gl, camera) { camera.layers.set(1); scene.background = floor; gl.setRenderTarget(under); gl.render(scene, camera); camera.layers.set(0); scene.background = null; const u = blur.material.uniforms; let from = under; soft.forEach((to, i) => { u.t.value = from.texture; const r = [0.0014, 0.0038, 0.0095][i >> 1]; u.d.value.set(i % 2 ? 0 : r * 0.63, i % 2 ? r : 0); gl.setRenderTarget(to); gl.render(blurScene, blurCam); from = to; }); },
    poses(o) {
      if (!o.wide) { const p = phone(o, 0.22); p.tower.s = 0.55; return p; }
      const { W, V, rows } = o;
      return { letters: rows.two(V * 0.33).map(([x, y, s]) => ({ p: [x + 0.1, y + V * 0.02, 0], r: [0, 0, 0], s })), tower: { p: [W * 0.33, V * 0.06, 0], r: [0.42, 0.785, 0], s: 0.92, spin: 0.22 }, model: beside(W, 0.22, 2.1) };
    },
  };
}
