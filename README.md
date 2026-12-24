# portfolio

Personal site for Vidyuth. Static Astro site served from Cloudflare's CDN, with one
Cloudflare Worker in front for the contact API. Runs on free tiers; the only cost is the domain.

The homepage tells the projects as one scroll: 3D cases arrive, hold and leave. Each project
page has its architecture drawn on the page, which follows your scroll and opens each component
in place. [FRONTEND.md](FRONTEND.md) describes the data API behind it.

## How it fits together

```
GitHub push ─► CI (type-check, unit tests, build, resume PDFs, e2e) ─► Deploy (D1 migrations + wrangler deploy)

Visitor ─► Cloudflare CDN ─► static files from dist/  (HTML, PDFs, sitemap)
                         └► /api/* ─► Worker ─► Turnstile check ─► D1 (stored) ─► Resend
                                                                              ├► email to me (Reply-To = visitor)
                                                                              └► instant auto-reply to visitor
```

| Part | Where | Notes |
| --- | --- | --- |
| Site | `src/` (Astro 7, MDX, TypeScript strictest) | Every page is pre-rendered HTML |
| Frontend | `src/site/`, `src/styles/site.css`, `src/layouts/Site.astro` | See [Frontend](#frontend) |
| Projects | `src/content/projects/*.json` | Imported from the project write-ups by `scripts/import-project-docs.py`; schema in `src/lib/schemas.ts` |
| Architectures | `src/content/architecture/*.json` | Hand-written graph per project: components, connections, groups and walk-through flows; validated at build |
| Data API | `src/pages/data/` | Static JSON built at deploy time: `/data/index.json` lists every endpoint |
| Papers | `src/content/papers/*.md` | `draft: true` until you're ready to list them |
| Resume | `src/data/resume.ts` | Single source for the site and the PDFs |
| Lenses | `src/lib/lens.ts` | `ml-research`, `ai-engineering`, `fullstack`; `?lens=` in the URL |
| Resume PDFs | `src/pages/resume/print/[lens].astro` → `scripts/build-resumes.mjs` | Built on every deploy to `/resume/vidyuth-baraneetharan-<lens>.pdf` |
| Contact API | `worker/` | Origin check, honeypot, Turnstile, 3/hour per sender, salted IP hash (raw IPs never stored), Resend with idempotency keys |
| Database | `migrations/` (Cloudflare D1) | Every enquiry is kept, with whether each email was sent |
| SEO | `src/components/Seo.astro`, sitemap, `robots.txt` | Canonical URL, Open Graph, JSON-LD `Person` |
| Security | `public/_headers` | CSP, HSTS, frame-ancestors none, nosniff, Permissions-Policy |
| Tests | `tests/unit` (Vitest), `tests/e2e` (Playwright on `wrangler dev`) | Mobile and desktop |

## Develop

```sh
npm ci
npx playwright install chromium        # once, for resume PDFs and e2e tests
cp .dev.vars.example .dev.vars          # local secrets (Turnstile test key)
npm run dev                             # Astro dev server (site only)

npm run build:all                       # site + resume PDFs into dist/
npm run db:migrate:local
npm run preview                         # site + Worker + local D1 on :8787

npm run check && npm test && npm run test:e2e
```

## Frontend

| File | What it does |
| --- | --- |
| `src/lib/site.ts` | The data the pages show, taken from the projects, architectures and resume |
| `src/data/skill-projects.ts` | Which projects each skill lights up on the homepage |
| `src/site/templates.ts` | HTML of the homepage and project pages, used at build time and in the browser |
| `src/site/main.js` | Where the visitor stands as they scroll, and moving between pages without a reload |
| `src/site/building.js` | The building (Three.js): baked light, and artwork projected onto the rooms |
| `src/site/rooms.js` | Which room each project has |
| `src/site/garden.js` | The roof, the garden and the sky around it |
| `src/site/cats.js` | The cat in every room, which answers when you click it |
| `scripts/building/` | Makes the artwork, the rooms and their light; see below |
| `src/site/arch.js` | The architecture on the page: components, lines, routes |
| `src/site/results.js` | Interactive results per project. **The numbers are copied from the write-ups, so update them here too** |
| `src/site/contact.js` | Contact form and Turnstile |

Without WebGL or a graphics card the rooms become flat artwork, and with "reduce motion" on the page cuts from room to room.
`node scripts/preview.mjs` makes a copy in `dist-preview/` that runs without a server.
`public/og-default.png` is the picture shown when the site is shared; it is a screenshot of the homepage.

### The building

Each room's artwork is an SVG in `public/building/art/`, painted onto the room from one viewpoint. The rooms are
modelled and lit in Blender's Python module and saved as `public/building/room-N.*`. To make them again:

```sh
pip install bpy numpy pillow pyoidn fonttools
python scripts/building/posters.py      # artwork
node scripts/building/png.cjs           # the same as PNG, for the light that bounces off it
python scripts/building/build.py        # rooms and light, about 15 minutes; "3 --fast" does one room roughly,
                                        # "3 --still" only saves a picture of it in /tmp/still
```

`build.py`, `rooms.js` and `artOf` in `main.js` have to agree on the order of the rooms and where the artwork is.

## Updating projects

1. Edit the write-up in the `portfolio` folder (one `.docx` per project).
2. `pip install python-docx && python3 scripts/import-project-docs.py "/path/to/portfolio"`
   regenerates `src/content/projects/*.json`. Slugs, lenses and featured projects are set at the top of the script.
3. If a project's architecture changed, edit `src/content/architecture/<slug>.json`.
   The build fails with a clear message if an edge, group or flow points at a component that doesn't exist.
4. `npm test` checks every project and graph; push and CI does the rest.

To add a new project: add its `.docx` with the next number, add the number to `PROJECTS` in the
importer, write `src/content/architecture/<slug>.json`, and drop a diagram PNG in `public/diagrams/`.
Then give it a room and artwork (`src/site/rooms.js` and `scripts/building/`; the build fails without a room) and results in `src/site/results.js`.

## Accounts (set up)

| Piece | Value / where |
| --- | --- |
| Cloudflare account ID | `97975e1cd6a1342738721e28a4285307` |
| D1 database | `portfolio`, id in `wrangler.jsonc` |
| Domain | `vidyuthb.com`, registered at Northwest, DNS on Cloudflare |
| Live URL | `https://vidyuthb.com` (also `https://portfolio.vidyuthb.workers.dev`) |
| Turnstile widget | `portfolio-contact`, site key `0x4AAAAAAGtZPjge0sfm5cv0` (public, for the frontend widget) |
| Resend | sends from `hello@vidyuthb.com` (send-only; replies go to `CONTACT_TO`) |

GitHub Actions secrets the Deploy workflow needs (Settings → Secrets and variables → Actions):

| Secret | From |
| --- | --- |
| `CLOUDFLARE_API_TOKEN` | Cloudflare → My Profile → API Tokens, "Edit Cloudflare Workers" template plus *D1: Edit* |
| `CLOUDFLARE_ACCOUNT_ID` | the account ID above |
| `RESEND_API_KEY` | Resend → API keys (Sending access) |
| `TURNSTILE_SECRET_KEY` | Cloudflare → Turnstile → `portfolio-contact` → Settings |
| `IP_HASH_SALT` | any long random string |

The Deploy workflow copies the last three onto the Worker on every deploy, so
`wrangler secret put` is never needed by hand. Until the Cloudflare secrets exist
the workflow skips itself.

If a `SITE_URL` repository variable exists, set it to `https://vidyuthb.com`; it overrides
the workflow default.

## Reading enquiries

```sh
npx wrangler d1 execute portfolio --remote --command \
  "SELECT created_at, name, email, subject, notified, acknowledged FROM enquiries ORDER BY created_at DESC LIMIT 20"
```
