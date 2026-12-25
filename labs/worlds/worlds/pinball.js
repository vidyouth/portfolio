// Pinball: one long lacquered table. The letters of the name are targets, the projects stand on the bumpers, and scrolling fires the ball.
import * as THREE from 'three';
import LETTERS from '../data/letters.json';
import { capital, cards, clamp, hash, lens, mix, modelOf, smooth, still } from '../kit';
import { PROJECTS } from '../projects';
// [the lacquer, its second colour, the lamps]
const LOOKS = [['#d8121b', '#ffd21f', '#ffe9a0'], ['#0a56d6', '#ffcf1a', '#fff0a8'], ['#f5b400', '#e0202b', '#fff6d0'], ['#e21f6e', '#25d0e6', '#ffe0f0'], ['#07945a', '#ffd52e', '#e8ffd0'], ['#f0560e', '#1c4fd8', '#ffe6b0'], ['#6426c9', '#ffb81c', '#f3d6ff'], ['#0798a8', '#ff5136', '#dcfffb'], ['#c8102e', '#29a8ff', '#ffe9c0']];
const CREAM = '#fff3da', INK = '#14100e', GAP = 24, R = 0.36;
const side = (i) => (i % 2 ? 1 : -1), split = (name) => (name.includes(' ') ? name.split(' ') : name.split(/(?<=[a-z])(?=[A-Z])/)).map((s) => s.toUpperCase());

export default function pinball(root) {
  const gl = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); root.append(gl.domElement); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;
  const words = cards(root), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 1, 120), film = lens(gl, { gain: 0.12, cut: 0.8, expose: 1.12 }); scene.background = new THREE.Color('#0b0506'); scene.fog = new THREE.Fog('#0b0506', 40, 74);
  // a photographer's studio for the lacquer and the chrome to reflect
  const room = new THREE.Scene(), boxOf = (x, y, z, w, h, d, c, k) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) })); m.position.set(x, y, z); room.add(m); };
  room.background = new THREE.Color('#1a0f10'); boxOf(0, 9, 0, 3, 0.2, 14, '#fff', 7); boxOf(-7, 7, 0, 1.2, 0.2, 14, '#fff', 5); boxOf(7, 7, 0, 1.2, 0.2, 14, '#fff', 5); boxOf(0, 3, -10, 16, 2.4, 0.2, '#ffd9a8', 1.6); boxOf(0, 2, 10, 16, 1, 0.2, '#ff8a70', 1.1); boxOf(0, -6, 0, 30, 0.2, 30, '#7a1218', 0.7);
  const pm = new THREE.PMREMGenerator(gl), env = pm.fromScene(room, 0.02); scene.environment = env.texture; scene.environmentIntensity = 0.62; pm.dispose();
  const paint = (color, more) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.06, ...more }), chrome = new THREE.MeshStandardMaterial({ color: '#f2f4f8', roughness: 0.07, metalness: 1, envMapIntensity: 1.9 });
  const sun = new THREE.DirectionalLight('#fff4e2', 2.7); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03; Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 60 }); scene.add(sun, sun.target, new THREE.HemisphereLight('#fff6ea', '#3a1512', 0.55));
  const glow = new THREE.PointLight('#ffd890', 0, 16, 1.5); scene.add(glow);
  const mesh = (g, m, cast = true) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; return o; };
  const wet = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), mirror = new THREE.PerspectiveCamera(), U = { wet: { value: wet.texture }, res: { value: new THREE.Vector2(1, 1) } };

  /* ---- the printed table ---- */
  const PX = 52, TW = 40;
  function art(i, s, phone) {
    const [a, b] = LOOKS[i], el = document.createElement('canvas'); el.width = TW * PX; el.height = GAP * PX; const c = el.getContext('2d'); c.scale(PX, PX); c.fillStyle = a; c.fillRect(0, 0, TW, GAP); c.translate(TW / 2, GAP * 0.58);
    const disc = (x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }, line = (r, w, f, x, y) => { c.strokeStyle = f; c.lineWidth = w; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); };
    const bx = i ? (phone ? 0 : -s * 3.7) : 0, by = i ? (phone ? -2.6 : -2.2) : -9.5; const dark = '#' + new THREE.Color(a).multiplyScalar(0.55).getHexString();
    c.save();
    if (i % 4 === 0) { for (let k = 9; k > 0; k--) disc(bx, by, 2.6 + k * 1.7, k % 2 ? a : dark); } // rings
    else if (i % 4 === 1) { c.rotate(-0.62 * s); for (let k = -14; k < 14; k++) { c.fillStyle = k % 2 ? dark : a; c.fillRect(-40, k * 2.4, 80, 2.4); } } // broad stripes
    else if (i % 4 === 2) { c.rotate(0.5); for (let y = -18; y < 18; y++) for (let x = -20; x < 20; x++) if ((x + y) % 2) { c.fillStyle = dark; c.globalAlpha = clamp((Math.hypot(x, y) - 2) / 9) * 0.85; c.fillRect(x * 1.6, y * 1.6, 1.6, 1.6); } } // checks
    else { c.fillStyle = dark; for (let k = 0; k < 12; k++) { c.beginPath(); const x = -22 + k * 4; c.moveTo(x, -16); c.lineTo(x + 2, -16); c.lineTo(x - 2, -5); c.lineTo(x + 3, -5); c.lineTo(x - 6, 14); c.lineTo(x - 2.4, -1.4); c.lineTo(x - 7, -1.4); c.fill(); } } // bolts
    c.restore(); c.globalAlpha = 1;
    if (i) { disc(bx, by, 5, CREAM); disc(bx, by, 4.75, b); for (let k = 0; k < 24; k++) { const q = (k / 24) * 6.2832; c.fillStyle = k % 2 ? CREAM : INK; c.beginPath(); c.moveTo(bx, by); c.arc(bx, by, 4.3, q, q + 0.2618); c.fill(); } disc(bx, by, 3.75, a); line(3.75, 0.14, INK, bx, by); line(5, 0.1, INK, bx, by); }
    // a pinstripe either side, and stars where there is room
    for (const x of [-1, 1]) for (const [o, w, f] of [[0, 0.5, CREAM], [0, 0.26, b], [0.62, 0.1, CREAM]]) { c.strokeStyle = f; c.lineWidth = w; c.beginPath(); c.moveTo(x * (phone ? 5.4 : 11.6) + x * o, -16); c.lineTo(x * (phone ? 5.4 : 11.6) + x * o, 14); c.stroke(); }
    for (let k = 0; k < 16; k++) { const x = (hash(k + i * 31) - 0.5) * 22, y = (hash(k * 3 + i * 17) - 0.55) * 20, r = 0.16 + hash(k * 7) * 0.32; if (i && Math.hypot(x - bx, y - by) < 5.7) continue; c.fillStyle = k % 3 ? CREAM : b; c.beginPath(); for (let q = 0; q < 10; q++) { const an = (q / 10) * 6.2832 - 1.571, l = q % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(an) * l, y + Math.sin(an) * l); } c.fill(); }
    // the join with the next table: a chequered strip
    for (let q = 0; q < 2; q++) for (let k = 0; k < 80; k++) { c.fillStyle = (k + q) % 2 ? CREAM : INK; c.fillRect(-TW / 2 + k * 0.5, -GAP * 0.58 + q * 0.5, 0.5, 0.5); }
    const t = new THREE.CanvasTexture(el); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }
  const field = new THREE.PlaneGeometry(TW, GAP).rotateX(-Math.PI / 2).translate(0, 0, -GAP * 0.08); // the zone's own middle sits a little below the picture's
  const board = (map) => { const m = new THREE.MeshPhysicalMaterial({ map, roughness: 0.42, clearcoat: 0.8, clearcoatRoughness: 0.1, envMapIntensity: phone ? 0.16 : 0.42 }); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform sampler2D wet;uniform vec2 res;void main(){').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nvec2 sp=gl_FragCoord.xy/res;vec3 wr=textureLod(wet,sp,1.2).rgb;float fr=.10+.6*pow(1.-clamp(normalize(vViewPosition).y,0.,1.),4.)*0.+.10;totalEmissiveRadiance+=min(wr,vec3(1.5))*fr;'); }; const o = mesh(field, m, false); return o; };

  /* ---- parts ---- */
  const lampG = new THREE.CircleGeometry(0.3, 24).rotateX(-Math.PI / 2), arrowG = new THREE.ShapeGeometry(new THREE.Shape([[-0.34, 0], [0.34, 0], [0, 0.72]].map(([x, y]) => new THREE.Vector2(x, y)))).rotateX(-Math.PI / 2);
  const ringG = new THREE.RingGeometry(0.3, 0.38, 24).rotateX(-Math.PI / 2), lamps = [];
  const lamp = (g, x, z, i, n, turn, col) => { const m = new THREE.MeshBasicMaterial({ color: col }), o = new THREE.Mesh(turn == null ? lampG : arrowG, m); o.position.set(x, 0.02, z); if (turn != null) o.rotation.y = turn; else { const r = new THREE.Mesh(ringG, new THREE.MeshBasicMaterial({ color: INK })); r.position.set(x, 0.021, z); g.add(r); } g.add(o); lamps.push({ m, i, n, base: new THREE.Color(col) }); };
  const lathe = (pts) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 72);
  const skirt = lathe([[0, 0], [1.36, 0], [1.42, 0.06], [1.42, 0.16], [1.3, 0.24], [0.98, 0.34], [0.94, 0.8], [0, 0.8]]), cap = lathe([[0, 0.8], [1.2, 0.8], [1.3, 0.85], [1.32, 0.95], [1.24, 1.05], [0.5, 1.16], [0, 1.18]]), band = new THREE.TorusGeometry(1.12, 0.075, 14, 72).rotateX(Math.PI / 2);
  function bumper(i, slug, size, tall) {
    const [a, b] = LOOKS[i], g = new THREE.Group(), lit = paint(b, { emissive: b, emissiveIntensity: 0.25 }), ring = mesh(band, chrome); g.add(mesh(skirt, paint(CREAM)), mesh(cap, lit), ring); g.scale.setScalar(size); ring.position.y = 0.52;
    const src = modelOf(slug), geo = src.clone(), n = geo.attributes.tint.count, col = new Float32Array(n * 3), set = [a, CREAM, INK, b, '#f1cf9a'].map((c) => new THREE.Color(c)); for (let k = 0; k < n; k++) set[geo.attributes.tint.getX(k)].toArray(col, k * 3); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = mesh(geo, paint('#fff', { vertexColors: true, side: THREE.DoubleSide, roughness: 0.4, clearcoat: 0.6 })); m.scale.setScalar(Math.min(1.95, tall / src.height)); m.position.y = 1.14; g.add(m); return Object.assign(g, { lit, ring, model: m, hit: 0, size });
  }
  function letters(text, wide, high, deep, i) {
    const g = new THREE.Group(); let x = 0; const list = []; for (const ch of text) { const { shape, rings, w } = capital(LETTERS[ch]); list.push({ shape, rings, w, x }); x += w + 0.12; } const span = x - 0.12, k = Math.min(wide / span, high * 0.95), [a, b] = LOOKS[i];
    for (const l of list) { const face = paint(CREAM, { emissive: LOOKS[i][2], emissiveIntensity: 0, roughness: 0.3 }), geo = new THREE.ExtrudeGeometry(l.shape, { depth: 1, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.014, bevelSegments: 3 }).rotateX(-Math.PI / 2), m = mesh(geo, [face, paint(i === 0 || i === 8 ? b : a, { roughness: 0.3 })]); m.scale.set(k, deep, high); l.at = (l.x - span / 2) * k; m.position.set(l.at, 0, high / 2); Object.assign(l, { mesh: m, face, hit: 0, k, high }); g.add(m); }
    g.list = list; return g;
  }
  // score reels: one drum for each character
  const drumG = new THREE.CylinderGeometry(0.92, 0.92, 0.86, 40, 1, true).rotateZ(Math.PI / 2);
  const digits = (() => { const el = document.createElement('canvas'); el.width = 128; el.height = 1600; const c = el.getContext('2d'); c.fillStyle = CREAM; c.fillRect(0, 0, 128, 1600); c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 130px Any'; for (let n = 0; n < 10; n++) { c.save(); c.translate(64, 1600 - n * 160 - 80); c.scale(1, 1.1); c.fillText(n, 0, 6, 112); c.restore(); } const t = new THREE.CanvasTexture(el); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
  const plateOf = (ch) => { const el = document.createElement('canvas'); el.width = 128; el.height = 200; const c = el.getContext('2d'); c.fillStyle = CREAM; c.fillRect(0, 0, 128, 200); c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 130px Any'; c.fillText(ch, 64, 106, 116); const t = new THREE.CanvasTexture(el); t.colorSpace = THREE.SRGBColorSpace; return t; };
  function reels(i, figure) {
    const g = new THREE.Group(), chars = [...figure.replace(/\s/g, '')], widths = chars.map((c) => (/\d/.test(c) ? 0.96 : /[.,]/.test(c) ? 0.42 : 0.9)), span = widths.reduce((s, w) => s + w, 0); let x = -span / 2; const drums = [];
    const frame = new THREE.Shape([[-span / 2 - 0.42, -1.12], [span / 2 + 0.42, -1.12], [span / 2 + 0.42, 1.12], [-span / 2 - 0.42, 1.12]].map(([u, v]) => new THREE.Vector2(u, v))); frame.holes.push(new THREE.Path([[-span / 2 - 0.05, -0.72], [-span / 2 - 0.05, 0.72], [span / 2 + 0.05, 0.72], [span / 2 + 0.05, -0.72]].map(([u, v]) => new THREE.Vector2(u, v))));
    const f = mesh(new THREE.ExtrudeGeometry(frame, { depth: 0.3, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.07, bevelSegments: 4 }), paint(LOOKS[i][1])); g.add(f); const trim = mesh(new THREE.BoxGeometry(span + 0.7, 2.1, 0.9), paint(INK)); trim.position.z = -1.0; g.add(trim);
    chars.forEach((c, n) => { const w = widths[n], digit = /\d/.test(c); let o; if (digit) { o = mesh(drumG, new THREE.MeshStandardMaterial({ map: digits, roughness: 0.5 }), false); const uv = drumG.attributes.uv; if (!drumG.turned) { for (let q = 0; q < uv.count; q++) { const u = uv.getX(q), v = uv.getY(q); uv.setXY(q, 1 - v, u); } drumG.turned = true; } drums.push({ o, d: +c, n: drums.length }); o.position.set(x + w / 2, 0, -0.72); } else { o = mesh(new THREE.PlaneGeometry(w - 0.05, 1.5), new THREE.MeshStandardMaterial({ map: plateOf(c), roughness: 0.5 }), false); if (w < 0.5) { o.material.map.repeat.x = 0.42; o.material.map.offset.x = 0.29; } o.position.set(x + w / 2, 0, 0.16); } g.add(o); x += w; });
    g.span = span + 0.84; g.drums = drums; return g;
  }

  /* ---- the ball ---- */
  const ball = mesh(new THREE.SphereGeometry(R, 48, 32), chrome); scene.add(ball);
  const trail = Array.from({ length: 9 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(R * (1 - i * 0.08), 20, 14), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.2 * (1 - i / 9), depthWrite: false })); scene.add(m); return m; }), past = trail.map(() => new THREE.Vector3());
  words.list[0].querySelector('.intro p').insertAdjacentHTML('afterend', '<p class="hint">Click or tap left and right to flip.</p>');
  let zones = [], paths = [], W = 1, H = 1, phone = null, play = null, flips = [], clock = 0;

  /** The opening: your name as targets, three bumpers, two flippers and a ball that really bounces. */
  function cover(g) {
    const hw = phone ? 4.5 : 9, y0 = phone ? 4.7 : 4.1, high = phone ? 2.7 : 3.7, name = letters('VIDYUTH', hw * 1.72, high, 0.75, 0); name.position.z = -(y0 + high / 2); g.add(name);
    const pops = (phone ? [[-2.3, 10.2, 0.72], [2.3, 10.2, 0.72], [0, 12.7, 0.8]] : [[-5, 10.9, 1.12], [0, 11.7, 1.2], [5, 10.9, 1.12]]).map(([x, y, s], n) => { const b = bumper(0, PROJECTS[[1, 6, 0][n]].slug, s, 2.1); b.position.set(x, 0, -y); g.add(b); return { x, y, r: s * 1.42, b }; });
    const top = phone ? 15 : 15.2, px = phone ? 1.95 : 2.35, len = phone ? 1.45 : 1.8, fy = phone ? 1.7 : 1.15;
    // walls: a chrome rail right round, then rubber lanes down to the flippers
    const rail = (pts, r, m) => { const c = new THREE.CatmullRomCurve3(pts.map(([x, y, h = 0.42]) => new THREE.Vector3(x, h, -y)), false, 'centripetal'); return mesh(new THREE.TubeGeometry(c, 120, r, 14), m); };
    const arch = [[-hw, 3.4]]; for (let k = 0; k <= 12; k++) { const q = Math.PI - (k / 12) * Math.PI; arch.push([Math.cos(q) * hw, top - 4 + Math.sin(q) * 4]); } arch.push([hw, 3.4]); g.add(rail(arch, 0.17, chrome));
    const walls = []; for (let k = 1; k < arch.length; k++) walls.push([...arch[k - 1], ...arch[k]]);
    for (const s of [-1, 1]) { const w = [s * hw, 3.4, s * px, fy + 0.25]; walls.push(w); const l = mesh(new THREE.CapsuleGeometry(0.2, Math.hypot(w[2] - w[0], w[3] - w[1]), 8, 16).rotateZ(Math.PI / 2), paint(LOOKS[0][1])); l.position.set((w[0] + w[2]) / 2, 0.42, -(w[1] + w[3]) / 2); l.rotation.y = Math.atan2(w[3] - w[1], w[2] - w[0]); g.add(l); }
    flips = [-1, 1].map((s) => { const piv = new THREE.Group(), sh = new THREE.Shape(); sh.absarc(0, 0, 0.34, Math.PI / 2, -Math.PI / 2, false); sh.lineTo(len, -0.17); sh.absarc(len, 0, 0.17, -Math.PI / 2, Math.PI / 2, false); sh.lineTo(0, 0.34); const e = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.42, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, curveSegments: 20 }).rotateX(-Math.PI / 2), [paint(CREAM), paint(LOOKS[0][1])]); const pin = mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.16, 24), chrome); pin.position.y = 0.52; e.position.y = 0.12; piv.add(e, pin); piv.position.set(s * px, 0, -fy); g.add(piv); return { s, x: s * px, y: fy, len, a: 0, v: 0, up: 0, piv }; });
    for (let k = 0; k < 7; k++) { lamp(g, (k - 3) * (hw * 0.235), -(y0 - 0.75), 0, k, null, LOOKS[0][2]); if (Math.abs(k - 3) < 3) lamp(g, (k - 3) * (hw * 0.235), -(y0 + high + 0.35), 0, k + 3, 0, LOOKS[0][1]); }
    play = { hw, top, walls, pops, name, y0, high, b: { x: hw * 0.5, y: top - 2, vx: -5, vy: 0 }, score: 0, idle: 0, rest: 0 };
  }
  function near(x, y, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay, k = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)); return [x - ax - dx * k, y - ay - dy * k, k]; }
  function bounce(b, dx, dy, r, give, kick = 0) { const d = Math.hypot(dx, dy) || 1e-4; if (d >= r) return false; const nx = dx / d, ny = dy / d, v = b.vx * nx + b.vy * ny; b.x += nx * (r - d); b.y += ny * (r - d); if (v < 0) { b.vx -= (1 + give) * v * nx; b.vy -= (1 + give) * v * ny; } b.vx += nx * kick; b.vy += ny * kick; return true; }
  function step(dt) {
    const { b, walls, pops, name, hw, top } = play; b.vy -= 13 * dt; const sp = Math.hypot(b.vx, b.vy); if (sp > 21) { b.vx *= 21 / sp; b.vy *= 21 / sp; } b.x += b.vx * dt; b.y += b.vy * dt;
    for (const w of walls) { const [dx, dy] = near(b.x, b.y, ...w); bounce(b, dx, dy, R + 0.2, 0.45); }
    for (const q of pops) if (bounce(b, b.x - q.x, b.y - q.y, R + q.r, 0.4, 0) && q.b.hit < 0.8) { const d = Math.hypot(b.x - q.x, b.y - q.y); b.vx += ((b.x - q.x) / d) * 7; b.vy += ((b.y - q.y) / d) * 7; q.b.hit = 1; play.score += 100; }
    for (const l of name.list) {
      const u0 = (b.x - l.at) / l.k, v0 = (b.y - play.y0) / l.high; if (u0 < -0.4 || u0 > l.w + 0.4 || v0 < -0.3 || v0 > 1.3) continue; let best = null, bd = 1e9, on = false;
      for (const r of l.rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const n = near(b.x, b.y, l.at + r[j].x * l.k, play.y0 + r[j].y * l.high, l.at + r[i].x * l.k, play.y0 + r[i].y * l.high), d = Math.hypot(n[0], n[1]); if (d < bd) { bd = d; best = n; } if (r[i].y > v0 !== r[j].y > v0 && u0 < ((r[j].x - r[i].x) * (v0 - r[i].y)) / (r[j].y - r[i].y) + r[i].x) on = !on; }
      if (on) { b.x -= best[0] * 1.02; b.y -= best[1] * 1.02; const k = 1 / (bd || 1); best = [-best[0] * k * 0.01, -best[1] * k * 0.01]; }
      if (bounce(b, best[0], best[1], R + 0.03, 0.55)) { if (l.hit < 0.6) { play.score += 10; const s = Math.hypot(b.vx, b.vy); if (s < 4) { b.vx += (hash(clock * 7) - 0.5) * 6; b.vy += 3; } } l.hit = 1; }
    }
    for (const f of flips) {
      const want = f.up > 0 ? 0.52 : -0.46, was = f.a; f.a += clamp(want - f.a, -dt * 17, dt * 17); f.v = (f.a - was) / dt; f.up -= dt; const ex = f.x - f.s * Math.cos(f.a) * f.len, ey = f.y + Math.sin(f.a) * f.len, [dx, dy, k] = near(b.x, b.y, f.x, f.y, ex, ey), d = Math.hypot(dx, dy);
      if (d < R + 0.28 - k * 0.1) { const lift = f.v > 1; bounce(b, dx, dy, R + 0.28 - k * 0.1, lift ? 0.2 : 0.3); if (lift) { b.vx += (dx / d) * f.v * 0.5 * (0.4 + k); b.vy += Math.abs(f.v) * (0.5 + 0.55 * k); } }
      if (play.idle <= 0 && b.vy < 1 && b.y < f.y + 0.72 && b.y > f.y - 0.5 && Math.sign(b.x) === f.s && Math.abs(b.x) < Math.abs(f.x) - 0.45) f.up = 0.16;
    }
    // never let it settle in the crook of a letter: the table kicks it back into play
    play.rest = Math.hypot(b.vx, b.vy) < 1.6 ? play.rest + dt : Math.max(0, play.rest - dt); if (play.rest > 0.22) { play.rest = 0; b.vy = 11 + hash(clock) * 4; b.vx = (hash(clock * 3) - 0.5) * 15; }
    if (b.y < -1.6 || Math.abs(b.x) > hw + 1.5 || b.y > top + 1.5) Object.assign(b, { x: hw * 0.55, y: top - 2.2, vx: -4 - hash(clock) * 5, vy: 0 });
  }
  const flip = (s) => { for (const f of flips) if (f.s === s) f.up = 0.17; if (play) play.idle = 12; };
  const onKey = (e) => { const k = e.key.toLowerCase(); if (k === 'z' || k === 'a') flip(-1); if (k === '/' || k === 'm' || k === 'd') flip(1); }, onTap = (e) => flip(e.clientX < W / 2 ? -1 : 1); addEventListener('keydown', onKey); gl.domElement.addEventListener('pointerdown', onTap);

  function build() {
    for (const z of zones) { scene.remove(z); z.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); z.art.dispose(); } for (const p of paths) scene.remove(p.wires); zones = []; paths = []; lamps.length = 0;
    LOOKS.forEach((look, i) => {
      const g = new THREE.Group(), s = side(i), P = PROJECTS[i - 1]; g.art = art(i, s, phone); const table = board(g.art); g.table = table; g.add(table); g.position.z = -i * GAP; scene.add(g); zones.push(g); if (!i) { cover(g); return; }
      const lines = phone && P.name.length > 6 ? split(P.name) : [P.name.toUpperCase().replace(' ', '')], long = !phone && P.name.includes(' ') ? split(P.name) : null; g.drops = [];
      if (long) { const all = P.name.toUpperCase(), n = letters(all.replace(' ', ''), 15.2, 3, 0.8, i); const cut = all.indexOf(' '); n.list.forEach((l, q) => { l.mesh.scale.x *= 0.95; l.mesh.position.x = l.at * 0.95 + (q < cut ? -0.3 : 0.45); }); n.position.set(0, 0, 3.5); g.add(n); g.drops.push(...n.list); }
      else lines.forEach((text, q) => { const h = phone ? (lines.length > 1 ? 1.75 : 2.3) : 3.1, n = letters(text, phone ? 8.3 : 15.6, h, phone ? 0.6 : 0.8, i); n.position.set(0, 0, phone ? 4.1 + q * 2.05 - (lines.length - 1) * 0.4 : 3.5); g.add(n); g.drops.push(...n.list); });
      const b = bumper(i, P.slug, phone ? 1.75 : 2, 1.7); b.position.set(phone ? 0 : -s * 3.7, 0, phone ? -0.6 : -0.3 - 2.2 + 0.3); g.add(b); g.pop = b;
      const r = reels(i, P.figure), k = phone ? Math.min(1.25, 7.6 / r.span) : Math.min(1.75, 8 / r.span); r.scale.setScalar(k); r.position.set(phone ? 0 : s * 4.6, 1.12 * k + 0.1, phone ? -7 : -4.1); r.rotation.x = -0.42; g.add(r); g.reels = r;
      const lx = phone ? 0 : s * 4.6; for (let q = 0; q < 5; q++) { if (!phone) lamp(g, lx + (q - 2) * 1.05, -0.2, i, q, 0, look[2]); lamp(g, (q - 2) * (phone ? 1.7 : 3.2), phone ? 6.95 : 4.35 + 1.2, i, q + 2, null, look[1]); }
    });
    for (let i = 0; i < 8; i++) {
      const s = side(i + 1), hw = phone ? 4.9 : 10.6, z0 = -i * GAP, z1 = -(i + 1) * GAP, a = rest(i), b = rest(i + 1), pts = i ? [a, [a[0] + (-s * hw - a[0]) * 0.6, 1, z0 + 0.6], [-s * hw, 1.5, z0 - 2.5]] : [[phone ? 3 : 6, 1.6, -15.2]]; pts.push([-s * hw, 1.7, z0 - GAP * 0.5], [-s * hw, 1.3, z1 + 3.4], [-s * hw * 0.8, 0.9, z1 + 1.5], [(b[0] - s * hw * 0.8) / 2, 0.5, z1 + (phone ? 1.95 : 1.15)], b);
      const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal'), wires = new THREE.Group(); c.arcLengthDivisions = 200; const from = i ? 0.14 : 0.02, bit = Array.from({ length: 40 }, (_, q) => mix(from, 0.8, q / 39)); for (const o of [-1, 1]) { const line = bit.map((u) => { const p = c.getPointAt(u), t = c.getTangentAt(u); return new THREE.Vector3(p.x - t.z * o * R * 0.85, Math.max(0.08, p.y - R * 0.72), p.z + t.x * o * R * 0.85); }); wires.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line), 120, 0.055, 8), chrome)); }
      for (let q = 3; q < 40; q += 6) { const p = c.getPointAt(bit[q]), h = p.y - R * 0.72; if (h > 0.4) { const l = mesh(new THREE.CylinderGeometry(0.05, 0.05, h, 10), chrome); l.position.set(p.x, h / 2, p.z); wires.add(l); } } scene.add(wires); paths.push({ c, wires });
    }
  }
  const rest = (i) => (phone ? [3.6 * side(i), R, -i * GAP + 1.9] : [1.55 * side(i), R, -i * GAP + 0.9]);
  const view = (i, mouse) => { const asp = W / H, wide = phone ? 10.4 : Math.max(i ? 20.4 : 21, (i ? 13.8 : 13.2) * asp), tilt = i ? (phone ? 0.92 : 0.8) : phone ? 1.02 : 0.98, dist = wide / 2 / (Math.tan((15 * Math.PI) / 180) * asp), yaw = (i ? (phone ? side(i) * 0.05 : i % 2 ? -0.24 : -0.1) : 0) + mouse.x * 0.07; const look = new THREE.Vector3(0, 0, -i * GAP + (i ? (phone ? 2 : 0.35) : phone ? -4.9 : -7.2)); return { look, pos: new THREE.Vector3(look.x + Math.sin(yaw) * Math.cos(tilt) * dist, Math.sin(tilt + mouse.y * 0.03) * dist, look.z + Math.cos(yaw) * Math.cos(tilt) * dist) }; };
  const at = new THREE.Vector3(), C1 = new THREE.Color(), was = new THREE.Vector3();
  return {
    resize(v) { const change = phone !== v.phone; ({ W, H, phone } = v); if (change) build(); const d = Math.min(v.dpr, 1.6), w = Math.round(W * d), h = Math.round(H * d); gl.setPixelRatio(d); gl.setSize(W, H, false); film.size(w, h); wet.setSize(w >> 1, h >> 1); U.res.value.set(w, h); cam.aspect = W / H; cam.updateProjectionMatrix(); const far = view(0, { x: 0, y: 0 }).pos.length(); scene.fog.near = far * 1.12; scene.fog.far = far * 1.12 + 34; },
    frame({ p, mouse, t, dt = 0.016, age }) {
      const i = Math.min(8, Math.floor(p)), j = Math.min(8, i + 1), k = clamp(p - i), live = still ? 0 : 1, m = still ? { x: 0, y: 0 } : mouse; clock = t;
      zones.forEach((z, n) => { z.visible = Math.abs(n - p) < 1.7; }); paths.forEach((q, n) => { q.wires.visible = Math.abs(n + 0.5 - p) < 1.7; });
      // the ball: free on the opening table, on the rails between projects
      if (i === 0 && k < 0.02) { if (live) { play.idle -= dt; const n = 5; for (let q = 0; q < n; q++) step(Math.min(dt, 0.034) / n); } at.set(play.b.x, R, -play.b.y); play.leave = null; }
      else if (k === 0) at.set(...rest(i)); else { paths[i].c.getPointAt(clamp((k - 0.04) / 0.9), at); if (!i) { play.leave ??= new THREE.Vector3(play.b.x, R, -play.b.y); at.lerp(play.leave, 1 - smooth(k / 0.16)); } }
      at.y = Math.max(at.y, R); ball.position.copy(at); const fast = at.distanceTo(was); if (fast > 7) past.forEach((q) => q.copy(at)); was.copy(at); for (let q = past.length - 1; q > 0; q--) past[q].lerp(past[q - 1], 0.6); past[0].lerp(at, 0.7); trail.forEach((o, q) => { o.position.copy(past[q]); o.visible = live && past[0].distanceTo(past[8]) > 0.25; });
      // the camera chases the ball, then settles
      const a = view(i, m), b = view(j, m), e = smooth(k), mid = Math.sin(Math.PI * k) ** 2; cam.position.lerpVectors(a.pos, b.pos, e); const look = a.look.lerp(b.look, e); cam.position.y -= mid * cam.position.y * 0.34; look.x += (at.x - look.x) * mid * 0.4; cam.position.x += at.x * mid * 0.35; const land = still ? 0 : Math.max(0, 1 - age / 1.5) ** 3; cam.position.y += land * 14; cam.position.z += land * 5; if (land) look.y += Math.sin(age * 60) * 0.1 * land; cam.lookAt(look); cam.rotateZ(mid * 0.12 * side(i) + land * 0.25); cam.updateMatrixWorld();
      sun.target.position.set(0, 0, look.z - 1); sun.position.set(-9, 22, look.z + 8); const now = Math.round(p);
      for (const l of play.name.list) { l.hit = Math.max(0, l.hit - dt * 1.6); const intro = still ? 0 : Math.max(0, 1 - Math.abs(age - 0.5 - l.x * 0.12) * 3); l.face.emissiveIntensity = l.hit * 1.1 + intro * 1.4; l.mesh.scale.y = 0.75 * (1 - 0.35 * l.hit ** 3) * (still ? 1 : Math.max(0.02, smooth((age - 0.35 - l.x * 0.1) * 3))); l.face.color.set(CREAM).lerp(C1.set(LOOKS[0][1]), l.hit); }
      for (const q of play.pops) { q.b.hit = Math.max(0, q.b.hit - dt * 3.2); q.b.lit.emissiveIntensity = 0.25 + q.b.hit * 1.8; q.b.ring.position.y = 0.52 - q.b.hit * 0.24; q.b.model.position.y = 1.14 + Math.sin(q.b.hit * 3.14) * 0.14; q.b.model.rotation.y = t * 0.25 * live + q.x; }
      for (const f of flips) f.piv.rotation.y = f.s < 0 ? f.a : Math.PI - f.a;
      zones.forEach((z, n) => {
        if (!n || !z.visible) return; const d = p - n, before = clamp(1 + d), gone = clamp(d); z.drops.forEach((l, q) => { const up = d <= 0 ? smooth((before - 0.7 - (q / z.drops.length) * 0.16) / 0.13) : 1 - smooth((gone - 0.05 - (q / z.drops.length) * 0.12) / 0.1), f = d <= 0 ? clamp(1 - Math.abs(before - 0.84 - (q / z.drops.length) * 0.16) * 14) : 0, wave = live && d === 0 ? Math.max(0, Math.sin(t * 1.7 - q * 0.55)) ** 12 * 0.35 : 0; l.mesh.visible = up > 0.01; l.mesh.scale.y = (phone ? 0.6 : 0.8) * Math.max(0.03, up); l.face.emissiveIntensity = f * 1.3 + wave; });
        const hit = clamp(1 - Math.abs(d + 0.07) * 9); z.pop.lit.emissiveIntensity = 0.3 + hit * 1.8 + (live ? 0.12 * Math.sin(t * 3) : 0); z.pop.ring.position.y = 0.52 - hit * 0.22; z.pop.model.rotation.y = 0.55 + d * 3 + Math.sin(t * 0.5) * 0.3 * live;
        z.reels.drums.forEach(({ o, d: digit, n: q }) => { const spin = d <= 0 ? (1 - clamp((before - 0.45) / (0.42 + q * 0.03))) * (2 + q) : 0; o.rotation.x = -((9.5 - digit) / 10 + spin) * Math.PI * 2; });
      });
      for (const l of lamps) { const on = still ? 1 : 0.5 + 0.5 * Math.sin(t * 5 - l.n * 0.9); l.m.color.copy(l.base).multiplyScalar(0.45 + 1.9 * on ** 4 * (Math.abs(l.i - p) < 1 ? 1 : 0.3)); }
      glow.position.set(at.x, 1.8, at.z); glow.intensity = 5 + mid * 26; glow.color.set(LOOKS[now][2]);
      mirror.projectionMatrix.copy(cam.projectionMatrix); mirror.projectionMatrixInverse.copy(cam.projectionMatrixInverse); mirror.matrixAutoUpdate = mirror.matrixWorldAutoUpdate = false; mirror.matrixWorld.makeScale(1, -1, 1).multiply(cam.matrixWorld); mirror.matrixWorldInverse.copy(mirror.matrixWorld).invert();
      zones.forEach((z) => { z.table.visible = false; }); trail.forEach((o) => { o.wasOn = o.visible; o.visible = false; }); gl.setRenderTarget(wet); gl.render(scene, mirror); zones.forEach((z) => { z.table.visible = true; }); trail.forEach((o) => { o.visible = o.wasOn; });
      film.draw(scene, cam, t); words.show(p, 0.1);
    },

    /** Plays the opening table for `secs` without drawing, and reports what happened. */
    test({ secs = 60 } = {}) { let low = 0, lost = 0, far = 0; for (let n = 0; n < secs * 300; n++) { clock += 1 / 300; const y = play.b.y; step(1 / 300); for (const f of play.pops) f.b.hit = Math.max(0, f.b.hit - 0.011); for (const l of play.name.list) l.hit = Math.max(0, l.hit - 0.0055); if (y < -1 && play.b.y > 3) lost++; if (Math.hypot(play.b.vx, play.b.vy) < 0.4) low++; far = Math.max(far, Math.abs(play.b.x)); } console.log(JSON.stringify({ score: play.score, lost, slow: low / 300, far, x: play.b.x, y: play.b.y })); },
    destroy() { removeEventListener('keydown', onKey); scene.traverse((o) => { o.geometry?.dispose(); [o.material].flat().forEach((m) => { m?.map?.dispose(); m?.dispose(); }); }); env.dispose(); wet.dispose(); film.dispose(); gl.dispose(); gl.forceContextLoss(); },
  };
}
