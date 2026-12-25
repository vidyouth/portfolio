# 07 — QA and Acceptance Checklist

The redesign is complete only when the visual experience, existing behaviour and technical build all pass. Save evidence in `design/qa/` and a summary in `design/FINAL_QA_REPORT.md`.

## 1. Visual review

Capture and inspect at least:

- Homepage: 1920×1080, 1440×900, 1280×800, 768×1024, 390×844 and 360×800.
- Two or more project pages with different content structures at desktop and mobile widths.
- A project architecture diagram at desktop and mobile widths.
- The resume route/PDF output and contact section.
- One screenshot with reduced motion enabled.
- The 3D scene and its no-WebGL/static fallback if testable.

Review for:

- Clear identity above the fold.
- Consistent paper/ink/terracotta palette.
- Helvetica used intentionally; supporting fonts feel coherent.
- Typography scale, line length, wrapping and baseline alignment.
- Deliberate asymmetry, grid alignment and whitespace.
- Project posters feel individually art-directed but belong to one system.
- Imagery quality, crop, subject relevance and asset-source records.
- No accidental blank areas, overlapped text or broken layers.
- Scroll choreography feels smooth and reveals content progressively.
- Liquid typography feels subtle and readable, not distorted to the point of illegibility.
- Interaction is restrained; no effect is added merely to decorate.

## 2. Functionality regression

- Every current route returns successfully and renders correct content.
- All existing published projects still appear; current project count is unchanged unless repository source shows otherwise.
- Project links open the correct pages.
- The three lenses (`ml-research`, `ai-engineering`, `fullstack`) still work, including URL parameter behaviour.
- All lens-specific résumé downloads open the correct PDFs.
- Static JSON endpoints remain present and retain their response shapes.
- Project architecture graph nodes, edges, groups, side panels, flows/walkthroughs and keyboard interactions continue to work.
- 3D homepage experience loads, transitions correctly and has a functioning fallback.
- Contact form front-end validation, labels, errors, Turnstile widget, honeypot and submission behaviour remain intact in a local test environment.
- Footer/navigation links, 404 and SEO output remain valid.

## 3. Accessibility

- Keyboard tab order is logical; no keyboard trap.
- All interactive controls have visible focus.
- Links/buttons use correct semantics and accessible names.
- Meaningful images have useful alt text; decorative imagery uses empty alt.
- Heading order and landmarks are appropriate.
- Contrast is checked. Target WCAG AA: 4.5:1 for normal text; 3:1 for large text and relevant graphical controls.
- `prefers-reduced-motion: reduce` stops or substantially simplifies motion.
- No information is communicated by colour alone.
- At mobile widths and 200% zoom, content remains usable without horizontal page overflow.

## 4. Performance and robustness

- No uncaught JavaScript exceptions on key routes.
- No major console errors or repeated failed network requests.
- No obvious layout shift caused by images, fonts or 3D canvas.
- Hero/3D and animation code does not block primary text rendering.
- No continuous high-frequency animation after the user stops interacting unless necessary.
- No unnecessary new dependencies or external APIs.
- Image file sizes/dimensions are reasonable; fonts only load needed weights.
- Touch devices and no-WebGL browsers degrade gracefully.

## 5. Automated checks

Use the scripts already defined by the repo (verify exact scripts locally first):

```bash
npm run check
npm test
npm run build:all
npm run test:e2e
```

`npm run test:e2e` may depend on a local Wrangler/D1 setup. If prerequisites are missing, report exactly what is blocked and run all other relevant tests. Never substitute remote production services for local tests.

If the local environment is missing dependencies, use `npm ci` based on the committed lockfile. Do not run database migrations against remote D1. The README describes a local-only migration script; use it only if needed for a local test and only after confirming it is safe.

## 6. Final report format

`design/FINAL_QA_REPORT.md` must contain:

1. Summary of what changed.
2. What was preserved.
3. Pages/routes tested.
4. Viewports tested.
5. Automated test commands and actual pass/fail results.
6. Browser console/network findings.
7. Accessibility/performance findings.
8. Any known issues or blocked checks.
9. Exact branch and current local commit (if any).
10. Confirmation that nothing was pushed, merged or deployed.

## Definition of done

- The site feels like one coherent editorial design identity, not a collection of disconnected experiments.
- The homepage is distinctive and immediately legible.
- The liquid type and scroll assembly exist as restrained, accessible enhancements.
- All published project cards/pages have considered visuals.
- Existing project diagrams, 3D collection, lenses, resumes, contact and routes still work.
- Mobile experience has been genuinely reviewed and refined.
- Required automated tests pass, or all failures/blocks are explicitly documented.
- Final screenshots and QA report are saved.
- All work remains local and awaits Vidyuth's explicit release approval.
