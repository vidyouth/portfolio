# portfolio

Personal site for Vidyuth. Static Astro site served from Cloudflare's CDN, with one
Cloudflare Worker in front for the contact API. Runs on free tiers; the only cost is the domain.

The homepage is laid out like a magazine: eight paper models stand as one building on the cover,
the projects are its eight floors, and scrolling opens one at a time. Each project
page has its architecture drawn on the page, which follows your scroll and opens each component
in place. [FRONTEND.md](FRONTEND.md) describes the data API behind it.

## How it fits together

```
GitHub push ─► CI (type-check, unit tests, build, e2e) ─► Deploy (D1 migrations + wrangler deploy)

Visitor ─► Cloudflare CDN ─► static files from dist/  (HTML, sitemap)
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
| Profile | `src/data/profile.ts` | Experience, education, skills and links |
| Lenses | `src/lib/lens.ts` | `ml-research`, `ai-engineering`, `fullstack`; `?lens=` in the URL |
| Contact API | `worker/` | Origin check, honeypot, Turnstile, 3/hour per sender, salted IP hash (raw IPs never stored), Resend with idempotency keys |
| Database | `migrations/` (Cloudflare D1) | Every enquiry is kept, with whether each email was sent |
| SEO | `src/components/Seo.astro`, sitemap, `robots.txt` | Canonical URL, Open Graph, JSON-LD `Person` |
| Security | `public/_headers` | CSP, HSTS, frame-ancestors none, nosniff, Permissions-Policy |
| Tests | `tests/unit` (Vitest), `tests/e2e` (Playwright on `wrangler dev`) | Mobile and desktop |

## Develop

```sh
npm ci
npx playwright install chromium        # once, for e2e tests
cp .dev.vars.example .dev.vars          # local secrets (Turnstile test key)
npm run dev                             # Astro dev server (site only)

npm run build:all                       # the site into dist/
npm run db:migrate:local
npm run preview                         # site + Worker + local D1 on :8787

npm run check && npm test && npm run test:e2e
```

## Frontend

| File | What it does |
| --- | --- |
| `src/lib/site.ts` | The data the pages show, taken from the projects, architectures and profile |
| `src/data/skill-projects.ts` | Which projects each skill lights up on the homepage |
| `src/site/loading.ts`, `src/styles/loading.css` | The loading page: the building goes up as the site arrives. Once a visit, never with reduced motion |
| `src/site/templates.ts` | HTML of the homepage and project pages, used at build time and in the browser |
| `src/site/main.js` | The 3D scene (Three.js) and moving between pages without a reload |
| `src/site/art.ts` | Each project's art direction: page colour, layout, headline figure, how its name is set, and poster |
| `src/site/models.js` | Loads the eight project objects from `public/models/` |
| `src/site/motion.js` | Words and pictures that assemble as you scroll |
| `src/site/field.js` | VIDYUTH on the cover, drawn as fine lines that move with the pointer |
| `src/site/lines.js` | The same lines behind every project, drawing what it does and parting around the text |
| `src/site/terrain.js` | The landscape of lines behind the contact form |
| `src/site/glide.js` | Scrolling with a mouse wheel or touchpad, in the same frame as the 3D |
| `src/site/pace.js` | Lowers the sharpness of the 3D when a device cannot keep up |
| `src/site/invite.js` | Four ideas that point at the Change the look button; only the preview shows them until the owner picks one |
| `src/data/about.ts` | The about text on the homepage |
| `scripts/artwork/` | Makes the pictures in `public/art/` and the objects in `public/models/` with Blender's Python package (`bpy`) |
| `src/site/arch.js` | The architecture on the page: components, lines, routes |
| `src/site/results.js` | Interactive results per project. **The numbers are copied from the write-ups, so update them here too** |
| `src/site/contact.js` | Contact form and Turnstile |

Without WebGL or a graphics card the models become still pictures, and with "reduce motion" on nothing moves by itself.
Design notes, decisions and image sources are in [design/](design/).
`public/og-default.png` is the picture shown when the site is shared; it is a screenshot of the homepage.

## Updating projects

1. Edit the write-up in the `portfolio` folder (one `.docx` per project).
2. `pip install python-docx && python3 scripts/import-project-docs.py "/path/to/portfolio"`
   regenerates `src/content/projects/*.json`. Slugs, lenses and featured projects are set at the top of the script.
3. If a project's architecture changed, edit `src/content/architecture/<slug>.json`.
   The build fails with a clear message if an edge, group or flow points at a component that doesn't exist.
4. `npm test` checks every project and graph; push and CI does the rest.

To add a new project: add its `.docx` with the next number, add the number to `PROJECTS` in the
importer, write `src/content/architecture/<slug>.json`, and drop a diagram PNG in `public/diagrams/`.
Then give it art direction in `src/site/art.ts` (the build fails without it), an object in `scripts/artwork/models.py` (run it, then `finish_models.py`) and results in `src/site/results.js`.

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
