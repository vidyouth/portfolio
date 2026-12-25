// The industrial line field: large type and flat areas cut from fine horizontal
// lines. Every line is its own taut string. The pointer presses them apart like a
// magnet, and when it lets go each one swings back, sending a signal left and
// right along its own length. The real text stays in the page underneath.

const QUAD = `#version 300 es
in vec2 p; out vec2 uv;
void main(){ uv = vec2(p.x*.5+.5, .5-p.y*.5); gl_Position = vec4(p,0.,1.); }`;

const LINES = `#version 300 es
precision highp float;
uniform sampler2D strings, shape;
uniform vec2 size;      // canvas in CSS pixels
uniform float gap, count, dpr, fine, full, open, relief, fade;
uniform vec3 ink;
in vec2 uv; out vec4 o;
void main(){
  vec2 at = uv * size;
  float base = floor(at.y / gap), cover = 0.;
  for (int j = -9; j <= 9; j++) {
    float k = base + float(j);
    if (k < 0. || k >= count) continue;
    float row = (k + .5) / count, mid = (k + .5) * gap;
    float bend = texture(strings, vec2(uv.x, row)).r;
    float slope = texture(strings, vec2(uv.x + 2./size.x, row)).r - texture(strings, vec2(uv.x - 2./size.x, row)).r;
    float solid = texture(shape, vec2(uv.x, mid / size.y)).a;
    float force = smoothstep(.02, 1.1, abs(bend));
    float y = mid + (bend - relief * solid) * gap;
    // a steep line has to be drawn thinner to look as wide
    float half_ = .5 * gap * mix(fine, mix(full, open, force), solid) * inversesqrt(1. + pow(slope * gap / 4., 2.));
    float edge = .5 / dpr;
    float a = clamp((half_ - abs(at.y - y)) / (2. * edge) + .5, 0., 1.);
    float weak = mix(fade * smoothstep(0., .12, row) * smoothstep(1., .88, row), 1., max(solid, .0));
    cover = max(cover, a * mix(weak, 1., force * .8));
  }
  o = vec4(ink * cover, cover);
}`;

const COLS = 320;
/**
 * Draws `el`'s text as a field of lines across the whole width of `host`.
 * Returns a function that removes it, or null when the browser can't do it.
 */
export function mountField(host, el, { calm = false, gap = 7, fine = 0.13, full = 0.84, open = 0.5, relief = 0, fade = 0.55, room = 0.16, shape: drawShape } = {}) {
  const canvas = document.createElement('canvas');
  canvas.className = 'field';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true, alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [kind, code] of [
    [gl.VERTEX_SHADER, QUAD],
    [gl.FRAGMENT_SHADER, LINES],
  ]) {
    const s = gl.createShader(kind);
    gl.shaderSource(s, code);
    gl.compileShader(s);
    gl.attachShader(program, s);
  }
  gl.bindAttribLocation(program, 0, 'p');
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  const at = (n) => gl.getUniformLocation(program, n);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const texture = (unit) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [k, v] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ])
      gl.texParameteri(gl.TEXTURE_2D, k, v);
  };
  texture(0);
  texture(1);
  gl.uniform1i(at('strings'), 0);
  gl.uniform1i(at('shape'), 1);
  el?.parentElement === host ? el.before(canvas) : host.prepend(canvas);

  let W = 0,
    H = 0,
    rows = 0,
    h = new Float32Array(0), // how far each point of each string is from rest, in gaps
    v = h,
    hand = null, // pointer inside the field
    running = false,
    alive = true;

  /** Paints the letters exactly where the page has them, as the shape the lines thicken into. */
  function letters(g, top) {
    const style = getComputedStyle(el),
      box = host.getBoundingClientRect();
    g.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const m = g.measureText('H'),
      upper = style.textTransform === 'uppercase',
      range = document.createRange(),
      walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      [...node.data].forEach((ch, i) => {
        if (!ch.trim()) return;
        range.setStart(node, i);
        range.setEnd(node, i + 1);
        const r = range.getBoundingClientRect();
        g.fillText(upper ? ch.toUpperCase() : ch, r.left - box.left, r.top - box.top - top + (r.height - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent);
      });
    }
  }
  function measure() {
    const box = host.getBoundingClientRect(),
      t = el?.getBoundingClientRect(),
      dpr = Math.min(devicePixelRatio, 2);
    if (!box.width) return;
    const step = Math.max(4, typeof gap === 'function' ? gap(box) : gap),
      top = t ? t.top - box.top - t.height * room : 0;
    W = box.width;
    rows = Math.round((t ? t.height * (1 + 2 * room) : box.height) / step);
    H = rows * step;
    Object.assign(canvas.style, { top: `${top}px`, height: `${H}px` });
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    const c = document.createElement('canvas');
    c.width = Math.min(canvas.width, 4096);
    c.height = canvas.height;
    const g = c.getContext('2d');
    g.scale(c.width / W, dpr);
    g.filter = `blur(${(step * 0.16 * dpr).toFixed(2)}px)`; // lines taper where they enter a letter
    drawShape ? drawShape(g, W, H, step) : letters(g, top);
    gl.activeTexture(gl.TEXTURE1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    h = new Float32Array(rows * COLS);
    v = new Float32Array(rows * COLS);
    const ink = (getComputedStyle(el ?? host).getPropertyValue('--ink-rgb') || '32,32,30').split(',').map((n) => n / 255);
    gl.uniform3f(at('ink'), ...ink);
    gl.uniform2f(at('size'), W, H);
    for (const [k, n] of Object.entries({ gap: step, count: rows, dpr, fine, full, open, relief, fade })) gl.uniform1f(at(k), n);
    draw();
    el?.classList.add('lined');
  }
  function draw() {
    gl.activeTexture(gl.TEXTURE0);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, COLS, rows, 0, gl.RED, gl.FLOAT, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /** One step of the strings. Returns how much they are still moving. */
  function swing() {
    let most = 0;
    const cell = W / COLS,
      step = H / rows;
    for (let r = 0; r < rows; r++) {
      const o = r * COLS;
      let reach = 0,
        push = 0;
      if (hand) {
        const d = (r + 0.5) * step - hand.y;
        reach = Math.exp(-((d / hand.tall) ** 2));
        push = (d < 0 ? -1 : 1) * hand.force * reach * (1 - Math.exp(-((d / (step * 1.2)) ** 2)));
      }
      let left = h[o];
      for (let i = 0; i < COLS; i++) {
        const q = o + i,
          now = h[q],
          right = i < COLS - 1 ? h[q + 1] : now;
        let a = (left + right - 2 * now) * 0.42 - now * 0.006 - v[q] * 0.022;
        if (reach > 0.02) {
          const x = ((i + 0.5) * cell - hand.x) / hand.wide,
            hold = Math.exp(-x * x);
          if (hold > 0.02) a += (push * hold - now) * 0.16 * hold * reach;
        }
        v[q] += a;
        left = now;
      }
    }
    for (let q = 0; q < h.length; q++) {
      h[q] += v[q];
      const e = Math.abs(h[q]) + Math.abs(v[q]) * 4;
      if (e > most) most = e;
    }
    return most;
  }
  function frame() {
    if (!alive) return;
    let most = 0;
    for (let i = 0; i < 3; i++) most = swing();
    if (hand && !hand.stays) hand.force *= 0.93; // a still hand lets go
    if (hand && hand.force < 0.05) hand = null;
    draw();
    if (most > 0.012 || hand) requestAnimationFrame(frame);
    else running = false;
  }
  const wake = () => {
    if (!running && alive && !calm) {
      running = true;
      requestAnimationFrame(frame);
    }
  };
  let last = null;
  const move = (ev) => {
    const b = canvas.getBoundingClientRect(),
      x = ev.clientX - b.left,
      y = ev.clientY - b.top;
    if (y < -40 || y > H + 40) {
      last = null;
      return;
    }
    const speed = last ? Math.hypot(x - last.x, y - last.y) : 0;
    last = { x, y };
    hand = { x, y, wide: W * 0.055 + 24, tall: H * 0.3, force: Math.min(4.2, (hand?.force ?? 0) * 0.9 + 0.5 + speed * 0.05) };
    wake();
  };
  /** Sends one signal through every line, from the left edge. */
  const pulse = (strength = 1) => {
    for (let r = 0; r < rows; r++) {
      const t = (r + 0.5) / rows,
        amp = Math.sin(t * Math.PI) * strength;
      for (let i = 0; i < COLS; i++) h[r * COLS + i] += Math.exp(-(((i - 10 - 14 * Math.sin(t * 5)) / 7) ** 2)) * amp * (r % 2 ? 1 : -1) * 2.4;
    }
    wake();
  };
  const watch = new ResizeObserver(measure);
  watch.observe(host);
  if (!calm) addEventListener('pointermove', move, { passive: true });
  if (!calm) addEventListener('pointerdown', move, { passive: true });
  return Object.assign(
    () => {
      alive = false;
      watch.disconnect();
      removeEventListener('pointermove', move);
      removeEventListener('pointerdown', move);
      el?.classList.remove('lined');
      canvas.remove();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
    { pulse },
  );
}
