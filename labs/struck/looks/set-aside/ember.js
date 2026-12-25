// Ember: struck white-hot, it cools to black rock with the heat still moving in the cracks.
import * as THREE from 'three';
import { GLOW, IN, NOISE3, PASS, backdrop, beside, free, mat, phone } from '../common';
export default function ember() {
  const scene = new THREE.Scene();
  scene.add(backdrop('vec2 p=uv*vec2(asp,1.);float f=fbm(p*1.8+vec2(time*.02,-time*.05)+fbm(p*2.+time*.03));c=vec3(.012,.006,.007)+vec3(.30,.035,.008)*pow(f,2.2)*smoothstep(1.1,-.1,uv.y);'));
  const rock = mat(PASS, `${NOISE3}${IN}uniform float age,time,grain;uniform vec3 hit,mouse;
vec2 crack(vec3 p){vec3 i=floor(p),f=fract(p);float a=9.,b=9.,id=0.;for(int z=-1;z<2;z++)for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec3 g=vec3(x,y,z);vec3 o=h33(i+g);float d=length(g+o-f);if(d<a){b=a;a=d;id=o.x;}else if(d<b)b=d;}return vec2(b-a,id);}
void main(){vec3 v=normalize(cameraPosition-vW),n=normalize(vN);if(dot(n,v)<0.)n=-n;vec3 q=vP*grain;q+=vec3(vn3(q*1.4),vn3(q*1.4+5.),vn3(q*1.4+9.))*.75;
 vec2 k=crack(q),k2=crack(q*2.7+4.);float t=max(0.,age-distance(vW,hit)*.09);float heat=exp(-t*.95);
 vec2 d=vW.xy-mouse.xy;heat=max(heat,exp(-dot(d,d)*1.1)*.62);
 float pulse=.62+.38*vn3(vP*1.5+vec3(0.,-time*.45,time*.2));
 float w=mix(.035,.5,heat*heat);float e=smoothstep(w,0.,k.x)*pulse+smoothstep(w*.7,0.,k2.x)*.34*pulse;
 float T=clamp(e*(.62+.5*heat)+heat*heat*1.15,0.,1.6);
 vec3 fire=vec3(smoothstep(.0,.55,T)*2.3,pow(T,2.1)*1.15,pow(T,5.)*.7);
 float rough=vn3(vP*grain*7.)*.5+vn3(vP*grain*17.)*.5;float lit=max(0.,dot(n,normalize(vec3(-.5,.8,.4))));
 vec3 c=vec3(.028,.024,.026)*(.35+rough*.9)*(.35+1.5*lit)*(1.+k.y*.5);c+=vec3(.95,.2,.04)*pow(1.-max(dot(n,v),0.),3.)*.16;c+=pow(max(0.,dot(reflect(-v,n),normalize(vec3(-.3,.9,.5)))),14.)*.10*rough;
 gl_FragColor=vec4(c*(1.-clamp(T,0.,1.))+fire,1.);}`, { grain: { value: 4.2 } }, { side: THREE.DoubleSide });
  const fine = rock.clone(); for (const k in rock.uniforms) if (k !== 'grain') fine.uniforms[k] = rock.uniforms[k]; fine.uniforms.grain = { value: 5.4 };
  const N = 1500, r = new Float32Array(N * 3).map(Math.random), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(r, 3));
  scene.add(free(new THREE.Points(g, mat(`${NOISE3}uniform float age,time;uniform vec2 res;uniform vec3 mouse,hit;varying float vB;void main(){float l=fract(position.x+time*(.05+position.y*.09)),A=res.x/res.y*6.3;vec3 p=vec3((position.z-.5)*A*1.1,-3.6+l*8.,(position.y-.5)*5.+1.);p.x+=(vn3(vec3(p.xy*.6,time*.2))-.5)*2.4;
 // the first ones fly from the strike itself
 float b=exp(-age*1.5);vec3 dir=normalize(vec3(position.z-.5,position.x-.3,position.y-.5));p=mix(p,hit+dir*age*(3.+position.y*7.)-vec3(0.,age*age*1.6,0.),step(.25,b)*step(.4,position.y));
 vec4 e=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*e;vB=(1.-l)*smoothstep(0.,.1,l)*(.5+.5*sin(time*9.+position.x*90.))+b;gl_PointSize=res.y*.0035*(.6+pow(position.y,6.)*2.6)*(13./-e.z);}`, 'varying float vB;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(2.2,.72,.14)*smoothstep(.5,.0,d)*vB,1.);}', {}, GLOW)), 9));
  return {
    scene, bloom: 0.75, camera: { fov: 30 }, letterShape: { depth: 0.34, bevel: 0.025 },
    dress: (geo, kind) => free(new THREE.Mesh(geo, kind === 'letter' ? rock : fine)),
    poses(o) {
      if (!o.wide) return phone(o, 0.25);
      const { W, V, rows } = o;
      return { letters: rows.two(V * 0.32).map(([x, y, s], i) => ({ p: [x + 0.15, y + V * 0.03, (i % 3) * 0.2 - 0.4], r: [0, 0.22, 0], s })), tower: { p: [W * 0.32, V * 0.06, 0.4], r: [0.42, 0.785, 0], s: 0.94, spin: 0.22 }, model: beside(W, 0.22, 1.9) };
    },
  };
}
