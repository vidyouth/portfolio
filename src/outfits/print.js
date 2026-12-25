// A printed picture of a model: flat inks and hard light, on a clear ground.
import * as THREE from 'three';

/** Returns print(geometry, size, { inks: [light, middle, dark, spot], turn, tilt, lines }) → canvas, and a way to put the press away. */
export function press() {
  const gl = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  gl.setPixelRatio(1);
  gl.outputColorSpace = THREE.LinearSRGBColorSpace;
  gl.setClearColor(0, 0);
  const ink = (c) => new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace);
  function print(g, size, { inks, turn = 0.7, tilt = 0.55, lines = 0 }) {
    gl.setSize(size, size, false);
    const m = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
      uniforms: { inks: { value: inks.map(ink) }, lines: { value: lines } },
      vertexShader:
        'attribute float tint;varying float vT;varying vec3 vN,vP;void main(){vT=tint;vN=normal;vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform vec3 inks[4];uniform float lines;varying float vT;varying vec3 vN,vP;void main(){vec3 n=normalize(vN);float l=n.y>.5?1.:n.z>.3?.5:n.x>.3?.18:.3;
 vec3 c=l>.8?inks[0]:l>.4?inks[1]:inks[2];if(vT<.5)c=l>.4?inks[3]:mix(inks[3],inks[2],.55);if(vT>1.5&&vT<2.5)c=inks[2];
 if(lines>0.&&l<.8&&vT>.5){float s=fract((vP.y+vP.x*.4)*lines);c=s<mix(.25,.7,1.-l)?inks[2]:inks[0];}gl_FragColor=vec4(c,1.);}`,
    });
    const mesh = new THREE.Mesh(g, m),
      rim = new THREE.LineSegments(new THREE.EdgesGeometry(g, 30), new THREE.LineBasicMaterial({ color: ink(inks[2]) })),
      inner = new THREE.Group().add(mesh, rim),
      all = new THREE.Group().add(inner);
    inner.rotation.y = turn;
    all.rotation.x = tilt;
    all.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(mesh, true),
      c = box.getCenter(new THREE.Vector3()),
      r = Math.max(box.max.x - box.min.x, box.max.y - box.min.y) / 1.96;
    gl.render(new THREE.Scene().add(all), new THREE.OrthographicCamera(c.x - r, c.x + r, c.y + r, c.y - r, -9, 9));
    const out = document.createElement('canvas');
    out.width = out.height = size;
    out.getContext('2d').drawImage(gl.domElement, 0, 0);
    for (const x of [m, rim.geometry, rim.material]) x.dispose();
    return out;
  }
  return {
    print,
    close() {
      gl.dispose();
      gl.forceContextLoss();
    },
  };
}
