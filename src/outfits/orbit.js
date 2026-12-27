// Orbit: the ground drops away. The building comes apart into eight rooms that float above a planet while the sun comes up.
import * as THREE from 'three';
import { U, free, mat } from './kit';
import { sunAt } from './planet';
import { row, twoRows } from './shapes';

export default function orbit() {
  const scene = new THREE.Scene(),
    sun = { value: new THREE.Vector3() };
  const hull = (letter) =>
    mat(
      'varying vec3 vN,vW,vP;varying float vT;attribute float tint;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vP=position;vN=facing(normal);vT=tint;gl_Position=projectionMatrix*viewMatrix*w;}',
      `varying vec3 vN,vW,vP;varying float vT;uniform vec3 sun,mouse;uniform float age,letter;
void main(){vec3 v=normalize(cameraPosition-vW),n=normalize(vN);if(dot(n,v)<0.)n=-n;vec3 L=normalize(sun-vW);float f=1.-max(dot(n,v),0.),bend=1./(1.+dot(fwidth(vN),vec3(2.5))),up=smoothstep(.2,2.4,age);
 vec3 base=vT>1.5&&vT<2.5?vec3(.05,.052,.06):vT<.5&&letter<.5?vec3(.62,.20,.07):vec3(.78,.78,.76);
 // thin joints between the plates
 vec2 g=vec2(vP.x*3.+.02,vP.y*3.+.13),wide=fwidth(g)*1.2+.006;vec2 s2=smoothstep(vec2(0.),wide,abs(fract(g)-.5));float seam=mix(1.,s2.x*s2.y,min(1.,.012/max(wide.x,wide.y)));
 vec3 c=base*(vec3(.008,.012,.024)+vec3(.05,.13,.36)*pow(max(0.,-n.y*.85+.18),1.4)*.8+vec3(1.,.88,.74)*max(0.,dot(n,L))*1.55*up)*mix(.72,1.,seam);
 c+=vec3(1.,.80,.60)*pow(f,3.)*max(0.,dot(-v,L)*.5+.5)*1.25*up*bend+vec3(.10,.32,1.)*pow(f,2.5)*max(0.,-n.y+.25)*.75*bend;c+=vec3(1.,.95,.9)*pow(max(0.,dot(reflect(-v,n),L)),60.)*1.7*up*bend;
 // your hand is a small lamp in front of it: faces that look at it light up, and plates glint as it passes
 vec3 H=vec3(mouse.xy,vW.z+1.3)-vW;float far=dot(H,H);H=normalize(H);float hand=1.8*exp(-far*.30);
 c+=base*vec3(.55,.72,1.)*(.12+max(0.,dot(n,H)))*hand*.75+vec3(.85,.93,1.)*pow(max(0.,dot(n,normalize(H+v))),46.)*hand*1.1*bend;
 // no brighter than the picture can hold, or the edges would come out ragged
 // written the way a screen shows it, so that half an edge looks like half an edge (plain, in wardrobe.js)
 gl_FragColor=vec4(pow(c/max(1.,max(c.r,max(c.g,c.b))),vec3(1./2.2)),1.);}`,
      { sun, letter: { value: letter } },
      { side: THREE.DoubleSide },
    );
  const model = hull(0),
    plate = hull(1);
  let still = [];
  return {
    scene,
    bloom: 0.75,
    plain: true,
    fov: 30,
    letter: { depth: 0.3, bevel: 0.03, segments: 5 },
    apart: 0.42, // how far the floors of the building on the cover have come from each other
    spin: 0.16,
    dress: (geo, kind) => free(new THREE.Mesh(geo, kind === 'letter' ? plate : model)),
    name({ W, V, wide, shapes }) {
      if (!wide) return (still = twoRows(shapes, W, W * 0.25).map(([x, y, s]) => ({ p: [x, y - V * 0.33, 0.2], r: [0, 0, 0], s })));
      // the building stands between VID and YUTH
      const gap = W * 0.2;
      return (still = row(shapes, W * 0.93 - gap, V, 1.08).map(([x, s], i) => ({
        p: [x + (i < 3 ? -gap / 2 : gap / 2), V * [0.09, 0.13, 0.07, 0.12, 0.06, 0.14, 0.09][i], [-0.4, 0.2, -0.1, 0.3, -0.5, 0, 0.2][i]],
        r: [[0.1, -0.12, 0.06, -0.08, 0.14, -0.1, 0.05][i], [0.22, -0.3, 0.16, 0.26, -0.2, 0.18, -0.3][i], [-0.06, 0.08, 0.03, -0.07, 0.05, -0.06, 0.08][i]],
        s,
      })));
    },
    update({ letters, W }) {
      const t = U.time.value,
        [x, y] = sunAt(U.age.value, W > 6);
      sun.value.set(x * 6.3, y * 6.3 + 0.4, -3.2);
      if (W > 6)
        letters.forEach((l, i) => {
          const [a, b, c] = still[i].r;
          l.rotation.set(a + Math.sin(t * 0.31 + i * 1.7) * 0.1, b, c + Math.sin(t * 0.23 + i * 2.9) * 0.05);
        });
    },
  };
}
