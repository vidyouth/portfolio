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

## Accounts to set up (one-time)

1. **Cloudflare** (free): create an API token with *Workers Scripts: Edit*, *D1: Edit* and
   *Account Settings: Read*. Add `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` as
   GitHub Actions secrets. Until then, the Deploy workflow skips itself.
2. **D1:** `npx wrangler d1 create portfolio`, then paste the id into `wrangler.jsonc`.
3. **Turnstile:** add a widget for your domain. The site key goes in the frontend;
   `npx wrangler secret put TURNSTILE_SECRET_KEY` for the secret.
4. **Resend** (free, 3,000 emails/month): verify your domain, then
   `npx wrangler secret put RESEND_API_KEY`.
5. `npx wrangler secret put IP_HASH_SALT` with any long random string.
6. **Domain:** set `SITE_URL`, `CONTACT_TO` and `MAIL_FROM` in `wrangler.jsonc`, the
   `SITE_URL` repository variable in GitHub, and add the domain as a custom domain on the Worker.

## Reading enquiries

```sh
npx wrangler d1 execute portfolio --remote --command \
  "SELECT created_at, name, email, subject, notified, acknowledged FROM enquiries ORDER BY created_at DESC LIMIT 20"
```
