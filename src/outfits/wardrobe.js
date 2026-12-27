// Dresses the building, the models and the name in an outfit, and draws them over the page.
// src/site/main.js decides where everything stands; an outfit only decides what it is made of.
import * as THREE from 'three';
import { NOISE, U } from './kit';
import { halo } from './halo';
import { letterShapes, modelShape } from './shapes';
import tesla from './tesla';
import orbit from './orbit';

const MAKE = { tesla, orbit };
const lens = (fov, V) => V / 2 / Math.tan((fov * Math.PI) / 360); // how far away the camera sees V units

/** `gl` is the 3D scene of main.js, `V` the height of the screen in its units, `word` the name on the cover. */
export function wardrobe(gl, bodies, V, word) {
  const rail = {},
    shapes = [],
    target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, resolveDepthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }),
    camera = new THREE.PerspectiveCamera(30, 1, 1, 60);
  const plain = { value: false },
    light = halo(
      target.texture,
      `uniform bool plain;
vec3 take(vec3 c){c=min(c,vec3(6.));return plain?pow(c,vec3(2.2)):c;}
vec3 ring(vec3 k,float l){return (plain?k*k*.7:max(vec3(0.),k-.4))*.0625*(1.-l*.1);}`,
      { plain },
    );
  const post = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      blending: THREE.NoBlending,
      uniforms: { a: { value: target.texture }, light: { value: light.texture }, glow: { value: 0 }, plain },
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `${NOISE}
varying vec2 vUv;uniform sampler2D a,light;uniform float glow;uniform bool plain;
void main(){
 vec4 t=texture2D(a,vUv);vec3 spill=texture2D(light,vUv).rgb*glow;
 // the picture is as the screen shows it, so its edges mix with the page as they are, and only the light is added
 if(plain){vec3 g=pow(min(spill,1.),vec3(1./2.2));float l=max(g.r,max(g.g,g.b));gl_FragColor=vec4(t.rgb+g*(1.-t.rgb),t.a+l*(1.-t.a));gl_FragColor.rgb+=(h21(vUv*913.)-.5)*.008*step(.004,gl_FragColor.a);return;}
 gl_FragColor=vec4(clamp(t.rgb+spill,0.,1.),1.);
 #include <colorspace_fragment>
 // light alone is see-through, and brighter light covers more of the page
 float m=max(gl_FragColor.r,max(gl_FragColor.g,gl_FragColor.b));
 gl_FragColor.rgb+=(h21(vUv*913.)-.5)*.008*step(.004,m);
 gl_FragColor=vec4(max(gl_FragColor.rgb,0.),max(clamp(t.a,0.,1.),m));
}`,
    }),
  );
  post.frustumCulled = false;
  const postScene = new THREE.Scene().add(post),
    postCamera = new THREE.Camera();
  let on = null,
    age = 99,
    away = 9; // seconds since the pointer last moved
  const to = new THREE.Vector3(99, 99, 0);
  addEventListener(
    'pointermove',
    (ev) => {
      away = 0;
      to.set(ev.clientX, ev.clientY, ev.pointerType === 'mouse' ? 2 : 1);
    },
    { passive: true },
  );
  document.documentElement.addEventListener('pointerleave', () => (to.z = 0));

  /** Sews an outfit a piece at a time, so that it can be made ready while nothing happens. Returns true when it is finished. */
  function sew(id, all = false) {
    const w = (rail[id] ??= { ...MAKE[id](), parts: [], letters: [] });
    w.shapes ??= letterShapes(word, w.letter);
    do {
      const i = w.parts.length;
      if (i < bodies.length) {
        const g = new THREE.Group(),
          dress = w.dress((shapes[i] ??= modelShape(bodies[i].mesh)), 'model');
        g.add(dress);
        g.visible = false;
        w.scene.add(g);
        w.parts.push({ g, dress, height: bodies[i].height });
      } else if (w.letters.length < w.shapes.length) {
        const l = w.dress(w.shapes[w.letters.length], 'letter');
        w.scene.add(l);
        w.letters.push(l);
      } else {
        if (!w.done) {
          w.done = true;
          gl.renderer.setRenderTarget(target);
          gl.renderer.compile(w.scene, camera);
          gl.renderer.setRenderTarget(null);
        }
        return true;
      }
    } while (all);
    return false;
  }

  return {
    sew,
    get on() {
      return on;
    },
    /** Puts an outfit on, or takes it off. `hit` is where it begins. */
    wear(id, hit) {
      if (id) sew(id, true);
      on = id ? rail[id] : null;
      age = hit ? 0 : 99;
      if (hit) U.hit.value.copy(hit);
      gl.camera.fov = on?.fov ?? 18;
      gl.camera.position.z = lens(gl.camera.fov, V);
      gl.camera.near = on ? 1 : 6;
      gl.camera.updateProjectionMatrix();
    },
    /** `cover` is how far the cover is from its place, in units, or null when it is off the screen. */
    set age(s) {
      age = s;
    },
    /** How a change moves the building and the letters: { born, stagger(i) } let them grow out of the middle, shown(x) says whether a letter at x (0 to 1 across) is there yet. */
    motion: null,
    /** Draws what is worn flat, the building red and the letters green, and returns the canvas. */
    outline() {
      if (!on) return gl.renderer.domElement;
      const { renderer } = gl,
        all = on.scene.children.map((o) => [o, o.visible]),
        only = (list) => all.forEach(([o, was]) => (o.visible = was && list.includes(o)));
      on.scene.overrideMaterial = FLAT;
      renderer.clear();
      renderer.autoClear = false;
      for (const [list, colour] of [
        [on.parts.map((p) => p.g), '#f00'],
        [on.letters, '#0f0'],
      ]) {
        only(list);
        FLAT.color.set(colour);
        renderer.render(on.scene, gl.camera);
      }
      renderer.autoClear = true;
      on.scene.overrideMaterial = null;
      all.forEach(([o, was]) => (o.visible = was));
      return renderer.domElement;
    },
    render({ dt, now, still, cover, building, dock, part, w, h }) {
      const { renderer } = gl,
        size = renderer.getDrawingBufferSize(U.res.value),
        u = V / h,
        W = w * u;
      // a picture in plain colours needs half the memory
      const type = on.plain ? THREE.UnsignedByteType : THREE.HalfFloatType;
      if (target.texture.type !== type) {
        target.dispose();
        target.texture.type = type;
      }
      if (target.width !== size.x || target.height !== size.y) {
        target.setSize(size.x, size.y);
        light.size(size.x, size.y);
      }
      age += dt;
      away += dt;
      U.age.value = still ? 99 : age;
      U.time.value = still ? 3 : now;
      // the pointer. On a phone, or when it rests, it wanders over the cover by itself
      const m = U.mouse.value;
      const roam = (w > h * 0.95 && on.roam) || [0, 0.38, 0.28];
      if (still) m.set(99, 99, 0);
      else if (away > 4 && cover !== null) m.lerp(V3.set((roam[0] + Math.sin(now * 0.45) * roam[1]) * W, cover + Math.cos(now * 0.62) * V * roam[2], 0.4), m.x > 50 ? 1 : 0.03);
      else if (to.z && (away < 4 || to.z > 1)) m.lerp(V3.set((to.x - dock.x - w / 2) * u, (h / 2 - to.y + dock.y) * u, 1), m.x > 50 ? 1 : 0.2);
      else m.set(99, 99, 0);
      on.parts.forEach((p, i) => {
        const o = bodies[i];
        p.g.visible = o.g.visible;
        p.g.position.copy(o.g.position);
        p.g.quaternion.copy(o.g.quaternion);
        p.g.scale.copy(o.g.scale);
        p.g.scale.z *= Math.max(0.01, o.lift);
        const { born } = this.motion ?? {};
        if (born !== undefined) {
          p.g.position.lerp(V3.set(0, cover ?? 0, 0), 1 - born);
          p.g.scale.multiplyScalar(0.02 + 0.98 * born);
        }
        p.g.updateMatrixWorld();
      });
      if (cover !== null) {
        const key = `${W.toFixed(3)}`;
        if (on.key !== key) {
          on.key = key;
          on.poses = on.name({ W, V, wide: w / h > 0.95, shapes: on.shapes });
        }
      }
      on.letters.forEach((l, i) => {
        l.visible = cover !== null && (this.motion?.shown?.(on.poses[i].p[0] / W + 0.5) ?? true);
        if (cover === null) return;
        const { p, r, s } = on.poses[i];
        l.position.set(p[0], p[1] + cover, p[2]);
        l.rotation.set(...r);
        l.scale.setScalar(s);
        const grown = this.motion?.stagger?.(i) ?? 1;
        if (grown < 1) {
          l.position.lerp(V3.set(0, cover, 0), 1 - grown);
          l.scale.multiplyScalar(0.02 + 0.98 * grown);
        }
      });
      on.update({ dt, still, W, point: m, letters: cover === null ? [] : on.letters, stands: on.parts.filter(({ g }) => g.visible && g.scale.x > 0.3 && Math.abs(g.position.y) < V * 0.5), mode: building ? 'building' : 'model' });
      post.material.uniforms.glow.value = on.bloom ?? 0;
      plain.value = !!on.plain;
      // lightning goes anywhere, and so do the letters of the name
      const cut = part && on.plain && cover === null ? part : null,
        dots = renderer.getPixelRatio();
      renderer.setRenderTarget(target);
      renderer.clear();
      if (cut) {
        target.scissor.set(...cut.map((v) => v * dots));
        target.scissorTest = true;
        renderer.setRenderTarget(target);
      }
      renderer.render(on.scene, gl.camera);
      target.scissorTest = false;
      light.draw(renderer, cut && cut.map((v) => v * dots));
      renderer.setScissorTest(!!cut);
      if (cut) renderer.setScissor(...cut);
      renderer.render(postScene, postCamera);
      renderer.setScissorTest(false);
    },
  };
}
const V3 = new THREE.Vector3(),
  FLAT = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false });
