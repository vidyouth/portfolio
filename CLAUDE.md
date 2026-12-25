# Vidyuth Portfolio — Project Instructions

## Mission

Redesign the existing portfolio as **THE DESIGNED MIND**: editorial/fashion-magazine art direction × Swiss modernist structure × architecture × creative technology. It should feel personal, sophisticated, memorable and professionally credible. Follow the detailed requirements in `design/01_ART_DIRECTION.md` through `design/08_HANDOFF_AND_CHANGE_CONTROL.md`.

## Existing system

- Existing site: `https://vidyuthb.com/`.
- Existing private repository: `vidyouth/portfolio`.
- Stack: Astro 7 static site, React, TypeScript, Three.js, ELK.js, Cloudflare Worker/D1 contact pipeline, Turnstile, Resend, Vitest and Playwright.
- Read `README.md` and `FRONTEND.md` before changing code.
- Key front-end files include `src/styles/site.css`, `src/layouts/Site.astro`, `src/site/templates.ts`, `src/site/main.js`, `src/site/arch.js`, `src/site/models.js`, `src/site/results.js` and `src/site/contact.js`.

## Always preserve

- Existing routes, project records, project facts, project architecture data/interaction, lens selection, SEO, 404, data endpoints, 3D project experience and contact behaviour.
- The owner had the résumé, its PDFs and the CGPA removed (25 December 2026). Don't bring them back.
- Do not edit Worker/backend/database/security/secret/deployment code. Keep all project facts as supplied; never fabricate outcomes, metrics or experience.
- Inspect git status before edits; preserve unrelated work.

## Design rules

- Use the palette `#F1EEE7`, `#20201E`, `#B94B32`, `#A7A69B`, `#D8D0C1` via central CSS tokens.
- Use Helvetica Neue/Helvetica/Arial system fallback for UI/metadata and selected headings. Never bundle proprietary Helvetica font files. Pair with a considered display sans and a restrained editorial serif.
- Use asymmetric but disciplined grids, large confident type, fine dividers, editorial spacing, architecture-inspired imagery, original project posters and restrained motion.
- Avoid generic SaaS cards, neon gradients, glows, glassmorphism and decoration without purpose.
- Implement subtle cursor-driven liquid typography and scroll-triggered text/image assembly as progressive enhancements with real DOM text, touch fallbacks, reduced-motion support and graceful failure.
- See `design/01_ART_DIRECTION.md` and `design/03_PRODUCT_AND_DESIGN_REQUIREMENTS.md` for the full rules.

## Tools and workflow

- Follow the pinned project preference: use Chrome through Claude in Chrome extension, not the built-in browser.
- Reuse existing Playwright, Vitest, Three.js and Astro dependencies. Avoid paid tools/services and unnecessary MCP servers.
- Use `.claude/skills/` for repeatable workflows and `.claude/agents/` for focused specialist work. Inspect and preserve any existing coordinator/agents before adding or merging.
- Capture screenshots and critique at desktop, tablet and mobile sizes after meaningful visual milestones.
- Run existing checks (`npm run check`, `npm test`, `npm run build:all`, `npm run test:e2e`) when appropriate. Do not substitute remote production systems for local tests.

## Absolute safety boundary

**Do not deploy, push, merge, release or publish.** Never run `npm run deploy`, `wrangler deploy`, remote D1 migrations/writes or production tests. Never inspect or print secrets. Do not modify `worker/`, `migrations/`, `src/site/contact.js`, `.env`, `.dev.vars`, Cloudflare/Resend/Turnstile settings or deployment workflows. User approval is required for any production action, even after all tests pass.

Exception the user approved on 24 December 2026: redesign milestones may be pushed to the branch `claude/project-thread-srdrqi` and shown in a pull request. Merging to `main` deploys the site, so it still needs the user's approval.

Current state and how to continue: `design/PROGRESS.md`.

## Communication

The user wants minimal reading and little manual involvement. Make reversible design decisions autonomously, delegate independent tasks, maintain `design/PROGRESS.md`, and provide short milestone updates. Ask only for essential facts or genuinely destructive decisions. Finish with `READY FOR HUMAN APPROVAL — NOT DEPLOYED`.
