/** Canvas housekeeping: sharp pixels, resize, and no work while off screen. */
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const C = { yel: '#ffe600', ink: '#0b0a10', lil: '#b9a2ff', mag: '#ff2e93', wht: '#ffffff' };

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
    new ResizeObserver(size).observe(this.canvas);
    size();
    new IntersectionObserver(([e]) => { this.visible = e!.isIntersecting; if (this.visible) this.wake(); }, { rootMargin: '15% 0px' }).observe(this.canvas);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && this.visible) this.wake(); });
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
