/**
 * A thundercloud printed as halftone: one ink on a clear sheet, so whatever
 * colour lies underneath shows between the dots. Lit from inside by strikes.
 */
const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
// Every dot has one size, so the cloud is worked out once per dot, on a small grid (INK), then printed (PRINT).
const HEAD = `precision highp float;uniform vec2 R,O,N;uniform float T,S;uniform vec3 INK;uniform vec4 F;uniform sampler2D G;
const mat2 m=mat2(.8961,-.4439,.4439,.8961);`;
const FILL = `${HEAD}
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
float cloud(vec2 p){vec2 q=vec2(fbm(p+T*.03),fbm(p+vec2(5.2,1.3)-T*.02));return fbm(p+2.1*q+vec2(T*.05,0.));}
void main(){
 vec2 px=((gl_FragCoord.xy+O)*S)*m;
 vec2 uv=px/R.y;vec2 p=uv*vec2(2.1,3.);
 float d=cloud(p);float e=cloud(p+vec2(.05,.09));
 float lit=smoothstep(.0,.16,(d-e)+.055);
 float body=smoothstep(.34,.72,d);
 float glow=F.z*exp(-pow(distance(uv,F.xy/R.y)/F.w,2.)*3.);
 gl_FragColor=vec4(clamp(body*(1.02-lit*1.05)+.05-glow*1.3,0.,1.));
}`;
const PRINT = `${HEAD}
void main(){
 vec2 g=m*gl_FragCoord.xy/S;
 float r=sqrt(texture2D(G,(floor(g)-O+.5)/N).r)*.74;
 float k=length(fract(g)-.5);float o=1.-smoothstep(r-.75/S,r+.75/S,k);
 gl_FragColor=vec4(INK*o,o);
}`;

export class Clouds {
  static live = new Set<Clouds>();
  static clear() { for (const c of Clouds.live) c.gl?.getExtension('WEBGL_lose_context')?.loseContext(); Clouds.live.clear(); }
  readonly canvas = document.createElement('canvas');
  private gl: WebGLRenderingContext | null;
  private passes: { prog: WebGLProgram; u: Record<string, WebGLUniformLocation | null> }[] = [];
  flash = { x: 0.5, y: 0.6, power: 0 };
  private last = -1;
  private grid: WebGLFramebuffer | null = null;
  private cells = '';
  /** `cell` is the dot spacing in canvas pixels. */
  constructor(public cell = 7, public ink: [number, number, number] = [0.043, 0.039, 0.063]) {
    const gl = (this.gl = this.canvas.getContext('webgl', { premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false }));
    if (!gl) return;
    Clouds.live.add(this);
    for (const frag of [FILL, PRINT]) {
      const prog = gl.createProgram()!;
      for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]] as const) {
        const s = gl.createShader(type)!;
        gl.shaderSource(s, src);
        gl.compileShader(s);
        gl.attachShader(prog, s);
      }
      gl.bindAttribLocation(prog, 0, 'p');
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { this.gl = null; return; }
      this.passes.push({ prog, u: Object.fromEntries(['R', 'O', 'N', 'T', 'S', 'INK', 'F', 'G'].map((k) => [k, gl.getUniformLocation(prog, k)])) });
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.grid = gl.createFramebuffer();
  }
  get ok() { return !!this.gl; }
  size(w: number, h: number) { this.canvas.width = Math.round(w); this.canvas.height = Math.round(h); this.last = -1; }
  /** Redraws at most 20 times a second: print does not need to move faster. */
  render(t: number) {
    const gl = this.gl;
    if (!gl || (this.last >= 0 && t - this.last < 0.05)) return this.gl ? this.canvas : null;
    this.last = t;
    const { width: w, height: h } = this.canvas;
    // The dot grid is turned by 26 degrees, so it needs more cells than the canvas is wide.
    const [c, k] = [0.8961, 0.4439];
    const O = [-1, Math.floor((-k * w) / this.cell) - 1] as const;
    const N = [Math.ceil((c * w + k * h) / this.cell) + 3, Math.ceil((k * w + c * h) / this.cell) + 4] as const;
    if (this.cells !== N.join()) {
      this.cells = N.join();
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N[0], N[1], 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.grid);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, gl.getParameter(gl.TEXTURE_BINDING_2D), 0);
    }
    this.passes.forEach(({ prog, u }, i) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, i ? null : this.grid);
      gl.viewport(0, 0, i ? w : N[0], i ? h : N[1]);
      gl.useProgram(prog);
      gl.uniform2f(u.R!, w, h);
      gl.uniform2f(u.O!, ...O);
      gl.uniform2f(u.N!, ...N);
      gl.uniform1f(u.T!, t);
      gl.uniform1f(u.S!, this.cell);
      gl.uniform3f(u.INK!, ...this.ink);
      gl.uniform4f(u.F!, this.flash.x * w, (1 - this.flash.y) * h, this.flash.power, 0.42);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    });
    return this.canvas;
  }
}
