/** The architecture as a live circuit: components are buttons, connections are current. */
import { jag, ribbon, type Pt } from './bolt';
import { C, Stage } from './stage';

interface Node { id: string; label: string; sublabel?: string; kind: string; status?: string; description: string; details: string[]; tech: string[]; metrics: { label: string; value: string }[]; x: number; y: number }
interface Edge { id: string; from: string; to: string; label?: string; style: string }
interface Data { nodes: Node[]; edges: Edge[]; flows: { label: string; path: string[] }[]; size: { w: number; h: number } }
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function mountCircuit(root: HTMLElement, p: Data, still: boolean) {
  const rows: Node[][] = [];
  [...p.nodes].sort((a, b) => a.y - b.y || a.x - b.x).forEach((n) => { const r = rows.at(-1); if (r && Math.abs(r[0]!.y - n.y) < 12) r.push(n); else rows.push([n]); });
  root.innerHTML = `<div class="keys flows" role="group" aria-label="Send current along a route">${p.flows.map((f, i) => `<button type="button" data-f="${i}" aria-pressed="false">${esc(f.label)}</button>`).join('')}</div>
  <div class="board"><div class="map"><canvas aria-hidden="true"></canvas>${rows.map((r) => `<div class="line">${r.map((n) => `<button type="button" class="node ${esc(n.kind)}" data-id="${esc(n.id)}" aria-pressed="false"><b>${esc(n.label)}</b>${n.sublabel ? `<span>${esc(n.sublabel)}</span>` : ''}${n.status ? '<span>Planned</span>' : ''}</button>`).join('')}</div>`).join('')}</div>
  <aside class="panel" aria-live="polite"></aside></div>`;
  const canvas = root.querySelector('canvas')!;
  const panel = root.querySelector<HTMLElement>('.panel')!;
  const el = Object.fromEntries([...root.querySelectorAll<HTMLElement>('.node')].map((n) => [n.dataset.id!, n]));
  const stage = new Stage(canvas);
  // Magenta marks the open component, except on a magenta page.
  const mark = root.closest('.hot') ? C.wht : C.mag;
  let lines: { e: Edge; a: Pt; b: Pt; mid: Pt[] }[] = [];
  let route: string[] = [];
  let head = 0;
  let open = '';
  const show = (id: string) => {
    open = id;
    const n = p.nodes.find((x) => x.id === id)!;
    Object.entries(el).forEach(([k, b]) => b.setAttribute('aria-pressed', String(k === id)));
    panel.innerHTML = `<h3>${esc(n.label)}</h3><p>${esc(n.description)}</p>${n.metrics.length ? `<dl>${n.metrics.map((m) => `<div><dd>${esc(m.value)}</dd><dt>${esc(m.label)}</dt></div>`).join('')}</dl>` : ''}${n.details.length ? `<ul>${n.details.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>` : ''}${n.tech.length ? `<p class="small">Built with ${esc(n.tech.join(', '))}</p>` : ''}`;
    stage.wake();
  };
  Object.entries(el).forEach(([id, b]) => b.addEventListener('click', () => { route = []; press(-1); show(id); if (innerWidth < 900) panel.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' }); }));
  const press = (i: number) => root.querySelectorAll('.flows button').forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
  root.querySelector('.flows')!.addEventListener('click', (ev) => {
    const b = (ev.target as HTMLElement).closest('button');
    if (!b) return;
    const i = +b.dataset.f!;
    route = p.flows[i]!.path;
    head = still ? route.length : 0;
    press(i);
    show(route[0]!);
  });
  show(p.nodes[0]!.id);
  const measure = () => {
    const box = canvas.getBoundingClientRect();
    lines = p.edges.map((e) => {
      const [a, b] = [el[e.from]!.getBoundingClientRect(), el[e.to]!.getBoundingClientRect()];
      const same = Math.abs(a.top - b.top) < 8;
      const down = b.top > a.top;
      const right = b.left > a.left;
      const A: Pt = same ? [right ? a.right : a.left, a.top + a.height * 0.5] : [a.left + a.width * (0.5 + Math.max(-0.3, Math.min(0.3, (b.left - a.left) / 900))), down ? a.bottom : a.top];
      const B: Pt = same ? [right ? b.left : b.right, b.top + b.height * 0.5] : [b.left + b.width * (0.5 + Math.max(-0.3, Math.min(0.3, (a.left - b.left) / 900))), down ? b.top : b.bottom];
      const q = (v: Pt): Pt => [v[0] - box.left, v[1] - box.top];
      return { e, a: q(A), b: q(B), mid: jag(q(A), q(B), 0.1, Math.random, 14) };
    });
  };
  // The first route runs by itself once, when the circuit comes into view.
  if (!still) new IntersectionObserver(([e], io) => { if (e!.isIntersecting) { io.disconnect(); if (!route.length && open === p.nodes[0]!.id) root.querySelector<HTMLButtonElement>('.flows button')?.click(); } }, { rootMargin: '0px 0px -45% 0px' }).observe(canvas);
  let age = 0;
  stage.run({
    resize: measure,
    draw(ctx, w, h, _t, dt) {
      ctx.clearRect(0, 0, w, h);
      if (route.length && head < route.length) {
        const was = Math.floor(head);
        head = still ? route.length : head + dt / 0.85;
        const now = Math.min(route.length - 1, Math.floor(head));
        if (now !== was && route[now] !== open) show(route[now]!);
      }
      age += dt;
      const flick = age > 0.09;
      if (flick) age = 0;
      let live = false;
      for (const l of lines) {
        const i = route.findIndex((r, k) => r === l.e.from && route[k + 1] === l.e.to);
        const on = i >= 0 && head > i;
        const near = !route.length && (l.e.from === open || l.e.to === open);
        ctx.setLineDash(l.e.style === 'dashed' && !on ? [9, 8] : []);
        ctx.strokeStyle = near ? mark : C.ink;
        ctx.lineWidth = near ? 9 : 4;
        ctx.beginPath();
        ctx.moveTo(...l.a);
        ctx.lineTo(...l.b);
        ctx.stroke();
        const an = Math.atan2(l.b[1] - l.a[1], l.b[0] - l.a[0]);
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(...l.b);
        ctx.lineTo(l.b[0] - Math.cos(an - 0.45) * 20, l.b[1] - Math.sin(an - 0.45) * 20);
        ctx.lineTo(l.b[0] - Math.cos(an + 0.45) * 20, l.b[1] - Math.sin(an + 0.45) * 20);
        ctx.fillStyle = ctx.strokeStyle;
        ctx.fill();
        if (on) {
          live = true;
          if (flick && !still) l.mid = jag(l.a, l.b, 0.13, Math.random, 9);
          ctx.beginPath();
          ribbon(ctx, l.mid, 11, 6, Math.min(1, head - i));
          ctx.strokeStyle = C.ink; ctx.lineWidth = 7; ctx.stroke();
          ctx.fillStyle = C.yel; ctx.fill();
        }
      }
      return !still && (live || (route.length > 0 && head < route.length));
    },
  });
}
