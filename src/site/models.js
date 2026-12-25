// The eight project objects. Blender builds them and works out how much light
// reaches every corner (scripts/artwork/models.py); this file reads the result.
import * as THREE from 'three';

// what each colour is unless the page changes it with --m-<name>; the warm one always follows the page
export const COLOURS = { paper: '#f1eee7', ink: '#2b2b28', stone: '#a7a69b', sand: '#d8d0c1' };

/** Loads the shapes. The warm colour is shared by all of them, so that it can follow the page. Rejects when they can't be fetched, and the page then shows still pictures. */
export async function loadModels() {
  const res = await fetch('/models/models.bin');
  if (!res.ok) throw new Error(`Models: ${res.status}`);
  const buffer = await res.arrayBuffer();
  const start = 4 + new DataView(buffer).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, start - 4)));
  const light = await new THREE.TextureLoader().loadAsync('/models/light.webp');
  light.anisotropy = 4;
  const warm = new THREE.Color(),
    tints = Object.fromEntries(Object.entries(COLOURS).map(([k, v]) => [k, new THREE.Color(v)]));
  /** One project's object: { mesh, height, mats }. */
  const model = (slug) => {
    const m = head[slug];
    if (!m) throw new Error(`No model for "${slug}": add it to scripts/artwork/models.py`);
    // each corner is 16 bytes: position, normal, and its place in the light picture
    const at = start + m.at,
      geo = new THREE.BufferGeometry(),
      short = new THREE.InterleavedBuffer(new Int16Array(buffer, at, m.verts * 8), 8),
      byte = new THREE.InterleavedBuffer(new Int8Array(buffer, at, m.verts * 16), 16),
      unsigned = new THREE.InterleavedBuffer(new Uint16Array(buffer, at, m.verts * 8), 8);
    geo.setAttribute('position', new THREE.InterleavedBufferAttribute(short, 3, 0, true));
    geo.setAttribute('normal', new THREE.InterleavedBufferAttribute(byte, 3, 8, true));
    geo.setAttribute('uv', new THREE.InterleavedBufferAttribute(unsigned, 2, 6, true));
    geo.setIndex(new THREE.BufferAttribute(new Uint16Array(buffer, at + m.verts * 16, m.indices), 1));
    const mats = m.groups.map(([colour, first, count], i) => {
      geo.addGroup(first, count, i);
      // the bridge stands on terracotta, so its deck is paper
      const own = tints[colour] ?? (slug === 'intentbridge' ? tints.paper : warm);
      const mat = new THREE.MeshStandardMaterial({ roughness: 0.9, map: light });
      mat.color = own;
      return mat;
    });
    const mesh = new THREE.Mesh(geo, mats);
    mesh.scale.setScalar(4); // positions are stored as a quarter of their size
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.userData.colours = m.groups.map(([colour]) => colour);
    return { mesh, mats, height: m.height };
  };
  return Object.assign(model, { warm, tints });
}
