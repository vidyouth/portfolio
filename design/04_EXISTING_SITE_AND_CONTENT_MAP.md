# 04 — Existing Site, Codebase and Content Map

This map is based on the repository metadata and documentation inspected before this package was prepared. The coordinator must verify every path against the checked-out local repository before editing; the local working tree is authoritative.

## Repository and current stack

- Repository: `https://github.com/vidyouth/portfolio` (private).
- Live site: `https://vidyuthb.com/`.
- Default branch reported by GitHub: `main`.
- Framework: Astro 7, static output.
- UI: Astro templates plus React where used.
- Language: TypeScript (strict), JavaScript.
- 3D: Three.js.
- Diagrams/layout: ELK.js.
- Fonts: `@fontsource/schibsted-grotesk` currently included; inspect existing use.
- Contact: Cloudflare Worker, D1, Turnstile and Resend.
- Tests: Vitest and Playwright.
- Package runtime: Node.js 22 or newer.

## Important repository files identified

| Path | Known responsibility | Redesign instruction |
|---|---|---|
| `README.md` | Overall architecture, commands, deployment, data and system notes. | Read first; preserve its described architecture. |
| `FRONTEND.md` | Data API, project architecture data model and contact endpoint contract. | Read first; do not change data contract. |
| `package.json` | Dependencies and scripts. | Prefer existing dependencies; no needless library additions. |
| `astro.config.mjs` | Astro static output, integrations, site config. | Do not restructure. |
| `src/styles/site.css` | Main global stylesheet. | Likely primary global design-system implementation target. |
| `src/layouts/Site.astro` | Shared site layout. | Inspect navigation, shell, metadata and page composition. |
| `src/site/templates.ts` | Homepage and project page HTML templates, used in build and browser. | Major visual target; understand template/data flow before editing. |
| `src/site/main.js` | Three.js scene and page transitions. | Preserve and art-direct; test performance/fallback. |
| `src/site/arch.js` | Interactive architecture diagrams. | Preserve graph functionality; restyle carefully. |
| `src/site/icons.js` | Project icon shapes/colours. | Reassess visual treatment but preserve project identity mapping. |
| `src/site/results.js` | Interactive project results, copied from write-ups. | Do not alter metrics or claims. |
| `src/site/contact.js` | Contact front-end form and Turnstile. | Read-only / preserve. |
| `src/data/resume.ts` | Resume source data. | Preserve; don't invent or modify facts. |
| `src/content/projects/*.json` | Project write-ups imported into content JSON. | Preserve exact facts; derive artwork from them. |
| `src/content/architecture/*.json` | Architecture graphs and flows. | Preserve nodes, edges, groups and flows. |
| `src/pages/data/` | Static JSON endpoints. | Preserve response shape and paths. |
| `src/pages/projects/` | Project pages. | Preserve routes and template bindings. |
| `src/pages/resume/` | Resume page/PDF generation routes. | Preserve all variants and print layout. |
| `worker/` | Contact API implementation. | Out of scope; do not edit. |
| `migrations/` | Cloudflare D1 migrations. | Out of scope; do not edit or run remote migrations. |
| `public/_headers` | Security headers and CSP. | Preserve; no CSP relaxation for decorative effects. |
| `tests/unit/`, `tests/e2e/` | Unit and end-to-end tests. | Extend only for UI behaviour where appropriate; preserve existing tests. |
| `playwright.config.ts` | Browser test configuration. | Reuse; don't replace browser config unnecessarily. |

## Existing project behaviour noted in repository documentation

- The homepage presents project cases through a 3D scene; cases arrive, hold and leave.
- When WebGL is unavailable, the 3D cases become flat icons.
- When reduced motion is enabled, automatic motion is suppressed.
- Project pages contain interactive architecture graphs; clicking a node opens a detail panel and highlights adjacent edges; named flows can be walked through step-by-step.
- Existing lens names: `ml-research`, `ai-engineering`, `fullstack`. AI engineering is noted as the suggested default for applications.
- The site has static data endpoints, including `/data/index.json`, `/data/projects.json`, `/data/projects/{slug}.json`, `/data/resume.json` and `/data/papers.json`.
- The contact API requires Turnstile token and honeypot field and uses validation/rate limiting. Its details are in `FRONTEND.md` and `README.md`.

## Current local Claude project context shown by the user

The existing Claude project `vidyuth website` has:

- A linked local folder named `portfolio`.
- A `3d-collection` folder.
- An artifact named `3D project collection`.
- A pinned instruction: always use Chrome (Claude in Chrome extension) rather than Claude's built-in browser, and avoid paid tools.

The coordinator must inspect all three resources. The separate `3d-collection` folder/artifact may contain source assets or authoring material; do not assume it is disposable or duplicate. Preserve it unless inspection proves otherwise and the user approves cleanup.

## Separate Claude project: `My portfolio`

The user's screenshot shows the source context includes interview/project write-ups and résumé/skills material. These files may not be visible in `vidyuth website` automatically. Transfer them as described in `README_START_HERE.md`. Use them to enrich the design's understanding, but do not replace the current published project JSON with interview-prep claims.

Visible file names in the screenshot:

- `floorplan nvr interview prep`
- `intentbridge interview prep`
- `quill interview prep`
- `RectifyCLIP interview prep`
- `ReferrAI interview prep`
- `vidyuth courses and skills`
- `vidyuth resume 2`
- `vuln triage interview prep`

Other source documents may exist; inspect the project context if available.

## Required baseline before editing

The coordinator should:

1. Run `git status --short --branch` and inspect any existing changes. Do not reset, clean or overwrite unrelated work.
2. Record current commit SHA and branch.
3. Run a baseline local build/test where feasible before visual changes.
4. Capture desktop and mobile screenshots of the current homepage and at least one project detail page using Chrome, plus representative architecture and résumé pages.
5. Record current route list, current project count and the three lenses.
6. Inspect local `3d-collection` and artifact dependencies.

## Relevant commands from `package.json` / README

- `npm run dev` — Astro dev server.
- `npm run build` — Astro build.
- `npm run build:resumes` — generate résumé PDFs.
- `npm run build:all` — build site and PDFs.
- `npm run preview` — local Wrangler preview with Worker and local D1.
- `npm run check` — Astro check plus Worker TypeScript check.
- `npm test` — Vitest.
- `npm run test:e2e` — Playwright end-to-end tests.
- `npm run db:migrate:local` — local-only migration. Do not run the remote version.

Do not run `npm run deploy`, `wrangler deploy`, remote D1 commands or deployment workflows.
