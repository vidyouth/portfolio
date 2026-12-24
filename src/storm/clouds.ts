/**
 * A thundercloud printed as halftone: one ink on a clear sheet, so whatever
 * colour lies underneath shows between the dots. Lit from inside by strikes.
 */
const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FRAG = `precision highp float;
uniform vec2 R;uniform float T,S;uniform vec3 INK;uniform vec4 F;uniform float A;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
float cloud(vec2 p){vec2 q=vec2(fbm(p+T*.03),fbm(p+vec2(5.2,1.3)-T*.02));return fbm(p+2.1*q+vec2(T*.05,0.));}
void main(){
 float a=.46;mat2 m=mat2(cos(a),-sin(a),sin(a),cos(a));
 vec2 g=m*gl_FragCoord.xy/S;vec2 c=(floor(g)+.5);vec2 px=(c*S)*m;
 vec2 uv=px/R.y;vec2 p=uv*vec2(2.1,3.);
 float d=cloud(p);float e=cloud(p+vec2(.05,.09));
 float lit=smoothstep(.0,.16,(d-e)+.055);
 float body=smoothstep(.34,.72,d);
 float glow=F.z*exp(-pow(distance(uv,F.xy/R.y)/F.w,2.)*3.);
 float ink=clamp(body*(1.02-lit*1.05)+.05-glow*1.3,0.,1.);
 float r=sqrt(ink)*.74;
 float k=length(fract(g)-.5);float o=1.-smoothstep(r-.75/S,r+.75/S,k);
 gl_FragColor=vec4(INK*o,o)*A;
}`;

export class Clouds {
  readonly canvas = document.createElement('canvas');
  private gl: WebGLRenderingContext | null;
  private u: Record<string, WebGLUniformLocation | null> = {};
  flash = { x: 0.5, y: 0.6, power: 0 };
  private last = -1;
  /** `cell` is the dot spacing in canvas pixels. */
  constructor(public cell = 7, public ink: [number, number, number] = [0.043, 0.039, 0.063]) {
    const gl = (this.gl = this.canvas.getContext('webgl', { premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false }));
    if (!gl) return;
    const prog = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(prog, s);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { this.gl = null; return; }
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.bindAttribLocation(prog, 0, 'p');
    gl.vertexAttribPointer(gl.getAttribLocation(prog, 'p'), 2, gl.FLOAT, false, 0, 0);
    for (const k of ['R', 'T', 'S', 'INK', 'F', 'A']) this.u[k] = gl.getUniformLocation(prog, k);
  }
  get ok() { return !!this.gl; }
  size(w: number, h: number) { this.canvas.width = Math.round(w); this.canvas.height = Math.round(h); this.last = -1; }
  /** Redraws at most 20 times a second: print does not need to move faster. */
  render(t: number) {
    const gl = this.gl;
    if (!gl || (this.last >= 0 && t - this.last < 0.05)) return this.gl ? this.canvas : null;
    this.last = t;
    const { width: w, height: h } = this.canvas;
    gl.viewport(0, 0, w, h);
    gl.uniform2f(this.u.R!, w, h);
    gl.uniform1f(this.u.T!, t);
    gl.uniform1f(this.u.S!, this.cell);
    gl.uniform1f(this.u.A!, 1);
    gl.uniform3f(this.u.INK!, ...this.ink);
    gl.uniform4f(this.u.F!, this.flash.x * w, (1 - this.flash.y) * h, this.flash.power, 0.42);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return this.canvas;
  }
}
