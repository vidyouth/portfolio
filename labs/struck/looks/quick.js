// Quicksilver: Mercury's liquid metal, hung and moving like the glass, throwing its colours on the wall behind.
import * as THREE from 'three';
import { backdrop } from './common';
import mercury from './mercury';
export default function quick() {
  const w = mercury(), { scene } = w, cast = new THREE.WebGLRenderTarget(512, 512, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, type: THREE.HalfFloatType }), white = new THREE.Color('#ffffff');
  scene.remove(scene.children[0]);
  // the wall catches a soft, coloured copy of the metal, rippling like light off water in a glass
  const back = backdrop(`
 vec2 q=(uv-.5)*vec2(asp,1.);c=mix(vec3(.955,.95,.965),vec3(.60,.59,.68),smoothstep(.1,1.3,length(q-vec2(.05,.2))));
 vec2 p=(uv-.5)*.88+.5+vec2(-.055,.085);vec3 s=vec3(0.);
 for(int i=0;i<5;i++){float f=float(i);s+=textureLod(stain,p+vec2(f*.013,-f*.018)+vec2(sin(uv.y*17.+time*.7+f),cos(uv.x*15.+time*.6))*.007,2.+f*.7).rgb;}s*=.2;
 float shade=clamp(1.-dot(s,vec3(.333)),0.,1.);
 vec3 film=.5+.5*cos(6.283*(vec3(0.,.33,.67)+uv.x*1.5+uv.y*.8+shade*.9+time*.03));
 c*=mix(vec3(1.),mix(vec3(.42,.40,.56),film,.62),smoothstep(.02,.75,shade)*.85);
 float k=pow(fbm(uv*vec2(asp,1.)*6.+vec2(time*.09,shade*2.)),4.)*3.;c+=film*k*shade*.9;`, { stain: { value: cast.texture, type: 'sampler2D' } });
  scene.add(back);
  const { update } = w;
  return Object.assign(w, {
    before(gl, camera) { back.visible = false; scene.background = white; gl.setRenderTarget(cast); gl.render(scene, camera); back.visible = true; scene.background = null; },
    update(o) {
      update(o);
      // every letter floats on its own, further than before
      const { clock: t, parts, still } = o; if (still) return;
      parts.letters.forEach((l, i) => { l.position.y += Math.sin(t * 0.7 + i * 1.9) * 0.2; l.position.z += Math.cos(t * 0.5 + i * 2.4) * 0.35; l.rotation.y += Math.sin(t * 0.55 + i * 2.1) * 0.24; l.rotation.z += Math.sin(t * 0.42 + i) * 0.05; });
    },
    poses({ W, V, wide, rows }) {
      const gap = Math.min(3.1, W * 0.29), r = rows.one(W * 0.99 - gap, V * 0.5, 1.04).map(([x, s], i) => [x + (i < 3 ? -gap / 2 : gap / 2), s]), two = !wide && rows.two(W * 0.42);
      return {
        letters: r.map(([x, s], i) => (wide ? { p: [x, [0.5, -0.1, 0.35, -0.4, 0.55, -0.55, 0.3][i] * 0.72 + 0.2, [-1.2, -0.6, -1, -1.2, -0.7, -0.3, -1][i]], r: [0, [0.35, -0.3, 0.25, 0.3, -0.35, 0.3, -0.4][i], [0.05, -0.07, 0.03, 0.06, -0.05, 0.04, -0.05][i]], s: s * 1.06, sway: 0.16 } : { p: [two[i][0], two[i][1] - V * 0.31, -0.6 + (i % 3) * 0.4], r: [0, (i % 2 ? 1 : -1) * 0.25, 0], s: two[i][2] * 1.05, sway: 0.14 })),
        tower: { p: wide ? [r[2][0] + r[2][1] * 0.36 + gap / 2, 0.3, 0.4] : [0, -V * 0.03, 0.4], r: [0.36, 0.785, 0], s: wide ? Math.min(0.84, W * 0.077) : 0.48, spin: 0.35 },
        model: { p: wide ? [W * 0.2, 0, 0] : [0, V * 0.2, 0], r: [0.6, 0.6, 0], s: wide ? 1.9 : 1.05, spin: 0.3 },
      };
    },
  });
}
