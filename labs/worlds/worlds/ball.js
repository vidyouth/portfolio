// Posters: a ball papered with posters. Turn it any way you like, and pick a poster to open that project.
import * as THREE from 'three';
import { LINE, PROJECTS } from '../projects';
import { clamp, hash, make, mix, set, still } from '../kit';
import { Q as FINE, SHEETS, SIZE } from './posters';
const RED = '#ff3a1c', CREAM = '#f5eddb', INK = '#121110', BLUE = '#2140ff', PINK = '#ffb1c6', GOLD = '#ffc21a';
const any = (px) => `900 ${px}px Any`, abril = (px) => `${px}px Abril`, bold = (px) => `700 ${px}px Heros`, plain = (px) => `400 ${px}px Heros`;
const AW = 0.545, AH = AW * 4 / 3; // how much of the ball one poster covers, in radians
const GROUND = [GOLD, RED, PINK, GOLD, BLUE, CREAM, RED, PINK, BLUE], TEXT = (g) => (g === RED || g === BLUE ? CREAM : INK);
const LINKS = { github: 'https://github.com/vidyouth', linkedin: 'https://linkedin.com/in/vidyuth-b', site: 'https://vidyuthb.com/#end' };

/** Everything about you on one sheet, with the name at the top. */
function about(c) {
  c.fillStyle = BLUE; c.fillRect(0, 0, 900, 1200); c.fillStyle = CREAM; set(c, any, 'VID', 40, 40, 820, 232, { stretch: true }); set(c, any, 'YUTH', 40, 292, 820, 232, { stretch: true });
  c.fillStyle = PINK; set(c, abril, 'I build intelligent things.', 40, 560, 820, 90); set(c, abril, 'I care about how they’re designed.', 40, 646, 820, 90);
  c.fillStyle = RED; c.fillRect(0, 740, 900, 460); c.fillStyle = CREAM; const col = (x, y, head, lines) => { c.font = bold(40); c.letterSpacing = '-1px'; c.fillText(head, x, y); c.letterSpacing = '0px'; c.font = plain(26); lines.forEach((s, i) => c.fillText(s, x, y + 42 + i * 34)); };
  col(40, 812, 'Experience', ['Software Engineer Intern (AI/ML)', 'ReferrAI, May to Jul 2026']); col(500, 812, 'Education', ['B.Tech CSE (AI & ML)', 'VIT Vellore, May 2027']);
  col(40, 996, 'Certificates', ['Google Generative AI Leadership', 'Oracle Cloud Infrastructure 2025', 'Generative AI Professional']); col(500, 996, 'Contact', ['github.com/vidyouth', 'linkedin.com/in/vidyuth-b', 'vidyuthb.com']);
}

export default function ball(root) {
  const gl = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); root.append(gl.domElement); gl.outputColorSpace = THREE.LinearSRGBColorSpace;
  const raw = (c) => new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 0.5, 30);
  const ui = make(`<div class="globe"><div class="cap" aria-live="polite"><h2></h2><p class="say"></p><button class="btn" data-pick>Open</button></div>
<div class="foot"><nav class="index" aria-label="Posters"><button data-open="0">About and contact</button>${PROJECTS.map((p, i) => `<button data-open="${i + 1}">${p.name}</button>`).join('')}</nav><p class="tip">Spin the ball any way you like. Click a poster to open it.</p><button class="flip" data-go="calm">Clear the sky</button></div><div class="read" hidden></div></div>`);
  root.append(ui); const $ = (s) => ui.querySelector(s), read = $('.read'), cap = $('.cap');

  /* ---- printing ---- */
  const most = gl.capabilities.getMaxAnisotropy();
  const maps = [about, ...SHEETS.slice(1, 9)].map((draw) => { const el = document.createElement('canvas'); [el.width, el.height] = SIZE; const c = el.getContext('2d'); c.scale(FINE, FINE); draw(c); const t = new THREE.CanvasTexture(el); t.anisotropy = most; return t; });

  /* ---- the ball ---- */
  const patch = (grow) => { const g = new THREE.PlaneGeometry(AW * grow, AH * grow, 20, 26), p = g.attributes.position, bent = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), r = Math.hypot(x, y) || 1e-6; bent.set([(x / r) * Math.sin(r), (y / r) * Math.sin(r), Math.cos(r) - 1], i * 3); } g.setAttribute('bent', new THREE.BufferAttribute(bent, 3)); return g; };
  const sheet = patch(1), halo = patch(1.2), VERT = 'attribute vec3 bent;uniform float flat_,roll,curl;varying vec2 vUv;varying vec3 vN;void main(){vUv=uv;vec3 p=mix(bent,vec3(position.xy,0.),flat_);p.z+=roll*sin(uv.y*3.1416)*.16+curl*(pow(max(0.,uv.x+uv.y-1.25),2.)*.42+pow(max(0.,1.-uv.x-uv.y-.45),2.)*.2);vec3 n=normalize(mix(bent+vec3(0.,0.,1.),vec3(0.,0.,1.),flat_));vN=normalize(mat3(modelMatrix)*n);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}';
  const paper = (map) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { map: { value: map }, flat_: { value: 0 }, roll: { value: 0 }, curl: { value: 0 }, dim: { value: 1 }, seed: { value: 0 } }, vertexShader: VERT, fragmentShader: `uniform sampler2D map;uniform float flat_,dim,curl,seed;varying vec2 vUv;varying vec3 vN;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
void main(){vec3 c=texture2D(map,vUv,-.55).rgb;if(!gl_FrontFacing)c=vec3(.93,.91,.86);vec3 n=normalize(vN);
 // creases where the paper was smoothed on by hand
 vec2 q=vUv*vec2(3.,4.)+seed;float e=.02,w=n2(q*2.3)+.5*n2(q*6.1),wx=n2((q+vec2(e,0.))*2.3)+.5*n2((q+vec2(e,0.))*6.1)-w,wy=n2((q+vec2(0.,e))*2.3)+.5*n2((q+vec2(0.,e))*6.1)-w;vec3 m=normalize(n+vec3(wx,wy,0.)*1.3*(1.-flat_*.75));
 vec3 L=normalize(vec3(-.55,.75,.75));float d=dot(m,L);float lit=mix(.56+.54*smoothstep(-.45,.9,d),1.+(dot(m,L)-dot(vec3(0.,0.,1.),L))*.6,flat_);vec3 H=normalize(L+vec3(0.,0.,1.));float g=pow(max(dot(m,H),0.),46.);c=c*lit*dim+g*.16*(1.-flat_);c*=1.-.35*pow(1.-max(n.z,0.),3.)*(1.-flat_);c+=curl*.03;gl_FragColor=vec4(min(c,1.),1.);}` });
  const shade = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { flat_: { value: 0 }, roll: { value: 0 }, curl: { value: 0 }, dark: { value: 0.5 } }, vertexShader: VERT, fragmentShader: 'uniform float dark;varying vec2 vUv;varying vec3 vN;void main(){vec2 q=abs(vUv-.5)*2.;vec2 k=smoothstep(vec2(1.),vec2(.76),q);gl_FragColor=vec4(.03,.02,.05,k.x*k.y*dark);}' });
  const spin = new THREE.Quaternion(), tiles = [], Z = new THREE.Vector3(0, 0, 1), E = new THREE.Euler(0, 0, 0, 'YXZ');
  const rows = (turn, more = []) => [[0, 11], [0.77, 7], [-0.77, 7], [Math.PI / 2, 1], [-Math.PI / 2, 1], ...more].flatMap(([lat, n], r) => Array.from({ length: n }, (_, i) => [lat, ((i + (r % 2 ? 0.5 : 0) + turn) / n) * Math.PI * 2]));
  for (const under of [false, true]) (under ? rows(0.5, [[1.2, 4], [-1.2, 4]]) : rows(0)).forEach(([lat, lon], i) => {
    const q = new THREE.Quaternion().setFromEuler(E.set(-lat, lon, under || i === 0 ? 0 : (hash(i * 5 + 3) - 0.5) * 0.12)), dir = Z.clone().applyQuaternion(q);
    // whichever poster hangs furthest from here goes here, so the same one is never next to itself
    let n = 0, far = -1; for (let k = 0; k < 9; k++) { const d = Math.min(9 + ((under ? k * 4 + 3 : 8 - k) % 9) * 0.001, ...tiles.filter((t) => t.n === k && t.under === under).map((t) => t.dir.angleTo(dir))); if (d > far) { far = d; n = k; } }
    const m = new THREE.Mesh(sheet, paper(maps[n])), s = under ? null : new THREE.Mesh(halo, shade()); m.material.uniforms.seed.value = i * 3.7; m.material.uniforms.dim.value = under ? 0.8 : 1; m.frustumCulled = false; scene.add(m); if (s) { s.frustumCulled = false; s.renderOrder = 2; scene.add(s); }
    tiles.push({ m, s, q, dir, n, under, i, home: q.clone().invert(), r: under ? 0.978 + (i % 8) * 0.0015 : 1 + ((i * 7) % 26) * 0.0011, lift: 0 });
  });
  for (const t of tiles) if (t.under) t.m.material.side = THREE.FrontSide;
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.965, 64, 40), new THREE.MeshBasicMaterial({ color: raw('#1b1918') })); scene.add(core); // what shows where no poster reaches
  const tops = tiles.filter((t) => !t.under);

  /* ---- the coloured room: each new colour opens out from behind the ball ---- */
  const G = { a: { value: raw(GOLD) }, b: { value: raw(GOLD) }, at: { value: new THREE.Vector2(0.5, 0.5) }, asp: { value: 1 }, grow: { value: 9 }, r: { value: 0.3 }, here: { value: 1 } };
  const room = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: G, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform vec3 a,b;uniform vec2 at;uniform float asp,grow,r,here;varying vec2 vUv;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}void main(){vec2 p=(vUv-at)*vec2(asp,1.);float d=length(p),w=fwidth(d);vec3 c=mix(b,a,smoothstep(grow-w,grow+w,d));c*=1.04-.13*smoothstep(.2,1.3,length(p-vec2(-.35,.35)));vec2 s=(p-vec2(r*.20,-r*.24));c*=1.-.42*here*exp(-pow(max(0.,length(s)-r*.80)/(r*.30),2.));c+=(h(gl_FragCoord.xy)-.5)*.014;gl_FragColor=vec4(c,1.);}' })); room.renderOrder = -9; room.frustumCulled = false; scene.add(room);

  let W = 1, H = 1, phone = false, top = 44, D = 4.4, vh = 1, vw = 1, front = -1, held = null, open = 0, hold = null, moved = 0, idle = 9, hover = null, aim = null, X0 = 0, Y0 = 0, scale = 1, inked = false; const vel = new THREE.Vector2(), T = new THREE.Quaternion(), P = new THREE.Vector3(), AX = new THREE.Vector3(), I = new THREE.Quaternion(), v3 = new THREE.Vector3(), centre = new THREE.Vector3();
  spin.copy(tops[0].home);
  const nearest = (n) => { let best = null, far = -9; for (const t of tops) { if (n != null && t.n !== n) continue; const z = P.copy(t.dir).applyQuaternion(spin).z; if (z > far) { far = z; best = t; } } return best; };
  /** Rolls the ball as if a finger had dragged it by dx, dy pixels. */
  const push = (dx, dy) => { const l = Math.hypot(dx, dy); if (l < 1e-4) return; spin.premultiply(T.setFromAxisAngle(AX.set(dy / l, dx / l, 0), Math.min(l / rad(), 1.2))).normalize(); };
  const rad = () => (H * scale) / vh * 0.94; // the ball's radius on the screen
  const ray = new THREE.Raycaster(), hitAt = (x, y) => { ray.setFromCamera(new THREE.Vector2((x / W) * 2 - 1, 1 - (y / H) * 2), cam); const s = new THREE.Sphere(centre, scale), h = ray.ray.intersectSphere(s, v3); if (!h) return null; h.sub(centre).normalize(); let best = null, far = 9, close_ = null, by = 0.5; for (const t of tops) { P.copy(h).applyQuaternion(T.copy(spin).multiply(t.q).invert()); const a = Math.acos(clamp(P.z, -1, 1)), k = a / (Math.hypot(P.x, P.y) || 1); if (a < by) { by = a; close_ = t; } if (Math.abs(P.x * k) < AW / 2 && Math.abs(P.y * k) < AH / 2 && (!best || t.r > best.r)) { best = t; far = a; } } return best ?? close_; }; // between two posters, the nearer one
  const p = (i) => PROJECTS[i - 1];
  function caption(n) {
    if (n === front) return; const was = front; front = n; const g = GROUND[n]; G.a.value.copy(was < 0 ? raw(g) : G.grow.value > 0.6 ? G.b.value : G.a.value); G.b.value.copy(raw(g)); G.grow.value = was < 0 || still ? 9 : 0.02; inked = false;
    const name = n ? p(n).name : 'Vidyuth Baraneetharan'; $('.cap h2').textContent = name; $('.cap h2').style.setProperty('--n', Math.max(...name.split(' ').map((w) => w.length))); $('.cap .say').textContent = n ? `${p(n).kind}, ${p(n).when}` : 'AI/ML engineer. Experience, education and contact, all on one poster.'; $('[data-pick]').textContent = n ? 'Open project' : 'Open poster'; ui.querySelectorAll('.index button').forEach((b, i) => b.setAttribute('aria-current', i === n)); cap.classList.remove('pop'); void cap.offsetWidth; cap.classList.add('pop');
  }
  function pick(t, focus) {
    held = t; hold = null; vel.set(0, 0); caption(t.n); const n = t.n, x = p(n);
    read.innerHTML = (n ? `<h2 style="--n:${Math.max(...x.name.split(' ').map((w) => w.length))}">${x.name}</h2><p class="num">${x.figure}</p><p class="unit">${x.unit}</p><p class="when">${x.kind}, ${x.when}</p><p>${x.about}</p>`
      : `<h2 style="--n:7">Vidyuth</h2><p class="lead">${LINE.join(' ')}</p><h3>Experience</h3><p><b>Software Engineer Intern (AI/ML), ReferrAI</b><br>May to Jul 2026, remote. Co-built a referral and commission platform in 12 weeks with one other engineer, and owned its data architecture and machine learning.</p><h3>Education</h3><p>B.Tech in Computer Science and Engineering (AI &amp; ML), Vellore Institute of Technology, expected May 2027</p><h3>Contact</h3><p class="links"><a href="${LINKS.site}" target="_blank" rel="noopener">Send a message</a> <a href="${LINKS.github}" target="_blank" rel="noopener">GitHub</a> <a href="${LINKS.linkedin}" target="_blank" rel="noopener">LinkedIn</a></p>`)
      + '<p class="ways"><button data-close>Back to the ball</button><button data-step="-1">Previous</button><button data-step="1">Next</button></p>';
    read.hidden = false; read.scrollTop = 0; ui.classList.add('reading'); if (focus) read.querySelector('[data-close]').focus();
  }
  const close = () => { if (!held) return; aim = held; idle = 9; ui.classList.remove('reading'); read.hidden = true; held = null; };
  const turnTo = (n) => { aim = nearest(n); idle = 9; };
  const step = (d) => { const n = (held.n + d + 9) % 9; back.push(held); pick(nearest(n)); };
  const back = []; // posters on their way home

  /* ---- hands ---- */
  const el = gl.domElement, ear = new AbortController(), on = (o, type, f, more) => o.addEventListener(type, f, { signal: ear.signal, ...more }); el.style.touchAction = 'none'; el.style.cursor = 'grab';
  on(el, 'pointerdown', (e) => { if (e.button) return; el.setPointerCapture(e.pointerId); hold = { x: e.clientX, y: e.clientY, id: e.pointerId, t: performance.now() }; moved = 0; vel.set(0, 0); });
  on(el, 'pointermove', (e) => { hover = e.pointerType === 'mouse' ? [e.clientX, e.clientY] : null; if (!hold || e.pointerId !== hold.id) return; const dx = e.clientX - hold.x, dy = e.clientY - hold.y, now = performance.now(), s = Math.max(4, now - hold.t) / 1000; hold.x = e.clientX; hold.y = e.clientY; hold.t = now; moved += Math.abs(dx) + Math.abs(dy); if (held || moved < 6) return; el.style.cursor = 'grabbing'; aim = null; idle = 0; push(dx, dy); vel.lerp(new THREE.Vector2(dx / s, dy / s), 0.45); });
  const up = (e) => { if (!hold || e.pointerId !== hold.id) return; if (performance.now() - hold.t > 90) vel.set(0, 0); if (moved < 6 && e.type === 'pointerup') { if (held) close(); else { const t = hitAt(e.clientX, e.clientY); if (t) pick(t); } } hold = null; el.style.cursor = 'grab'; };
  on(el, 'pointerup', up); on(el, 'pointercancel', up); on(el, 'pointerleave', () => { hover = null; });
  on(root, 'wheel', (e) => { if (held || e.target.closest('.read')) return; e.preventDefault(); const k = e.deltaMode ? 24 : 1, dx = (e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX) * k, dy = e.shiftKey && !e.deltaX ? 0 : e.deltaY * k; aim = null; idle = 0; vel.x = clamp(vel.x - dx * 3.4, -2600, 2600); vel.y = clamp(vel.y - dy * 3.4, -2600, 2600); }, { passive: false });
  on(ui, 'click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.open) turnTo(+b.dataset.open); else if ('pick' in b.dataset) pick(nearest(front), true); else if (b.dataset.step) { step(+b.dataset.step); read.querySelector(`[data-step="${b.dataset.step}"]`).focus(); } else if ('close' in b.dataset) { close(); $('[data-pick]').focus(); } });
  on(window, 'keydown', (e) => { if (e.target.closest?.('input,textarea,select')) return; if (e.key === 'Escape' && held) { e.preventDefault(); e.stopImmediatePropagation(); close(); return; } const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!k) return; e.preventDefault(); if (held) step(k[0] || k[1]); else { let best = null, far = 9; for (const t of tops) { P.copy(t.dir).applyQuaternion(spin); const along = P.x * k[0] - P.y * k[1], off = Math.abs(P.x * k[1] + P.y * k[0]); if (along < 0.25 || P.z < -0.1) continue; const s = 1 - P.z + off * 0.8; if (s < far) { far = s; best = t; } } if (best) { aim = best; idle = 9; } } }, { capture: true });

  const place = new THREE.Vector3(), goal = new THREE.Vector3();
  return {
    resize(v) {
      ({ W, H, phone, top } = v); gl.setPixelRatio(clamp(devicePixelRatio, 1.5, phone ? 2.5 : 2)); gl.setSize(W, H, false); cam.aspect = W / H; cam.position.set(0, 0, 5); cam.updateProjectionMatrix(); vh = 2 * 5 * Math.tan((14 * Math.PI) / 180); vw = vh * cam.aspect; G.asp.value = cam.aspect;
      const room_ = (1 - top / H) * vh; scale = phone ? Math.min(vw * 0.475, room_ * 0.31) : Math.min(room_ * 0.466, vw * 0.29); X0 = phone ? 0 : vw * 0.5 - scale * 1.02 - vw * 0.055; Y0 = phone ? vh * 0.5 - (top / H) * vh - scale * 1.05 : -(top / H) * vh * 0.5;
    },
    test(o) { back.length = 0; held = null; open = 0; read.hidden = true; ui.classList.remove('reading'); aim = null; idle = 0; vel.set(0, 0); spin.copy(nearest(o.n ?? 0).home); if (o.push) push(...o.push); caption(nearest().n); G.grow.value = o.grow ?? 9; if (o.open) { pick(nearest(o.n ?? 0)); open = o.open; } tiles.forEach((x) => { x.out = 0; }); ui.classList.add('ready'); queueMicrotask(() => ui.getAnimations({ subtree: true }).forEach((a) => a.finish())); },
    frame({ dt, t, age, mouse }) {
      const f = (r) => (still ? 1 : 1 - Math.exp(-dt * r)); idle += dt;
      // it keeps rolling when you let go, then comes to rest with a poster square to you
      if (!hold && !held) { push(vel.x * dt, vel.y * dt); vel.multiplyScalar(Math.exp(-dt * 1.7)); if (vel.length() > 60) idle = 0; else if (!aim && idle > 0.12) aim = nearest(); }
      if (aim && !hold) spin.slerp(aim.home, f(idle < 9 ? 3.2 : 4.6)); else if (held) spin.slerp(held.home, f(6));
      if (!held) caption(nearest().n);
      G.grow.value = Math.min(9, G.grow.value + dt * (1.1 + G.grow.value * 3.2));
      if (!inked && G.grow.value > (phone ? 0.5 : 0.85)) { inked = true; ui.style.setProperty('--ink', TEXT(GROUND[front])); ui.style.setProperty('--ground', GROUND[front]); } // the words change once the new colour has reached them
      const want = held ? 1 : 0; open = still ? want : clamp(open + (want ? 1 : -1) * dt * 1.35); const e = open * open * (3 - 2 * open);
      const speed = Math.min(1, vel.length() / 1800), arrive = still ? 1 : clamp(age / 2.1), whirl = (1 - arrive) ** 3, land = 1 - whirl;
      centre.set(X0, Y0 - e * vh * 1.25 + (still ? 0 : Math.sin(t * 0.9) * 0.012 * scale), 0); const fall = scale * (1 - speed * 0.035);
      G.at.value.set(0.5 + centre.x / vw, 0.5 + centre.y / vh); G.r.value = scale / vh; G.here.value = land;
      const sway = T.clone().setFromEuler(new THREE.Euler(still ? 0 : mouse.y * 0.07 + Math.sin(t * 0.7) * 0.018, still ? 0 : mouse.x * 0.1 + Math.sin(t * 0.5) * 0.03 + whirl * 9, whirl * 1.2)), all = sway.multiply(spin), hot = hover && !held && !hold && speed < 0.03 && arrive === 1 ? hitAt(...hover) : null; if (!hold) el.style.cursor = hot ? 'pointer' : 'grab';
      core.position.copy(centre); core.scale.setScalar(fall * Math.max(0.001, clamp(arrive * 1.6) ** 0.5));
      for (const x of tiles) {
        const u = x.m.material.uniforms, me = x === held || (x.out > 0.001); x.out = clamp((x.out ?? 0) + (x === held ? 1 : -1) * (still ? 99 : dt * 1.35)); if (x === held && open > x.out && back.length === 0) x.out = open;
        const o = x.out * x.out * (3 - 2 * x.out); x.lift += ((x === hot ? clamp((P.copy(x.dir).applyQuaternion(all).z - 0.55) * 4) : 0) - x.lift) * f(11); let r = x.r + x.lift * 0.045; let q = all.clone().multiply(x.q), s = fall;
        // the posters fly in from every side and paper the ball
        if (whirl > 0) { const late = clamp((age - 0.1 - hash(x.i * 3 + (x.under ? 50 : 0)) * 0.9) / 0.75), z = (1 - late) ** 3; r += z * 5; if (z > 0) q.multiply(T.setFromEuler(E.set(z * 3 * (hash(x.i) - 0.5), z * 3 * (hash(x.i + 9) - 0.5), z * 2))); x.m.visible = late > 0; } else x.m.visible = true;
        place.copy(Z).applyQuaternion(q); if (whirl > 0) place.copy(x.dir).applyQuaternion(all); place.multiplyScalar(r * fall).add(centre);
        if (o > 0) { const lift = 0.6, near = 1 - lift / 5, tall = phone ? Math.min(vh * 0.4, (vw * 0.88 * 4) / 3) : Math.min((vh * (1 - top / H)) * 0.9, (vw * 0.42 * 4) / 3); goal.set((phone ? 0 : -vw * 0.5 + vw * 0.045 + tall * 0.375) * near, (phone ? vh * 0.5 - (top / H) * vh - tall * 0.54 : Y0) * near, lift); place.y += o * (vh * 1.25) * e / Math.max(e, 1e-3) * 0; place.lerp(goal, o); q.slerp(I, o); s = mix(s, (tall / AH) * near, o); }
        x.m.position.copy(place); x.m.quaternion.copy(q); x.m.scale.setScalar(s); u.flat_.value = o; u.roll.value = Math.sin(o * Math.PI); u.curl.value = x.lift * (1 - o); x.m.renderOrder = o > 0 ? 8 : 0; x.m.material.depthTest = !(o > 0.02); x.m.material.transparent = o > 0;
        if (x.s) { const w = x.s.material.uniforms; x.s.visible = x.m.visible && whirl < 0.02; w.flat_.value = o; w.roll.value = u.roll.value; w.curl.value = 0; w.dark.value = 0.42 + x.lift * 0.2 - o * 0.05; x.s.quaternion.copy(q); if (o < 1) x.s.quaternion.premultiply(T.setFromEuler(E.set((0.016 + x.lift * 0.02) * (1 - o), (0.012 + x.lift * 0.015) * (1 - o), 0))); x.s.scale.setScalar(s); x.s.position.copy(place).sub(centre).applyQuaternion(T).multiplyScalar(1 - 0.0006 - x.lift * 0.036 * (1 - o)).add(centre); if (o > 0) x.s.position.set(mix(x.s.position.x, place.x + 0.02 * s, o), mix(x.s.position.y, place.y - 0.03 * s, o), mix(x.s.position.z, place.z - 0.001, o)); x.s.renderOrder = o > 0 ? 7 : 2; x.s.material.depthTest = !(o > 0.02); }
      }
      back.length = 0; ui.classList.toggle('ready', still || age > 1.3); gl.render(scene, cam);
    },
    destroy() { ear.abort(); maps.forEach((m) => m.dispose()); scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); gl.dispose(); gl.forceContextLoss(); },
  };
}
