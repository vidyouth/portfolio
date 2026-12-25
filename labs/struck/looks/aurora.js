// Aurora: the storm hits the top of the sky. Curtains of light hang over black ice, and everything on it is a dark mirror.
import * as THREE from 'three';
import cinzel from '../data/cinzel.json';
import { IN, PASS, free, mat, phone, sky } from './common';
const FLOOR_Y = -1.75, HORIZON = 0.31;
export default function aurora() {
  const scene = new THREE.Scene();
  const heaven = sky(`
 float hz=${HORIZON};bool ice=uv.y<hz;vec2 w=uv;if(ice){w.y=2.*hz-uv.y;w.x+=(vn(vec2(uv.x*60.,uv.y*9.))-.5)*.012;}
 vec2 p=(w-vec2(.5,hz))*vec2(asp,1.);vec3 d=normalize(vec3(p.x*1.05,p.y+.045,.95));
 float show_=smoothstep(.0,1.8,age);
 vec3 sum=vec3(0.),avg=vec3(0.);float st=h21(gl_FragCoord.xy)*.9;
 for(int i=0;i<34;i++){float k=float(i)+st;float H=(.78+pow(k,1.35)*.0085);vec2 q=d.xz/(d.y+.10)*H;q.x+=mouse.x*.02;
  q+=vec2(fbm(q*.55+time*.035),fbm(q*.55+7.-time*.03))*1.75;float n=abs(vn(q*.85+vec2(time*.05,0.))-.5)*2.;float ribbon=pow(1.-n,11.)*(.35+.9*vn(q*vec2(5.5,1.2)+time*.25));
  vec3 hue=mix(vec3(.05,1.,.42),vec3(.02,.55,.75),smoothstep(3.,14.,k));hue=mix(hue,vec3(.62,.10,.75),smoothstep(12.,30.,k));
  avg=mix(avg,hue*ribbon,.55);sum+=avg*exp2(-k*.095)*smoothstep(0.,3.,k);}
 c=sum*.46*show_*smoothstep(.0,.16,p.y+.05)*(1.+1.4*exp(-max(0.,age-.2)*1.3));
 c+=mix(vec3(.004,.018,.022),vec3(.001,.003,.010),smoothstep(0.,.5,p.y));vec2 g=w*res/.75;float s=h21(floor(g));c+=step(.9988,s)*vec3(.7,.8,1.)*(.3+fract(s*331.))*smoothstep(.03,.2,p.y);
 float m=fbm(vec2(w.x*asp*2.3+4.,1.))*.15+fbm(vec2(w.x*asp*9.,7.))*.028-.035;if(p.y<m)c=vec3(.002,.005,.007)+c*.02;
 if(ice){float dep=hz-uv.y;vec2 f=vec2((uv.x-.5)*asp,1.)/(dep+.03);float a=vn(f*.9),b=vn(f*2.1+5.);float crack=smoothstep(.035,.0,abs(a-.5))*.6+smoothstep(.03,.0,abs(b-.5))*.35;c*=.62;c+=(vec3(.05,.26,.22)*.35+c*1.3)*crack*smoothstep(0.,.10,dep);}`);
  scene.add(heaven.back());
  const make = (mirror) => mat(PASS, `${IN}uniform sampler2D sky;uniform float age,time;uniform vec3 mouse;void main(){${mirror ? `if(vW.y>${FLOOR_Y.toFixed(2)})discard;` : ''}
 vec3 v=normalize(cameraPosition-vW),n=normalize(vN);if(dot(n,v)<0.)n=-n;vec3 r=reflect(-v,n);float f=1.-max(dot(n,v),0.);
 vec2 u=vec2(.5+r.x*.36+vW.x*.035,.60+r.y*.36+vW.y*.05);vec3 e=texture2D(sky,clamp(u,vec2(.02),vec2(.98))).rgb;
 vec3 c=vec3(.0015,.003,.004)+e*(.62+1.5*f*f)+vec3(.05,.9,.45)*pow(f,3.)*.26+vec3(.02,.20,.14)*max(0.,n.y)*.35;
 vec2 m=vW.xy-mouse.xy;c*=1.+exp(-dot(m,m)*.9)*1.1;${mirror ? `c*=.36*exp((vW.y-(${FLOOR_Y.toFixed(2)}))*.55);` : ''}gl_FragColor=vec4(c,1.);}`, { sky: heaven.tex }, { side: THREE.DoubleSide });
  const mats = [make(false), make(true)];
  return {
    scene, mirror: FLOOR_Y, bloom: 0.45, camera: { fov: 30, y: 0.45 }, letterShape: { depth: 0.24, bevel: 0.022, font: cinzel },
    dress: (geo, kind, mirrored) => free(new THREE.Mesh(geo, mats[+!!mirrored])),
    before: (gl) => heaven.render(gl),
    poses({ W, V, rows, tall, wide }) {
      const s = wide ? 0.78 : 0.44;
      return { letters: rows.one(W * (wide ? 0.95 : 0.9), V, 1.0).map(([x, k]) => ({ p: [x, FLOOR_Y + k * 0.5, wide ? -0.9 : 1], r: [0, 0, 0], s: k })), tower: { p: [wide ? W * 0.2 : 0, FLOOR_Y + (tall * s) / 2, wide ? 1.1 : -1], r: [0, 0.6, 0], s: wide ? s : 0.44, spin: 0.25 }, model: { p: [wide ? W * 0.19 : 0, FLOOR_Y + (wide ? 0.98 : 1.6), 0.2], r: [0, 0.6, 0], s: wide ? 1.7 : 0.95, spin: 0.25 } };
    },
  };
}
