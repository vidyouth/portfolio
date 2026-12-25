// The way back to Original: the old page lies down in the 3D scene and becomes one of the building's floors.
import * as THREE from 'three';
import { modelShape } from '../outfits/shapes';
import { PLAN } from './ways';

const mix = (a, b, k) => a + (b - a) * k,
  NONE = new THREE.Quaternion(),
  UP = new THREE.Vector3(),
  SPOT = new THREE.Vector3();

/** The slab of a floor: how high it is, and its edges as [left, right, front, back]. */
function slab(mesh) {
  const { position: at, normal } = modelShape(mesh).attributes,
    levels = {},
    size = ([a, b, c, d]) => (b - a) * (d - c);
  for (let i = 0; i < at.count; i++) {
    if (normal.getZ(i) < 0.9) continue;
    const x = at.getX(i),
      y = at.getY(i),
      l = (levels[at.getZ(i).toFixed(2)] ??= [9, -9, 9, -9]);
    l.splice(0, 4, Math.min(l[0], x), Math.max(l[1], x), Math.min(l[2], y), Math.max(l[3], y));
  }
  const [z, box] = Object.entries(levels).sort((a, b) => size(b[1]) - size(a[1]) || a[0] - b[0])[0];
  return { z: +z, box };
}

/** `gl` is the 3D scene of main.js, `picture` the old page, `slot` the floor it becomes. */
export function plan(gl, bodies, picture, slot) {
  const map = Object.assign(new THREE.CanvasTexture(picture), {
    colorSpace: THREE.SRGBColorSpace,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
    anisotropy: gl.renderer.capabilities.getMaxAnisotropy(),
  });
  const U = { map: { value: map }, crop: { value: new THREE.Vector2(1, 1) }, fade: { value: 1 } };
  const sheet = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShaderMaterial({
      uniforms: U,
      transparent: true,
      side: THREE.DoubleSide,
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform sampler2D map;uniform vec2 crop;uniform float fade;varying vec2 vUv;void main(){gl_FragColor=vec4(texture2D(map,(vUv-.5)*crop+.5).rgb,fade);
#include <colorspace_fragment>
}`,
    }),
  );
  sheet.castShadow = true;
  sheet.frustumCulled = false;
  gl.scene.add(sheet);
  const { z, box } = slab(bodies[slot].mesh),
    [a, b, c, d] = box;
  let now = PLAN.floors(0);
  return {
    /** Sets the clock. Returns how much of the words around the building can be seen. */
    at(T) {
      now = PLAN.floors(T);
      return now.words;
    },
    /** Moves the floors, once the site has put them in their places. `W` and `H` are the size of the screen in units. */
    move(W, H) {
      const { page: k, open, grow } = now;
      for (const o of bodies) {
        o.g.position.addScaledVector(UP.set(0, 0, 1).applyQuaternion(o.g.quaternion), (slot - o.i) * open * 4.6 * o.k);
        if (o.i === slot) {
          o.g.visible = grow > 0.002;
          o.mesh.scale.z *= Math.max(0.001, grow);
        }
        o.g.updateMatrixWorld();
      }
      const o = bodies[slot],
        far = gl.camera.position.z,
        near = 1.5,
        start = (far - near) / far,
        wide = (W * start) ** (1 - k) * ((b - a) * o.k) ** k,
        high = (H * start) ** (1 - k) * ((d - c) * o.k) ** k,
        asp = wide / high,
        page = W / H;
      SPOT.set((a + b) / 2, (c + d) / 2, z * o.lift * grow + 0.006).applyMatrix4(o.g.matrixWorld);
      sheet.position.set(SPOT.x * k, SPOT.y * k, mix(near, SPOT.z, k));
      sheet.quaternion.slerpQuaternions(NONE, o.g.quaternion, k);
      sheet.scale.set(wide, high, 1);
      U.crop.value.set(Math.min(1, asp / page), Math.min(1, page / asp));
      U.fade.value = 1 - Math.min(1, grow * 1.6);
      sheet.visible = grow < 1;
    },
    remove() {
      gl.scene.remove(sheet);
      map.dispose();
      sheet.geometry.dispose();
      sheet.material.dispose();
    },
  };
}
