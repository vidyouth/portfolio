# Data API

The site's own frontend is described in the [README](README.md#frontend). This is for building anything else on
the same data. Everything is served as static JSON, generated at build time. Build the UI
with any tool (Higgsfield, Claude, hand-written Astro/React); it only has to fetch these URLs.
Responses allow any origin (`Access-Control-Allow-Origin: *`), so a design tool's preview can read
them from the deployed site.

## Endpoints

| URL | What it returns |
| --- | --- |
| `/data/index.json` | Name, title, the three lenses (with resume PDF links), the colour legend for diagram components, and every endpoint below |
| `/data/projects.json` | All 8 public projects as cards: title, tagline, category, dates, headline result, lenses, featured flag, tech, repos, component count, and URLs |
| `/data/projects/{slug}.json` | One project in full: overview, problem, contributions, stack with reasons, features, challenges (problem / fix / lesson), design decisions, results tables, limitations, keywords, **and its architecture graph with a ready layout** |
| `/data/projects/{slug}/architecture.svg` | A ready-drawn diagram; every component is `<g data-node-id>` and every arrow `<g data-edge-id>` |
| `/data/projects/{slug}/architecture.mmd` | The same graph as Mermaid source |
| `/data/resume.json` | Education, experience, skills, certifications, summaries per lens (no email or phone) |
| `/data/papers.json` | Papers marked ready to list |
| `/data/schema/{project,architecture,contact}.json` | JSON Schemas for the above and for the contact form |
| `/resume/vidyuth-baraneetharan-{lens}.pdf` | Resume PDF per lens |
| `POST /api/contact` | Contact form; see below |

Lenses: `ml-research`, `ai-engineering` (suggested default for applications) and `fullstack`. Read
`?lens=` from the URL; sort projects with lenses containing the current one first.

## The interactive architecture

`project.architecture` contains:

- `nodes[]`: components. Each has `id`, `label`, optional `sublabel`, `kind`
  (`input`, `process`, `model`, `store`, `output`, `decision`), optional `group`, optional
  `status: "planned"`, and the content for the click panel: `description`, `details[]`, `tech[]`,
  `metrics[]` (`{label, value}`).
- `edges[]`: connections with `from`, `to`, optional `label`, `style` (`solid` or `dashed` for
  background, optional or planned paths) and optional `description`.
- `groups[]`: boxes around related components (for example "One database transaction").
- `flows[]`: named walk-throughs as an ordered `path` of node ids (for example "A sale becomes a
  payout"). Every consecutive pair is guaranteed to be an edge, so you can animate them step by step.
- `layout`: pixel positions from ELK: `nodes[id] = {x, y, width, height}`,
  `groups[id] = {…}`, `edges[id] = {points: [{x,y}…], label?: {x,y}}`, plus overall `width`/`height`.
  Draw boxes and polylines and you're done, or ignore it and lay out the graph yourself.
- `diagram`: the original hand-made PNG, a good static fallback.

Suggested behaviour: clicking a component opens a side panel with its description, details, tech and
metrics, and highlights its incoming and outgoing edges. A "Walk through" button steps through a
flow. Keyboard: components are focusable; Enter opens the panel, Esc closes it.

The quickest version: inline the SVG and add one listener.

```js
const svg = await (await fetch(`/data/projects/${slug}/architecture.svg`)).text();
el.innerHTML = svg;
const { architecture } = await (await fetch(`/data/projects/${slug}.json`)).json();
const byId = Object.fromEntries(architecture.nodes.map((n) => [n.id, n]));
el.addEventListener('click', (e) => {
  const g = e.target.closest('[data-node-id]');
  if (g) openPanel(byId[g.dataset.nodeId]);
});
```

## Contact form

`POST /api/contact` with JSON `{name, email, subject?, message, lens?, turnstileToken, website}`.
Render the Cloudflare Turnstile widget (site key from your Turnstile dashboard) and send its token;
keep `website` as a hidden, empty honeypot field. Responses: `201 {ok, id}`, `422 {error, fields}`
(show `fields[name]` under each input), `400` spam check failed, `429` too many messages.
The Content-Security-Policy in `public/_headers` already allows Turnstile.
