// The pieces that need more than a flat picture: the dust, the streets and the comic's big word.
import * as THREE from 'three';
import { NOISE } from '../struck/looks/common';
import { HEAD } from './strikes';

/** The old page as grains. They swirl into a galaxy round the place the bolt hit, then fly apart. */
export function grains(P) {
  const material = new THREE.ShaderMaterial({
    uniforms: P, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `${NOISE}uniform sampler2D a,wa;uniform float asp,T,dark,clock;uniform vec2 at;uniform vec3 hot;uniform vec4 box;attribute vec4 dice;varying vec4 vC;
 void main(){vec2 uv0=position.xy,c0=(at-.5)*vec2(asp,1.),p0=(uv0-.5)*vec2(asp,1.);
 float when=box.x*length(p0-c0)+vn(uv0*vec2(asp,1.)*7.)*.16+dice.x*.10,go=max(0.,T-when);
 // colour of the page at this spot
 vec3 page=textureLod(a,uv0,1.).rgb;vec4 i=textureLod(wa,uv0,0.);if(i.a>.01)page=mix(page,pow(i.rgb/i.a,vec3(2.2)),i.a);
 // a two-armed spiral, tipped away from us
 float r=.035+.60*pow(dice.y,1.25)*box.y,arm=step(.5,dice.z)*3.14159,thin=(dice.w-.5)*(dice.x-.5)*4.;
 float an=arm+2.5*log(r*7.+.35)+thin*(.55+.10/r)-T*(.55/(r+.16));
 vec3 g=vec3(cos(an)*r,sin(an)*r,(dice.x-.5)*(dice.w-.5)*.35*exp(-r*7.)+(dice.z-.5)*.02);
 float s=sin(1.08),c=cos(1.08);g.yz=vec2(g.y*c-g.z*s,g.y*s+g.z*c);s=sin(-.38);c=cos(-.38);g.xy=mat2(c,s,-s,c)*g.xy;g.xy+=c0*.6;
 float f=clamp(go/(.62+dice.w*.28),0.,1.);f=f*f*(3.-2.*f);
 vec2 wild=vec2(vn(uv0*9.+go*1.5)-.5,vn(uv0*9.+40.-go*1.5)-.5+.10)*min(go,.5)*1.5;vec3 q=vec3(p0+wild,0.);
 // it curls in rather than flying straight
 float tw=(1.-f)*f*-3.4;vec2 d=q.xy-c0;d=mat2(cos(tw),sin(tw),-sin(tw),cos(tw))*d;q=mix(vec3(c0+d,(dice.x-.5)*.5*f),g,f);
 // and out again
 float b=max(0.,T-1.42),fly=1.-exp(-b*4.5);q+=normalize(q-vec3(c0*.6,-.05)+(dice.xyz-.5)*.35)*fly*(.25+dice.w*dice.w*2.4);
 float deep=1.9/(1.9-q.z*.9);gl_Position=vec4(q.xy*deep*2./vec2(asp,1.),0.,1.);if(deep<0.||deep>9.)gl_Position=vec4(9.);
 vec3 star=mix(mix(vec3(.30,.48,1.),vec3(1.,.93,.86),step(.62,dice.z*dice.x+dice.w*.45)),vec3(1.,.70,.42),exp(-r*9.));star=mix(star,vec3(1.,.32,.55),step(.965,dice.x));
 float tw2=.65+.35*sin(clock*(4.+dice.x*9.)+dice.y*60.),big=pow(dice.w,14.);
 vec3 col=mix(page*(1.-dark*.35)*1.3+hot*.012*exp(-go*6.),star*(.052+.95*big)*tw2*1.15,smoothstep(.10,.85,f));
 vC=vec4(col,step(when,T)*exp(-b*3.2)*(1.-smoothstep(1.1,1.5,b)));
 gl_PointSize=max(1.,box.z*mix(1.25,.72+big*2.4,f)*min(deep,1.5));}`,
    fragmentShader: 'varying vec4 vC;void main(){if(vC.a<.004)discard;float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vC.rgb*vC.a*smoothstep(.5,.18,d),1.);\n#include <colorspace_fragment>\n}',
  });
  const points = new THREE.Points(new THREE.BufferGeometry(), material), scene = new THREE.Scene().add(points); points.frustumCulled = false;
  return {
    scene, camera: new THREE.Camera(),
    /** One grain for each few dots of the screen. */
    lay(asp, h) {
      const n = asp > 1 ? 96000 : 46000, cols = Math.round(Math.sqrt(n * asp)), rows = Math.round(n / cols);
      P.box.value.set(asp > 1 ? 0.42 : 0.55, asp > 1 ? 1 : 0.62, h / rows, 0);
      if (points.cols === cols) return; points.cols = cols;
      const pos = new Float32Array(cols * rows * 3), dice = new Float32Array(cols * rows * 4).map(Math.random);
      for (let i = 0; i < cols * rows; i++) pos.set([((i % cols) + Math.random()) / cols, (Math.floor(i / cols) + Math.random()) / rows, 0], i * 3);
      points.geometry.dispose(); points.geometry = new THREE.BufferGeometry(); points.geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3)); points.geometry.setAttribute('dice', new THREE.BufferAttribute(dice, 4));
    },
  };
}

/** The old page as the plan of a city: it is cut into blocks, the blocks grow, and the camera comes down between them. */
export function streets(P) {
  // the result goes into an 8 bit picture, so it's squeezed on the way in (and opened again by `grown`)
  const OUT = 'gl_FragColor=vec4(sqrt(clamp(c,0.,4.)*.25),1.);', LIFE = 'float n=clamp((T-.06-length((mid-(at-.5)*vec2(asp,-1.)))*.30)/.62,0.,1.);float q=1.-n,up=1.-q*q*q*(1.-1.6*n);float open=smoothstep(0.,.35,n);';
  const AIR = 'vec3 air(vec3 c,vec3 w){float d=length(w-cameraPosition);return mix(c,vec3(.62,.03,.16)*(.07+.42*exp(-max(w.y,0.)*5.)),(1.-exp(-d*.42))*smoothstep(.35,1.2,T));}';
  const block = new THREE.ShaderMaterial({
    uniforms: P, side: THREE.DoubleSide,
    vertexShader: `uniform float T,asp;uniform vec2 at;attribute vec2 mid,size;attribute vec3 dice;varying vec3 vW,vN,vD;varying vec2 vUv,vL,vS;varying float vH,vOn;
 void main(){${LIFE}vec2 foot=size*mix(1.,.80,open),m=mid;m.x+=sign(mid.x)*.055*open;vH=(.13+dice.x*dice.x*.62)*max(0.,up);vec3 w=vec3(m.x+position.x*foot.x,(position.y+.5)*vH,m.y+position.z*foot.y);
 vL=position.xz;vS=foot;vD=dice;vN=normal;vW=w;vOn=open;vUv=vec2((mid.x+position.x*size.x)/asp+.5,.5-(mid.y+position.z*size.y));gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader: `${NOISE}${HEAD}${AIR}varying vec3 vW,vN,vD;varying vec2 vL,vS;varying float vH,vOn;
 void main(){vec3 c;if(vN.y>.5){vec2 e=(.5-abs(vL))*vS;float rim=exp(-min(e.x,e.y)*420.);c=in01(vUv)>.5?night(pageA(vUv),boltLight(vUv)*step(T,.7)):vec3(.012,.008,.016);c+=(hot*.9+.2)*rim*vOn*(.35+1.3*exp(-T*1.6));}
 else if(vN.y<-.5)discard;else{float x=(abs(vN.x)>.5?vL.y*vS.y:vL.x*vS.x);vec2 g=vec2(x/.0125,vW.y/.0165),i=floor(g),f=fract(g);float r=h21(i+floor(vD.yz*91.)+vN.xz*7.);
  float win=step(.16,f.x)*step(f.x,.84)*step(.24,f.y)*step(f.y,.80),on=step(.66,r)*step(vW.y,vH-.012);c=vec3(.016,.010,.020)+win*(vec3(.02,.016,.028)+on*mix(vec3(1.,.70,.42),mix(hot,vec3(1.,.9,.95),step(.9,r)),step(.8,r))*(.35+fract(r*31.)));
  // a few walls are signs
  float sign_=step(.72,fract(vD.y*17.+vN.x*.31)),lo=vH*.35,hi=vH*.88;vec2 b=vec2(abs(x)/(max(vS.x,vS.y)*.5),(vW.y-lo)/(hi-lo));float in_=step(b.x,.62)*step(0.,b.y)*step(b.y,1.);float art=step(.5,fract((b.x*mix(1.,-1.,step(.5,vD.z))+b.y*3.)*1.5));
  c=mix(c,mix(hot,vec3(1.,.93,.95),art)*1.15,sign_*in_);c+=hot*exp(-abs(vW.y-vH)*240.)*1.2+hot*.35*exp(-vW.y*26.);}
 c=air(c,vW);${OUT}}`,
  });
  const road = new THREE.ShaderMaterial({
    uniforms: P, vertexShader: 'varying vec2 vUv;varying vec3 vW;uniform float asp;void main(){vW=position;vUv=vec2(vW.x/asp+.5,.5-vW.z);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}',
    fragmentShader: `${NOISE}${HEAD}${AIR}varying vec3 vW;void main(){vec2 mid=vW.xz;${LIFE}vec3 A=in01(vUv)>.5?night(pageA(vUv),0.):vec3(0.);
 float x=vW.x,lane=abs(abs(x)-.026),run=vW.z*3.2+(x>0.?1.:-1.)*T*3.4,car=pow(max(0.,1.-fract(run)),9.)*step(.3,h21(vec2(floor(run),sign(x))));
 float wet=vn(vec2(x*190.,vW.z*11.)),pool=fbm(vW.xz*vec2(40.,16.));vec3 s=vec3(.006,.003,.008)+mix(hot,vec3(1.,.75,.5),step(.55,vn(vec2(x*60.,vW.z*5.+9.))))*pow(wet,3.)*pool*.55+(x>0.?vec3(1.,.10,.06):vec3(1.,.92,.8))*exp(-lane*420.)*car*3.*step(abs(x),.06);s+=(hot+.2)*.8*exp(-T*2.2)*open;
 vec3 c=air(mix(A,s,open),vW);${OUT}}`,
  });
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(55, 1, 0.004, 30), floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14).rotateX(-Math.PI / 2), road), look = new THREE.Vector3();
  scene.background = new THREE.Color(0.11, 0.03, 0.055); floor.frustumCulled = false; scene.add(floor); let blocks = null;
  const ease = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
  return {
    scene, camera,
    lay(asp) {
      if (blocks?.asp === asp) return; if (blocks) { scene.remove(blocks); blocks.geometry.dispose(); }
      const rows = asp > 1 ? 6 : 10, cols = 2 * Math.max(2, Math.round((asp * rows) / 2)), w = asp / cols, h = 1 / rows, box = new THREE.BoxGeometry(1, 1, 1), g = new THREE.InstancedBufferGeometry(), mid = [], size = [], dice = [];
      for (let j = -rows * 3; j < rows + 2; j++) for (let i = -5; i < cols + 5; i++) { mid.push((i + 0.5) * w - asp / 2, (j + 0.5) * h - 0.5); size.push(w, h); dice.push(Math.random(), Math.random(), Math.random()); }
      g.index = box.index; for (const k of ['position', 'normal']) g.setAttribute(k, box.attributes[k]);
      for (const [k, v, n] of [['mid', mid, 2], ['size', size, 2], ['dice', dice, 3]]) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(v), n));
      g.instanceCount = dice.length / 3; blocks = new THREE.Mesh(g, block); blocks.frustumCulled = false; blocks.asp = asp; scene.add(blocks);
    },
    move(T, asp) {
      const high = 0.5 / Math.tan((27.5 * Math.PI) / 180), down = ease((T - 0.3) / 1.0), dive = ease((T - 0.42) / 0.98), tip = (1 - ease((T - 0.4) / 0.95)) * (Math.PI / 2) - 0.10 * dive;
      camera.aspect = asp; camera.updateProjectionMatrix(); camera.up.set(0, Math.cos(tip), -Math.sin(tip));
      camera.position.set(0, high * (1 - dive) + 0.075 * dive, 0.62 * down - 1.5 * Math.max(0, T - 0.95) ** 2);
      camera.lookAt(look.set(0, camera.position.y - Math.sin(tip), camera.position.z - Math.cos(tip))); camera.updateMatrixWorld();
    },
  };
}

/** The big word, one fat letter at a time along a bow. */
export function shout(canvas, asp) {
  const lines = asp > 1 ? ['KRAKOOM!'] : ['KRAK', 'OOM!'], W = asp > 1 ? 1800 : 1100, H = asp > 1 ? 760 : 1000, c = canvas.getContext('2d'); canvas.width = W; canvas.height = H; c.lineJoin = 'round';
  const px = asp > 1 ? 440 : 430, all = [];
  lines.forEach((word, l) => {
    c.font = `italic 900 ${px}px Any`; const wide = [...word].map((s) => c.measureText(s).width * 0.93), total = wide.reduce((a, b) => a + b, 0), fit = Math.min(1, (W * 0.88) / total); let x = -total / 2;
    [...word].forEach((s, i) => { const m = x + wide[i] / 2; x += wide[i]; const u = m / (total / 2); all.push({ s, x: W / 2 + m * fit, y: H * (asp > 1 ? 0.5 : 0.29 + l * 0.42) + u * u * 46 - u * 40, r: u * 0.13 - 0.06 + (i % 2 ? 0.05 : -0.05), k: fit * (1 + (i % 2 ? 0.1 : -0.03) + Math.abs(u) * 0.12) }); });
  });
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `italic 900 ${px}px Any`;
  const each = (draw) => { for (const o of all) { c.save(); c.translate(o.x, o.y); c.rotate(o.r); c.scale(o.k, o.k); draw(o.s); c.restore(); } };
  const deep = (style, line) => { for (let d = 46; d >= 0; d -= 3) each((s) => { c.translate(d * 0.75, d); if (line) { c.strokeStyle = style; c.lineWidth = line; c.strokeText(s, 0, 0); } else { c.fillStyle = style; c.fillText(s, 0, 0); } }); };
  deep('#0a0a0d', 46); deep('#ff2f2a', 0); each((s) => { c.strokeStyle = '#0a0a0d'; c.lineWidth = 18; c.strokeText(s, 0, 0); });
  const g = c.createLinearGradient(0, -px * 0.36, 0, px * 0.34); g.addColorStop(0, '#fff'); g.addColorStop(0.42, '#fff'); g.addColorStop(0.43, '#ffe100'); g.addColorStop(1, '#ffb400'); each((s) => { c.fillStyle = g; c.fillText(s, 0, 0); });
}
