# portfolio

Personal site for Vidyuth. Static Astro site served from Cloudflare's CDN, with one
Cloudflare Worker in front for the contact API. Runs on free tiers; the only cost is the domain.

> **Status:** backend, data and tooling are in place, with all 13 projects and their
> interactive architecture graphs. The visual design (frontend) is still to come;
> `src/pages/index.astro` is a placeholder. See [FRONTEND.md](FRONTEND.md) for the
> contract the frontend builds on.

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
| Site | `src/` (Astro 7, React islands, MDX, TypeScript strictest) | Every page is pre-rendered HTML |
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

## Updating projects

1. Edit the write-up in the `portfolio` folder (one `.docx` per project).
2. `pip install python-docx && python3 scripts/import-project-docs.py "/path/to/portfolio"`
   regenerates `src/content/projects/*.json`. Slugs, lenses and featured projects are set at the top of the script.
3. If a project's architecture changed, edit `src/content/architecture/<slug>.json`.
   The build fails with a clear message if an edge, group or flow points at a component that doesn't exist.
4. `npm test` checks every project and graph; push and CI does the rest.

To add a new project: add its `.docx` with the next number, add the number to `PROJECTS` in the
importer, write `src/content/architecture/<slug>.json`, and drop a diagram PNG in `public/diagrams/`.

## Accounts (set up)

| Piece | Value / where |
| --- | --- |
| Cloudflare account ID | `97975e1cd6a1342738721e28a4285307` |
| D1 database | `portfolio`, id in `wrangler.jsonc` |
| Domain | `vidyuthb.com`, registered at Northwest, DNS on Cloudflare |
| Live URL | `https://vidyuthb.com` (also `https://portfolio.vidyuthb.workers.dev`) |
| Turnstile widget | `portfolio-contact`, site key `0x4AAAAAAGtZPjge0sfm5cv0` (public, for the frontend widget) |
| Resend | account created; sends from `onboarding@resend.dev` until a domain is verified |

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

**Still to do for the domain:** verify it in Resend and set `MAIL_FROM` to an address on
it (until then Resend only delivers to the account owner, so visitor auto-replies
fail quietly), and add the hostname to the Turnstile widget. If a `SITE_URL` repository
variable exists, set it to `https://vidyuthb.com`; it overrides the workflow default.

## Reading enquiries

```sh
npx wrangler d1 execute portfolio --remote --command \
  "SELECT created_at, name, email, subject, notified, acknowledged FROM enquiries ORDER BY created_at DESC LIMIT 20"
```
