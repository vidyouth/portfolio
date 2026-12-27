// Light spilling over the edges of bright things. It is soft, so it is worked out in a picture a quarter as wide and as high,
// which takes a sixteenth of the time, and the look then adds that picture to its own.
import * as THREE from 'three';

/**
 * `map` is the finished scene, with smaller copies of itself (mipmaps). `take` is GLSL: what counts of a colour `c`.
 * The look reads `texture` where it needs the light.
 */
export function halo(map, take, uniforms = {}) {
  const small = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }),
    asp = { value: 1 };
  const quad = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      blending: THREE.NoBlending,
      uniforms: { map: { value: map }, asp, ...uniforms },
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `varying vec2 vUv;uniform sampler2D map;uniform float asp;
${take}
void main(){vec3 s=vec3(0.);for(int l=0;l<5;l++){float L=float(l)+2.,p=exp2(L)*.0007;vec3 k=vec3(0.);for(int i=0;i<4;i++){float a=float(i)*1.5708+L*.6;k+=take(textureLod(map,vUv+vec2(cos(a)/asp,sin(a))*p,L).rgb);}s+=ring(k,float(l));}gl_FragColor=vec4(s,1.);}`,
    }),
  );
  quad.frustumCulled = false;
  const scene = new THREE.Scene().add(quad),
    camera = new THREE.Camera();
  return {
    texture: small.texture,
    size(w, h) {
      small.setSize(Math.max(1, Math.ceil(w / 4)), Math.max(1, Math.ceil(h / 4)));
      asp.value = w / h;
    },
    /** `part` is the piece of the picture that is needed: [left, bottom, width, height] in its dots. */
    draw(gl, part) {
      if (part) small.scissor.set(...part.map((v, i) => (i < 2 ? Math.floor(v / 4) : Math.ceil(v / 4) + 1)));
      small.scissorTest = !!part;
      gl.setRenderTarget(small);
      gl.render(scene, camera);
      gl.setRenderTarget(null);
    },
    dispose() {
      small.dispose();
      quad.geometry.dispose();
      quad.material.dispose();
    },
  };
}
