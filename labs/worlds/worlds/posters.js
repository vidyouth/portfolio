// Posters: an endless wall you drag in any direction. Every project has its own poster; pull one off to read it.
import * as THREE from 'three';
import { INTRO, LINE, PROJECTS } from '../projects';
import { clamp, make, mix, print, set, still } from '../kit';
const RED = '#ff3a1c', CREAM = '#f5eddb', INK = '#121110', BLUE = '#2140ff', PINK = '#ffb1c6', GOLD = '#ffc21a', TAU = Math.PI * 2, PW = 900, PH = 1200;
const anton = (px) => `${px}px Anton`, abril = (px) => `${px}px Abril`, any = (px) => `900 ${px}px Any`, wide = (px) => `900 expanded ${px}px Any`, thin = (px) => `900 condensed ${px}px Any`, sans = (px) => `700 ${px}px Heros`, text = (px) => `400 ${px}px Heros`;
const fill = (c, colour, x = 0, y = 0, w = PW, h = PH) => { c.fillStyle = colour; c.fillRect(x, y, w, h); };
const disc = (c, colour, x, y, r) => { c.fillStyle = colour; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
const block = (c, font, s, x, y, w, h) => set(c, font, s, x, y, w, h, { stretch: true });
const small = (c, colour, i, x = 44, y = PH - 44, right = false) => { const p = PROJECTS[i]; c.fillStyle = colour; c.font = sans(25); c.textAlign = 'left'; c.fillText(p.kind, x, y); if (!right) { c.textAlign = 'right'; c.fillText(p.when, PW - 44, y); c.textAlign = 'left'; } };
export const Q = 1.7, SIZE = [PW * Q, PH * Q];
const pic = (slug, size, o) => print(slug, Math.round(size * Q), o); // pictures drawn at the size they are printed
export const SHEETS = [
  (c) => { fill(c, RED); c.fillStyle = INK; block(c, any, 'VID', 34, 34, PW - 68, 360); block(c, any, 'YU', 34, 420, PW - 68, 360); block(c, any, 'TH', 34, 806, PW - 68, 360); disc(c, CREAM, 450, 600, 262); c.drawImage(pic('hackforge', 900, { inks: [CREAM, '#fff', INK, RED], lines: 9 }), 180, 290, 540, 540); },
  (c) => { fill(c, CREAM); disc(c, RED, 560, 420, 400); c.drawImage(pic('referrai', 1000, { inks: ['#fff', '#fff', INK, INK], lines: 14, turn: 0.75 }), 30, 60, 860, 860); c.fillStyle = INK; set(c, abril, 'ReferrAI', 40, 872, 820, 210); c.font = sans(25); c.fillText(PROJECTS[0].kind, 44, 1156); c.textAlign = 'right'; c.fillText(PROJECTS[0].when, PW - 44, 1156); c.textAlign = 'left'; },
  (c) => { fill(c, BLUE); c.fillStyle = CREAM; for (let i = 0; i < 9; i++) { const k = (1 - i / 8) ** 1.3; c.save(); c.translate(450, 128 + i * 113); c.transform(1 - k * 0.25, k * 0.24, -k * 0.75, 1, 0, 0); if (i === 8) c.fillStyle = GOLD; block(c, any, 'RECTIFYCLIP', -412, -14, 824, 98); c.restore(); } c.fillStyle = CREAM; },
  (c) => { fill(c, INK); for (let i = 0; i < 41; i++) { const e = Math.exp(-(((i - 27) / 2.6) ** 2)), h = 60 + 150 * Math.abs(Math.sin(i * 1.9) * Math.sin(i * 0.37 + 1)) + 90 * Math.abs(Math.sin(i * 5.1)) + e * 560, hot = i === 27; fill(c, hot ? RED : CREAM, 40 + i * 20.2, 490 - h / 2, 11, h); if (hot) disc(c, RED, 45 + i * 20.2, 490, 74); } fill(c, INK, 0, 952, PW, 300); c.fillStyle = CREAM; block(c, wide, 'LOGPULSE', 40, 986, 820, 130); small(c, CREAM, 2, 44, 1164); },
  (c) => { fill(c, CREAM); let n = 0; for (let y = 40; y < 760; y += 40) { let x = 44 + [0, 1, 2, 2, 3, 2, 1, 1, 0][n % 9] * 56; const row = n++; for (let k = 0; k < 3; k++) { const w = 60 + ((row * 97 + k * 61) % 190); if (x + w > 860) break; fill(c, row === 11 ? RED : INK, x, y, w, 26); x += w + 18; } if (row === 11) fill(c, RED, 0, y - 8, PW, 42); } c.fillStyle = INK; set(c, abril, 'p = 1.0', 40, 800, 820, 230); c.font = sans(64); c.letterSpacing = '-2px'; c.fillText('Vuln Triage', 40, 1122); c.letterSpacing = '0px'; small(c, INK, 3, 44, 1166); },
  (c) => { fill(c, PINK); fill(c, RED, 0, 600, PW, 600); c.fillStyle = RED; block(c, thin, 'INTENT', 40, 40, 820, 400); c.fillStyle = PINK; block(c, thin, 'BRIDGE', 40, 760, 820, 400); disc(c, CREAM, 450, 600, 210); c.drawImage(pic('intentbridge', 1000, { inks: ['#fff', CREAM, INK, INK], lines: 0, turn: 0.5, tilt: 0.35 }), -20, 130, 940, 940); },
  (c) => { fill(c, GOLD); const s = (col, x, y, w, h) => fill(c, col, x, y, w, h); s(INK, 44, 44, 812, 720); s(GOLD, 68, 68, 300, 330); s(CREAM, 392, 68, 440, 200); s(RED, 392, 292, 210, 448); s(GOLD, 626, 292, 206, 210); s(BLUE, 626, 526, 206, 214); s(CREAM, 68, 422, 300, 318); s(INK, 340, 180, 60, 0); s(GOLD, 366, 190, 28, 84); s(RED, 480, 262, 90, 32); s(CREAM, 366, 560, 28, 96); s(BLUE, 600, 600, 28, 90); s(GOLD, 690, 500, 90, 28); c.strokeStyle = INK; c.lineWidth = 4; for (const [x, y, r, a, b] of [[366, 190, 84, 0.5, 1], [480, 292, 90, 0, 0.5], [366, 656, 96, 1, 1.5]]) { c.beginPath(); c.arc(x, y, r, a * Math.PI, b * Math.PI); c.stroke(); } c.fillStyle = INK; c.letterSpacing = '-6px'; block(c, sans, 'Floor', 40, 806, 420, 170); block(c, sans, 'Plans', 40, 1000, 420, 150); c.letterSpacing = '0px'; c.font = sans(25); c.fillText(PROJECTS[5].kind, 520, 840); c.fillText(PROJECTS[5].when, 520, 876); set(c, abril, '13,485', 516, 1060, 340, 90); },
  (c) => { fill(c, CREAM); c.fillStyle = BLUE; set(c, abril, '“', 40, 60, 640, 470); c.save(); c.translate(PW, 1140); c.rotate(0); c.fillStyle = RED; set(c, abril, '”', -680, -470, 640, 470); c.restore(); c.globalCompositeOperation = 'multiply'; c.fillStyle = INK; c.globalCompositeOperation = 'source-over'; set(c, abril, 'Quill', 40, 420, 820, 400); small(c, INK, 6); },
  (c) => { fill(c, INK); for (let i = 0; i < 9; i++) { c.strokeStyle = GOLD; c.lineWidth = 3; c.fillStyle = INK; const o = 8 - i, x = 40 + o * 13, w = PW - 80 - o * 13; for (const [s, y, h] of [['HACK', 40, 420], ['FORGE', 600, 420]]) { c.save(); c.translate(0, o * 14); if (i === 8) { c.fillStyle = GOLD; } block(c, anton, s, x, y, w, h); if (i < 8) { c.globalAlpha = 0.25 + i * 0.08; } c.restore(); if (i < 8) { c.save(); c.translate(0, o * 14); const f = (() => { c.font = anton(100); const m = c.measureText(s), a = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, b = m.actualBoundingBoxAscent; return [w / a, h / b, m.actualBoundingBoxLeft, b]; })(); c.translate(x + f[2] * f[0], y + f[3] * f[1]); c.scale(f[0], f[1]); c.lineWidth = 0.6; c.strokeText(s, 0, 0); c.restore(); } } } small(c, GOLD, 7, 44, 1166); },
  (c) => { fill(c, BLUE); c.fillStyle = CREAM; ['I build', 'intelligent', 'things.'].forEach((s, i) => set(c, abril, s, 40, 44 + i * 172, 820, [140, 172, 172][i])); c.fillStyle = PINK; c.font = sans(118); c.letterSpacing = '-6px'; ['I care about', 'how they’re', 'designed.'].forEach((s, i) => c.fillText(s, 34, 800 + i * 118)); c.letterSpacing = '0px'; c.fillStyle = CREAM; c.font = sans(25); c.fillText('Vidyuth Baraneetharan', 44, PH - 44); },
];
const at = (cx, cy) => (((cx * 3 + cy) % 10) + 10) % 10; // which poster hangs where; neighbours are never the same

export default function posters(root) {
  const gl = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); root.append(gl.domElement); gl.outputColorSpace = THREE.LinearSRGBColorSpace;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 1, 0.1, 60); scene.background = new THREE.Color().setStyle('#0b0a0a', THREE.LinearSRGBColorSpace);
  const ui = make(`<div class="wall"><h1><span>${LINE[0]}</span> <span>${LINE[1]}</span></h1><div class="intro"><p>${INTRO}</p><p class="tip">Drag anywhere. Pick a poster to read it.</p><button class="flip" data-go="calm">Clear the sky</button></div>
<nav class="quick" aria-label="Projects">${PROJECTS.map((p, i) => `<button data-open="${i + 1}">${p.name}</button>`).join('')}</nav><div class="read" hidden></div></div>`), read = ui.querySelector('.read'); root.append(ui);
  const maps = SHEETS.map((draw) => { const el = document.createElement('canvas'); el.width = PW; el.height = PH; const c = el.getContext('2d'); draw(c); const t = new THREE.CanvasTexture(el); t.anisotropy = 8; return t; });
  const geo = new THREE.PlaneGeometry(3, 4, 18, 24), GX = 3.14, GY = 4.14, shared = { pull: { value: new THREE.Vector2() }, dome: { value: 0.02 }, away: { value: 0 } };
  const tiles = Array.from({ length: 84 }, () => { const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { ...shared, map: { value: null }, free: { value: 0 }, lift: { value: 0 } },
    vertexShader: 'uniform vec2 pull;uniform float dome,free;varying vec2 vUv;varying float vL;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);float r=dot(w.xy,w.xy);float k=1.-free;w.z+=k*(r*dome-pow(length(pull),1.)*.9*exp(-r*.05));w.xy-=k*pull*r*.012;float roll=sin(uv.y*3.1416);w.z+=free*(1.-free)*roll*2.2;vL=1.+k*dot(w.xy,vec2(-.012,.02));gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: 'uniform sampler2D map;uniform float away,free,lift;varying vec2 vUv;varying float vL;void main(){vec3 c=texture2D(map,vUv).rgb;float n=fract(sin(dot(floor(vUv*vec2(900.,1200.)),vec2(12.9898,78.233)))*43758.5);c=c*(.975+.025*n)*clamp(vL,.7,1.12);c+=lift*.05;c*=mix(1.,mix(.07,1.,free),away);gl_FragColor=vec4(c,1.);}' })); m.frustumCulled = false; scene.add(m); return m; });
  let W = 1, H = 1, phone = false, vh = 9, vw = 14, x = 0, y = 0, sx = 0, sy = 0, px = 0, py = 0, vx = 0, vy = 0, hold = null, moved = 0, picked = null, open = 0, idle = 0, hover = null;
  const ray = new THREE.Vector2(), F = { p: new THREE.Vector3() };
  /** The square of the wall under a point on the screen. */
  const cell = (mx, my) => { const wx = (mx / W - 0.5) * vw, wy = (0.5 - my / H) * vh, k = 1 - (wx * wx + wy * wy) * shared.dome.value / cam.position.z, cx = Math.round((wx * k + x) / GX); return [cx, Math.round((wy * k + y - (cx & 1) * GY * 0.42) / GY)]; };
  function pick(c) {
    picked = c; const n = at(...c), p = PROJECTS[n - 1];
    if (n === 0 || n === 9) { picked = null; return centre(c); }
    read.hidden = false; ui.classList.add('reading');
    read.innerHTML = `<h2>${p.name}</h2><p class="num">${p.figure}</p><p class="unit">${p.unit}</p><p class="when">${p.kind}, ${p.when}</p><p>${p.about}</p><p class="ways"><button data-step="-1">Previous</button><button data-step="1">Next project</button><button data-close>Back to the wall</button></p>`;
    centre(c);
  }
  const centre = ([cx, cy]) => { x = cx * GX; y = cy * GY + (cx & 1) * GY * 0.42; vx = vy = 0; };
  const close = () => { if (!picked) return; last = picked; picked = null; read.hidden = true; ui.classList.remove('reading'); };
  let last = null;
  /** The nearest place on the wall where a given project hangs. */
  const find = (n) => { const cx = Math.round(x / GX), cy = Math.round(y / GY); let best = null, far = 1e9; for (let a = -4; a <= 4; a++) for (let b = -5; b <= 5; b++) if (at(cx + a, cy + b) === n && a * a + b * b < far) { far = a * a + b * b; best = [cx + a, cy + b]; } return best; };
  const step = (d) => pick(find(((at(...picked) - 1 + d + 8) % 8) + 1));
  const el = gl.domElement; el.style.touchAction = 'none'; el.style.cursor = 'grab';
  el.addEventListener('pointerdown', (e) => { el.setPointerCapture(e.pointerId); hold = [e.clientX, e.clientY]; moved = 0; el.style.cursor = 'grabbing'; });
  el.addEventListener('pointermove', (e) => { hover = [e.clientX, e.clientY]; if (!hold) return; const dx = e.clientX - hold[0], dy = e.clientY - hold[1]; hold = [e.clientX, e.clientY]; moved += Math.abs(dx) + Math.abs(dy); if (picked || moved < 5) return; x -= vx = dx / W * vw * 1.25; y -= vy = -dy / H * vh * 1.25; idle = 0; });
  const up = (e) => { if (hold && moved < 6 && e.type === 'pointerup') picked ? close() : pick(cell(e.clientX, e.clientY)); hold = null; el.style.cursor = 'grab'; };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  const wheel = (e) => { if (picked) return; x += (e.deltaX + (e.shiftKey ? e.deltaY : 0)) * 0.011; y -= (e.shiftKey ? 0 : e.deltaY) * 0.011; idle = 0; };
  root.addEventListener('wheel', wheel, { passive: true });
  ui.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.open) { pick(find(+b.dataset.open)); read.querySelector('[data-step="1"]')?.focus(); } else if (b.dataset.step) { step(+b.dataset.step); read.querySelector('[data-step="1"]')?.focus(); } else if ('close' in b.dataset) close(); });
  const keys = (e) => { if (e.key === 'Escape' && picked) { e.preventDefault(); close(); } else if (/^Arrow/.test(e.key)) { const [dx, dy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; e.preventDefault(); if (picked) step(dx || -dy); else { x += dx * GX; y += dy * GY; idle = 0; } } };
  addEventListener('keydown', keys, true);
  return {
    resize(v) { ({ W, H, phone } = v); gl.setPixelRatio(Math.min(v.dpr, 2)); gl.setSize(W, H, false); cam.aspect = W / H; vh = phone ? 8.6 : 7.6; vw = vh * cam.aspect; cam.position.z = vh / 2 / Math.tan((cam.fov * Math.PI) / 360); cam.updateProjectionMatrix(); },
    test(o) { x = sx = px = o.x ?? 0; y = sy = py = o.y ?? 0; if (o.open) { pick(find(o.open)); sx = px = x; sy = py = y; open = 1; } else { close(); open = 0; } if (o.pull) { px = x - o.pull; } },
    frame({ dt, t, age, mouse }) {
      const k = still ? 1 : 1 - Math.exp(-dt * 8); idle += dt;
      if (!hold && !picked) { x -= vx; y -= vy; const f = Math.exp(-dt * 3.2); vx *= f; vy *= f; if (idle > 2.5 && !still) { x += dt * 0.28; y += dt * 0.16; } }
      sx += (x - sx) * k; sy += (y - sy) * k;
      const px_ = (sx - px) / Math.max(dt, 0.008) * 0.05, py_ = (sy - py) / Math.max(dt, 0.008) * 0.05; px = sx; py = sy;
      if (!still) { shared.pull.value.x += (clamp(px_, -2.4, 2.4) - shared.pull.value.x) * 0.16; shared.pull.value.y += (clamp(py_, -2.4, 2.4) - shared.pull.value.y) * 0.16; }
      open = clamp(open + (picked ? 1 : -1) * dt * (still ? 99 : 1.7)); const e = open * open * (3 - 2 * open); shared.away.value = e;
      shared.dome.value = phone ? 0.03 : 0.022;
      const c0 = Math.round(sx / GX), r0 = Math.round(sy / GY), nx = Math.ceil(vw / GX / 2) + 1, ny = Math.ceil(vh / GY / 2) + 1, held = picked ?? (open > 0 ? last : null), hot = hover && !picked && !hold ? cell(...hover) : null; let n = 0;
      for (let a = -nx; a <= nx; a++) for (let b = -ny; b <= ny; b++) {
        const m = tiles[n++]; if (!m) continue; const cx = c0 + a, cy = r0 + b, u = m.material.uniforms, me = held && held[0] === cx && held[1] === cy;
        m.visible = true; u.map.value = maps[at(cx, cy)];
        let X = cx * GX - sx, Y = cy * GY + (cx & 1) * GY * 0.42 - sy, Z = 0, s = 1;
        // posters are thrown onto the wall one after another
        if (age < 2.6 && !still) { const q = clamp((age - Math.hypot(X, Y) * 0.09) / 0.75), z = (1 - q) ** 3; Z += z * 9; m.rotation.z = z * (((cx * 7 + cy * 3) % 5) - 2) * 0.35; if (q <= 0) m.visible = false; } else m.rotation.z = 0;
        u.free.value = me ? e : 0; u.lift.value += ((hot && hot[0] === cx && hot[1] === cy ? 1 : 0) - u.lift.value) * 0.2; Z += u.lift.value * 0.3;
        if (me) { const fit = phone ? Math.min((vh * 0.43) / 4, (vw * 0.9) / 3) : Math.min((vh * 0.84) / 4, (vw * 0.4) / 3), d = 1.4; X = mix(X, (phone ? 0 : -vw * 0.24) * 0.86, e); Y = mix(Y, (phone ? vh * 0.2 : -vh * 0.02) * 0.86, e); Z = mix(Z, d, e); s = mix(1, fit * (1 - d / cam.position.z), e); m.renderOrder = 9; } else m.renderOrder = 0;
        m.material.depthTest = !me; m.position.set(X, Y, Z); m.scale.setScalar(s);
      }
      for (; n < tiles.length; n++) tiles[n].visible = false;
      cam.rotation.set(still ? 0 : -mouse.y * 0.012, still ? 0 : -mouse.x * 0.02, 0);
      gl.render(scene, cam);
    },
    destroy() { removeEventListener('keydown', keys, true); maps.forEach((m) => m.dispose()); gl.dispose(); gl.forceContextLoss(); },
  };
}
