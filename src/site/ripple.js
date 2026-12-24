// Water over the display type. The real text stays in the page; while the water
// moves, a small WebGL canvas on top draws the same letters bent by the surface.
// It runs only while there are waves, and only for the element you are touching.

const QUAD = `#version 300 es
in vec2 p; out vec2 uv;
void main(){ uv = p*.5+.5; gl_Position = vec4(p,0.,1.); }`;

// r: height of the water, g: its speed
const WATER = `#version 300 es
precision highp float;
uniform sampler2D s; uniform vec2 px; uniform vec4 drop; uniform float ratio;
in vec2 uv; out vec4 o;
void main(){
  vec4 c = texture(s, uv);
  float around = (texture(s,uv+vec2(px.x,0.)).r + texture(s,uv-vec2(px.x,0.)).r
                + texture(s,uv+vec2(0.,px.y)).r + texture(s,uv-vec2(0.,px.y)).r) * .25;
  float v = (c.g + (around - c.r) * 1.7) * .982;
  float h = (c.r + v) * .992;
  vec2 d = (uv - drop.xy) * vec2(ratio, 1.);
  h += drop.z * exp(-dot(d,d) / (drop.w*drop.w));
  o = vec4(h, v, 0., 1.);
}`;

const LETTERS = `#version 300 es
precision highp float;
uniform sampler2D s, text; uniform vec2 px; uniform vec3 ink, fringe; uniform float ratio;
in vec2 uv; out vec4 o;
void main(){
  vec2 slope = vec2(texture(s,uv+vec2(px.x,0.)).r - texture(s,uv-vec2(px.x,0.)).r,
                    texture(s,uv+vec2(0.,px.y)).r - texture(s,uv-vec2(0.,px.y)).r);
  vec2 bend = slope * vec2(.5/ratio, .5);
  float a = texture(text, uv + bend).a;
  float near = texture(text, uv + bend * .72).a, far = texture(text, uv + bend * 1.28).a;
  float edge = clamp(abs(near - far), 0., 1.);
  float shine = smoothstep(.10, .55, slope.x*.6 + slope.y) * .5;
  float cover = max(a, edge * .85);
  o = vec4(mix(mix(ink, vec3(1.), shine), fringe, edge * .8) * cover, cover);
}`;

const MARGIN = 0.22; // room around the text for letters to move into, in heights

export function mountRipple(el, { intro = false } = {}) {
  const canvas = document.createElement('canvas');
  canvas.className = 'water';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl || !gl.getExtension('EXT_color_buffer_float') || !gl.getExtension('OES_texture_float_linear')) return () => {};
  el.append(canvas);

  const program = (fragment) => {
    const p = gl.createProgram();
    for (const [kind, code] of [
      [gl.VERTEX_SHADER, QUAD],
      [gl.FRAGMENT_SHADER, fragment],
    ]) {
      const s = gl.createShader(kind);
      gl.shaderSource(s, code);
      gl.compileShader(s);
      gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, 'p');
    gl.linkProgram(p);
    const at = {};
    return { use: () => gl.useProgram(p), at: (n) => (at[n] ??= gl.getUniformLocation(p, n)) };
  };
  const water = program(WATER),
    letters = program(LETTERS);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const texture = () => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ])
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  };
  const text = texture(),
    pools = [0, 1].map(() => ({ tex: texture(), fb: gl.createFramebuffer() }));
  let W = 0,
    H = 0,
    ratio = 1,
    ink = [0, 0, 0],
    drops = [],
    left = 0, // frames until the water counts as still
    alive = true,
    running = false,
    stale = true;

  /** Draws the letters exactly where the page has them. */
  function measure() {
    stale = false;
    const box = el.getBoundingClientRect(),
      m = box.height * MARGIN,
      dpr = Math.min(devicePixelRatio, 2),
      style = getComputedStyle(el);
    if (!box.width || !box.height) return false;
    Object.assign(canvas.style, { left: `${-m}px`, top: `${-m}px`, width: `${box.width + 2 * m}px`, height: `${box.height + 2 * m}px` });
    canvas.width = Math.round((box.width + 2 * m) * dpr);
    canvas.height = Math.round((box.height + 2 * m) * dpr);
    ratio = canvas.width / canvas.height;
    H = 128;
    W = Math.min(1024, Math.round(H * ratio));
    for (const pool of pools) {
      gl.bindTexture(gl.TEXTURE_2D, pool.tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, W, H, 0, gl.RGBA, gl.HALF_FLOAT, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, pool.fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, pool.tex, 0);
    }
    const c = document.createElement('canvas');
    c.width = canvas.width;
    c.height = canvas.height;
    const g = c.getContext('2d');
    g.scale(dpr, dpr);
    g.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    g.textBaseline = 'alphabetic';
    const upper = style.textTransform === 'uppercase',
      range = document.createRange(),
      metrics = g.measureText('H');
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      [...node.data].forEach((ch, i) => {
        if (!ch.trim()) return;
        range.setStart(node, i);
        range.setEnd(node, i + 1);
        const r = range.getBoundingClientRect(),
          up = metrics.fontBoundingBoxAscent,
          down = metrics.fontBoundingBoxDescent;
        g.fillText(upper ? ch.toUpperCase() : ch, r.left - box.left + m, r.top - box.top + m + (r.height - up - down) / 2 + up);
      });
    }
    ink = (style.getPropertyValue('--ink-rgb') || '32,32,30').split(',').map((n) => n / 255);
    gl.bindTexture(gl.TEXTURE_2D, text);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    return true;
  }

  function flow(drop) {
    const [a, b] = pools;
    water.use();
    gl.viewport(0, 0, W, H);
    gl.bindFramebuffer(gl.FRAMEBUFFER, b.fb);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, a.tex);
    gl.uniform2f(water.at('px'), 1 / W, 1 / H);
    gl.uniform1f(water.at('ratio'), ratio);
    gl.uniform4f(water.at('drop'), ...(drop ?? [0, 0, 0, 1]));
    gl.disable(gl.BLEND);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    pools.reverse();
  }

  function frame() {
    if (!alive || left-- <= 0) {
      running = false;
      el.classList.remove('wet');
      return;
    }
    requestAnimationFrame(frame);
    for (let i = 0; i < 3; i++) flow(drops.shift());
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    letters.use();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, pools[0].tex);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, text);
    gl.uniform1i(letters.at('text'), 1);
    gl.uniform2f(letters.at('px'), 1 / W, 1 / H);
    gl.uniform1f(letters.at('ratio'), ratio);
    gl.uniform3f(letters.at('ink'), ...ink);
    gl.uniform3f(letters.at('fringe'), 0.725, 0.294, 0.196);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    el.classList.add('wet');
  }
  function disturb(x, y, force, width = 0.07) {
    if (!running && stale && !measure()) return;
    if (drops.length < 60) drops.push([x, y, force, width]);
    left = 260;
    if (!running) {
      running = true;
      requestAnimationFrame(frame);
    }
  }

  let last = null;
  const where = (ev) => {
    const r = el.getBoundingClientRect(),
      m = r.height * MARGIN;
    return [(ev.clientX - r.left + m) / (r.width + 2 * m), 1 - (ev.clientY - r.top + m) / (r.height + 2 * m)];
  };
  const inside = ([x, y]) => x > 0 && x < 1 && y > 0 && y < 1;
  // The 3D model may sit in front of the letters, so follow the pointer on the whole page.
  const move = (ev) => {
    const at = where(ev);
    if (!inside(at)) {
      last = null;
      return;
    }
    if (last) {
      const dx = (at[0] - last[0]) * ratio,
        dy = at[1] - last[1],
        far = Math.hypot(dx, dy);
      if (far < 0.012) return;
      const n = Math.min(4, Math.ceil(far / 0.06));
      for (let i = 1; i <= n; i++)
        disturb(last[0] + ((at[0] - last[0]) * i) / n, last[1] + ((at[1] - last[1]) * i) / n, Math.min(0.16, 0.05 + far * 0.35) / Math.sqrt(n));
    }
    last = at;
  };
  const tap = (ev) => {
    const at = where(ev);
    if (inside(at)) disturb(...at, 0.55, 0.09);
  };
  addEventListener('pointermove', move, { passive: true });
  addEventListener('pointerdown', tap, { passive: true });
  const ro = new ResizeObserver(() => {
    stale = true;
    left = 0;
  });
  ro.observe(el);
  if (intro) setTimeout(() => alive && scrollY < innerHeight / 2 && [0.18, 0.62].forEach((x, i) => setTimeout(() => alive && disturb(x, 0.5, 0.6, 0.1), i * 260)), 500);

  return () => {
    alive = false;
    ro.disconnect();
    removeEventListener('pointermove', move);
    removeEventListener('pointerdown', tap);
    canvas.remove();
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
}
