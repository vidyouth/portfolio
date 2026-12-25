// Eclipse: the sun fills the sky, then something slides across it. Everything you built stands in front of the ring.
import * as THREE from 'three';
import { GLOW, IN, PASS, backdrop, beside, free, mat, phone } from './common';
export default function eclipse() {
  const scene = new THREE.Scene(), seen = new THREE.WebGLRenderTarget(640, 400, { type: THREE.HalfFloatType }), sun = { value: new THREE.Vector3(0.5, 0.55, 0.3), type: 'vec3' };
  const back = backdrop(`
 vec2 p=(uv-sun.xy)*vec2(asp,1.);float r=length(p),a=atan(p.y,p.x),R=sun.z;
 float cover=smoothstep(.1,2.,age);vec2 moon=p-vec2(1.,.35)*(1.-cover)*(1.-cover)*R*2.6;float m=length(moon);
 float ray=fbm(vec2(a*3.+sin(a*2.)*.5,r*1.4-time*.05))*.6+fbm(vec2(a*9.,r*2.-time*.08))*.4;
 float out_=max(0.,r-R*.97)*.315/R;float halo=exp(-out_*7./(.35+ray*1.5));float tight=exp(-out_*30.);
 c=vec3(1.,.27,.05)*halo*.36*smoothstep(0.,.02,out_)+vec3(1.,.62,.3)*tight*1.7;
 float disc=smoothstep(R+.004,R-.004,r);c=mix(c,vec3(2.6,1.75,1.05),disc);
 float shade=smoothstep(R*1.004+.004,R*1.004-.004,m);c*=1.-shade*.997;
 // the last bead of light
 vec2 b=p-R*vec2(-.80,.60);float bead=exp(-length(b)*30.)*4.+exp(-length(b)*7.)*.55;c+=vec3(1.,.8,.6)*bead*smoothstep(.8,1.8,age)*(.85+.15*sin(time*.9));
 c+=vec3(.022,.004,.002)*(1.-uv.y)+vec3(.010,.003,.004);`, { sun });
  scene.add(back);
  const dark = mat(PASS, `${IN}uniform float time,age;uniform vec3 sunW,mouse;void main(){vec3 v=normalize(cameraPosition-vW),n=normalize(vN);if(dot(n,v)<0.)n=-n;vec3 l=normalize(sunW-vW);float back=max(0.,dot(n,l));float f=1.-max(dot(n,v),0.);
 vec3 c=vec3(.0035,.0022,.003)+vec3(1.,.33,.08)*pow(back,1.3)*(.018+1.3*pow(f,2.4));
 vec3 r=reflect(-v,n);c+=vec3(1.,.42,.14)*pow(max(0.,dot(r,l)),14.)*.6;
 vec2 d=vW.xy-mouse.xy;c+=vec3(1.,.3,.08)*exp(-dot(d,d)*1.3)*(.03+.35*f*f);gl_FragColor=vec4(c,1.);}`, { sunW: { value: new THREE.Vector3(0, 0.4, -5) } }, { side: THREE.DoubleSide });
  const rays = free(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat('varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', 'varying vec2 vUv;uniform sampler2D seen;uniform vec3 sun;uniform vec2 res;uniform float age;void main(){vec2 d=(sun.xy-vUv)/26.;vec2 u=vUv+d*h21(gl_FragCoord.xy);vec3 s=vec3(0.);float w=1.;for(int i=0;i<24;i++){u+=d;s+=max(vec3(0.),texture2D(seen,u).rgb-.12)*w;w*=.955;}gl_FragColor=vec4(s*.012*vec3(1.,.72,.5),1.);}', { seen: { value: seen.texture }, sun }, { ...GLOW, depthTest: false })), 20);
  scene.add(rays);
  let W = 11;
  return {
    scene, bloom: 0.35, camera: { fov: 26 }, letterShape: { depth: 0.3, bevel: 0.03 },
    dress: (geo) => free(new THREE.Mesh(geo, dark)),
    update({ s, W: w }) { W = w; const wide = W > 6, x = wide ? s * 0.2 : 0, y = wide ? 0.09 - s * 0.05 : -0.05 + s * 0.2; sun.value.set(0.5 + x, 0.5 + y, wide ? 0.315 : 0.16); dark.uniforms.sunW.value.set(x * W, y * 6.3, -4); },
    before(gl, camera) { rays.visible = false; gl.setRenderTarget(seen); gl.render(scene, camera); rays.visible = true; },
    poses(o) {
      if (!o.wide) { const p = phone(o, 0.25); p.tower.p[1] = -0.3; p.letters.forEach((l) => (l.p[1] -= 0.1)); return p; }
      const { V, rows } = o, r = rows.one(o.W * 0.94, V * 0.5, 0.98);
      return { letters: r.map(([x, s]) => ({ p: [x, -V * 0.325, 0.3], r: [-0.1, 0, 0], s: s * 0.98 })), tower: { p: [0, V * 0.105, -0.3], r: [0.3, 0.785, 0], s: 1.0, spin: 0.22 }, model: beside(o.W, 0.22, 1.7) };
    },
  };
}
