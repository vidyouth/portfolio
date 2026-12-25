// The pieces that need more than a flat picture: the streets, and the comic's big word.
import * as THREE from 'three';
import { NOISE, edges } from '../outfits/kit';
import { HEAD } from './ways';

const OUT = '\n#include <colorspace_fragment>\n';

/** The old page as the plan of a city: it is cut into blocks, the blocks grow, and the camera comes down between them. */
export function streets(P) {
  // the result goes into an 8 bit picture, so it's squeezed on the way in (and opened again by `grown`)
  const PACK = 'gl_FragColor=vec4(sqrt(clamp(c,0.,4.)*.25),1.);',
    LIFE = 'float n=clamp((T-.06-length((mid-(at-.5)*vec2(asp,-1.)))*.24)/.62,0.,1.);float q=1.-n,up=1.-q*q*q*(1.-1.6*n);float open=smoothstep(0.,.35,n);';
  const AIR =
    'uniform vec3 haze;vec3 air(vec3 c,vec3 w){float d=length(w-cameraPosition);return mix(c,haze*(.07+.42*exp(-max(w.y,0.)*5.)),(1.-exp(-d*.42))*smoothstep(.35,1.2,T));}';
  const block = new THREE.ShaderMaterial({
    uniforms: P,
    side: THREE.DoubleSide,
    vertexShader: `uniform float T,asp;uniform vec2 at;attribute vec2 mid,size;attribute vec3 dice;varying vec3 vW,vN,vD;varying vec2 vUv,vL,vS;varying float vH,vOn;
 void main(){${LIFE}vec2 foot=size*mix(1.,.80,open),m=mid;m.x+=sign(mid.x)*.055*open;vH=(.13+dice.x*dice.x*.62)*max(0.,up);vec3 w=vec3(m.x+position.x*foot.x,(position.y+.5)*vH,m.y+position.z*foot.y);
 vL=position.xz;vS=foot;vD=dice;vN=normal;vW=w;vOn=open;vUv=vec2((mid.x+position.x*size.x)/asp+.5,.5-(mid.y+position.z*size.y));gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader: `${HEAD}${AIR}varying vec3 vW,vN,vD;varying vec2 vL,vS;varying float vH,vOn;
 void main(){vec3 c;if(vN.y>.5){vec2 e=(.5-abs(vL))*vS;float rim=exp(-min(e.x,e.y)*420.);c=in01(vUv)>.5?night(pageA(vUv)):vec3(.012,.008,.016);c+=(hot*.9+.2)*rim*vOn*(.35+1.3*exp(-T*1.6));}
 else if(vN.y<-.5)discard;else{float x=(abs(vN.x)>.5?vL.y*vS.y:vL.x*vS.x);vec2 g=vec2(x/.0125,vW.y/.0165),i=floor(g),f=fract(g);float r=h21(i+floor(vD.yz*91.)+vN.xz*7.);
  float win=step(.16,f.x)*step(f.x,.84)*step(.24,f.y)*step(f.y,.80),on=step(.66,r)*step(vW.y,vH-.012);c=vec3(.016,.010,.020)+win*(vec3(.02,.016,.028)+on*mix(vec3(1.,.70,.42),mix(hot,vec3(1.,.9,.95),step(.9,r)),step(.8,r))*(.35+fract(r*31.)));
  // a few walls are signs
  float sign_=step(.72,fract(vD.y*17.+vN.x*.31)),lo=vH*.35,hi=vH*.88;vec2 b=vec2(abs(x)/(max(vS.x,vS.y)*.5),(vW.y-lo)/(hi-lo));float in_=step(b.x,.62)*step(0.,b.y)*step(b.y,1.);float art=step(.5,fract((b.x*mix(1.,-1.,step(.5,vD.z))+b.y*3.)*1.5));
  c=mix(c,mix(hot,vec3(1.,.93,.95),art)*1.15,sign_*in_);c+=hot*exp(-abs(vW.y-vH)*240.)*1.2+hot*.35*exp(-vW.y*26.);}
 c=air(c,vW);${PACK}}`,
  });
  const road = new THREE.ShaderMaterial({
    uniforms: P,
    vertexShader:
      'varying vec2 vUv;varying vec3 vW;uniform float asp;void main(){vW=position;vUv=vec2(vW.x/asp+.5,.5-vW.z);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}',
    fragmentShader: `${HEAD}${AIR}varying vec3 vW;void main(){vec2 mid=vW.xz;${LIFE}vec3 A=in01(vUv)>.5?night(pageA(vUv)):vec3(0.);
 float x=vW.x,lane=abs(abs(x)-.026),run=vW.z*3.2+(x>0.?1.:-1.)*T*3.4,car=pow(max(0.,1.-fract(run)),9.)*step(.3,h21(vec2(floor(run),sign(x))));
 float wet=vn(vec2(x*190.,vW.z*11.)),pool=fbm(vW.xz*vec2(40.,16.));vec3 s=vec3(.006,.003,.008)+mix(hot,vec3(1.,.75,.5),step(.55,vn(vec2(x*60.,vW.z*5.+9.))))*pow(wet,3.)*pool*.55+(x>0.?vec3(1.,.10,.06):vec3(1.,.92,.8))*exp(-lane*420.)*car*3.*step(abs(x),.06);s+=(hot+.2)*.8*exp(-T*2.2)*open;
 vec3 c=air(mix(A,s,open),vW);${PACK}}`,
  });
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(55, 1, 0.004, 30),
    floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14).rotateX(-Math.PI / 2), road),
    look = new THREE.Vector3();
  scene.background = new THREE.Color();
  floor.frustumCulled = false;
  scene.add(floor);
  let blocks = null;
  const ease = (x) => {
    const k = Math.min(1, Math.max(0, x));
    return k * k * (3 - 2 * k);
  };
  return {
    scene,
    camera,
    lay(asp) {
      if (blocks?.asp === asp) return;
      if (blocks) {
        scene.remove(blocks);
        blocks.geometry.dispose();
      }
      const rows = asp > 1 ? 6 : 10,
        cols = 2 * Math.max(2, Math.round((asp * rows) / 2)),
        w = asp / cols,
        h = 1 / rows,
        box = new THREE.BoxGeometry(1, 1, 1),
        g = new THREE.InstancedBufferGeometry(),
        mid = [],
        size = [],
        dice = [];
      for (let j = -rows * 3; j < rows + 2; j++)
        for (let i = -5; i < cols + 5; i++) {
          mid.push((i + 0.5) * w - asp / 2, (j + 0.5) * h - 0.5);
          size.push(w, h);
          dice.push(Math.random(), Math.random(), Math.random());
        }
      g.index = box.index;
      for (const k of ['position', 'normal']) g.setAttribute(k, box.attributes[k]);
      for (const [k, v, n] of [
        ['mid', mid, 2],
        ['size', size, 2],
        ['dice', dice, 3],
      ])
        g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(v), n));
      g.instanceCount = dice.length / 3;
      blocks = new THREE.Mesh(g, block);
      blocks.frustumCulled = false;
      blocks.asp = asp;
      scene.add(blocks);
    },
    move(T, asp) {
      const high = 0.5 / Math.tan((27.5 * Math.PI) / 180),
        down = ease((T - 0.3) / 1.0),
        dive = ease((T - 0.42) / 0.98),
        tip = (1 - ease((T - 0.4) / 0.95)) * (Math.PI / 2) - 0.1 * dive;
      camera.aspect = asp;
      camera.updateProjectionMatrix();
      camera.up.set(0, Math.cos(tip), -Math.sin(tip));
      camera.position.set(0, high * (1 - dive) + 0.075 * dive, 0.62 * down - 1.5 * Math.max(0, T - 0.95) ** 2);
      camera.lookAt(look.set(0, camera.position.y - Math.sin(tip), camera.position.z - Math.cos(tip)));
      camera.updateMatrixWorld();
    },
  };
}

/** The big word, one fat letter at a time along a bow. */
export function shout(canvas, asp) {
  const lines = asp > 1 ? ['KRAKOOM!'] : ['KRAK', 'OOM!'],
    W = asp > 1 ? 1800 : 1100,
    H = asp > 1 ? 760 : 1000,
    c = canvas.getContext('2d');
  canvas.width = W;
  canvas.height = H;
  c.lineJoin = 'round';
  const px = asp > 1 ? 440 : 430,
    all = [];
  lines.forEach((word, l) => {
    c.font = `italic 900 ${px}px 'Anybody Variable'`;
    const wide = [...word].map((s) => c.measureText(s).width * 0.93),
      total = wide.reduce((a, b) => a + b, 0),
      fit = Math.min(1, (W * (asp > 1 ? 0.88 : 0.76)) / total);
    let x = -total / 2;
    [...word].forEach((s, i) => {
      const m = x + wide[i] / 2;
      x += wide[i];
      const u = m / (total / 2);
      all.push({
        s,
        x: W / 2 + m * fit,
        y: H * (asp > 1 ? 0.5 : 0.29 + l * 0.42) + u * u * 46 - u * 40,
        r: u * 0.13 - 0.06 + (i % 2 ? 0.05 : -0.05),
        k: fit * (1 + (i % 2 ? 0.1 : -0.03) + Math.abs(u) * 0.12),
      });
    });
  });
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = `italic 900 ${px}px 'Anybody Variable'`;
  const each = (draw) => {
    for (const o of all) {
      c.save();
      c.translate(o.x, o.y);
      c.rotate(o.r);
      c.scale(o.k, o.k);
      draw(o.s);
      c.restore();
    }
  };
  const deep = (style, line) => {
    for (let d = 46; d >= 0; d -= 3)
      each((s) => {
        c.translate(d * 0.75, d);
        if (line) {
          c.strokeStyle = style;
          c.lineWidth = line;
          c.strokeText(s, 0, 0);
        } else {
          c.fillStyle = style;
          c.fillText(s, 0, 0);
        }
      });
  };
  deep('#0a0a0d', 46);
  deep('#ff2f2a', 0);
  each((s) => {
    c.strokeStyle = '#0a0a0d';
    c.lineWidth = 18;
    c.strokeText(s, 0, 0);
  });
  const g = c.createLinearGradient(0, -px * 0.36, 0, px * 0.34);
  g.addColorStop(0, '#fff');
  g.addColorStop(0.42, '#fff');
  g.addColorStop(0.43, '#ffe100');
  g.addColorStop(1, '#ffb400');
  each((s) => {
    c.fillStyle = g;
    c.fillText(s, 0, 0);
  });
}
