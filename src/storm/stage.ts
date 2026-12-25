/** Canvas housekeeping: sharp pixels, resize, and no work while off screen. */
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export interface Palette { yel: string; ink: string; lil: string; mag: string; wht: string; deep: string }
/** The colours that every drawing shares. The page sets them (storm.css), so a scene always wears the theme around it. */
export const C: Palette = { yel: '#ffe600', ink: '#0b0a10', lil: '#b9a2ff', mag: '#ff2e93', wht: '#ffffff', deep: '#1b0f33' };
/** Reads the colours that apply to an element: --s-yel and so on. */
export function palette(el: Element): Palette {
  const css = getComputedStyle(el);
  return Object.fromEntries(Object.entries(C).map(([k, v]) => [k, hex6(css.getPropertyValue(`--s-${k}`).trim() || v)])) as unknown as Palette;
}
/** The build shortens #ffffff to #fff; the maths below needs all six. */
export const hex6 = (c: string) => (/^#...$/.test(c) ? c.replace(/\w/g, '$&$&') : c);
export const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
/** A colour as one pixel of an ImageData seen as 32-bit numbers. */
export const pixel = (hex: string) => ((255 << 24) | (parseInt(hex.slice(5, 7), 16) << 16) | (parseInt(hex.slice(3, 5), 16) << 8) | parseInt(hex.slice(1, 3), 16)) >>> 0;

export interface Scene {
  resize?(w: number, h: number): void;
  /** Return false when nothing is moving, and drawing stops until `wake()`. */
  draw(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, dt: number): boolean | void;
}
export class Stage {
  readonly ctx: CanvasRenderingContext2D;
  w = 0;
  h = 0;
  visible = false;
  private raf = 0;
  private prev = 0;
  private scene: Scene | null = null;
  readonly dpr: number;
  constructor(readonly canvas: HTMLCanvasElement, maxDpr = 2) {
    this.ctx = canvas.getContext('2d')!;
    this.dpr = Math.min(maxDpr, devicePixelRatio || 1);
  }
  private ends: (() => void)[] = [];
  stop() {
    cancelAnimationFrame(this.raf);
    this.scene = null;
    this.ends.forEach((f) => f());
  }
  run(scene: Scene) {
    this.scene = scene;
    const size = () => {
      const w = this.canvas.clientWidth;
      const h = this.canvas.clientHeight;
      if (!w || !h || (w === this.w && h === this.h)) return;
      this.w = w;
      this.h = h;
      this.canvas.width = Math.round(w * this.dpr);
      this.canvas.height = Math.round(h * this.dpr);
      scene.resize?.(w, h);
      this.frame(performance.now(), true);
    };
    const sized = new ResizeObserver(size);
    sized.observe(this.canvas);
    size();
    const seen = new IntersectionObserver(([e]) => { this.visible = e!.isIntersecting; if (this.visible) this.wake(); }, { rootMargin: '15% 0px' });
    seen.observe(this.canvas);
    const back = () => { if (!document.hidden && this.visible) this.wake(); };
    document.addEventListener('visibilitychange', back);
    this.ends.push(() => sized.disconnect(), () => seen.disconnect(), () => document.removeEventListener('visibilitychange', back));
  }
  wake() {
    if (!this.raf && this.scene) {
      this.prev = performance.now();
      this.raf = requestAnimationFrame((n) => this.frame(n));
    }
  }
  private frame(now: number, once = false) {
    if (!this.scene || !this.w) { this.raf = 0; return; }
    const dt = Math.min(0.05, Math.max(0, now - this.prev) / 1000);
    this.prev = now;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const more = this.scene.draw(this.ctx, this.w, this.h, now / 1000, dt);
    if (once) return;
    this.raf = more === false || !this.visible || document.hidden ? 0 : requestAnimationFrame((n) => this.frame(n));
  }
  /** Pointer position within the canvas, 0 to 1. */
  at(e: PointerEvent | MouseEvent): [number, number] {
    const b = this.canvas.getBoundingClientRect();
    return [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height];
  }
}
/** Frame-rate independent easing. */
export const ease = (from: number, to: number, rate: number, dt: number) => to + (from - to) * Math.exp(-rate * dt);

/** The lettering of labels drawn on a canvas. An outfit brings its own. */
export let FACE = '"Anybody Variable", Heros, sans-serif';
export const dress = (el: Element) => { FACE = getComputedStyle(el).getPropertyValue('--big').trim() || FACE; };
/** The same by day. */
export const PLAIN = 'Heros, Helvetica, Arial, sans-serif';
