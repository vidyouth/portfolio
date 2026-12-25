# 03 — Product and Design Requirements

These requirements are the acceptance contract for the redesign. A design that looks beautiful but breaks functionality is not complete.

## A. Non-negotiable preservation requirements

- Preserve all existing public routes and URL behaviour, including project detail pages, résumé PDFs, the data endpoints, sitemap, robots and 404 page.
- Preserve all published project content, project titles, descriptions, contributions, results, technologies, dates, links, architecture graph data and project ordering unless the current site already defines a dynamic rule.
- Preserve all three existing lenses: `ml-research`, `ai-engineering` and `fullstack`, including the `?lens=` behaviour and appropriate résumé links.
- Preserve the current 3D homepage/project collection. It may be visually integrated, refined or selectively repositioned, but do not remove or replace it without a documented technical/design reason and a safe fallback.
- Preserve individual project architecture diagrams and their interaction model: component details, graph connections, active flow/walk-through behaviours, keyboard access and planned/dashed edges.
- Preserve the contact form, Turnstile anti-spam widget, honeypot, validation messages, rate limiting, Worker API, D1 storage, Resend email and reply behaviour. Do not change backend code or production data.
- Preserve resume generation and the three PDF outputs.
- Preserve SEO metadata, canonical URL, Open Graph behaviour, JSON-LD Person data, sitemap, robots and security headers.
- Preserve current build, CI and deployment configuration. No deployment or production configuration work is in scope.

## B. Visual requirements

- Implement the art direction in `01_ART_DIRECTION.md` consistently across homepage, project pages, navigation, footer, contact, error states and responsive layouts.
- Build a clear global design system: colour tokens, typography tokens, spacing scale, grid, border rules, radii, breakpoints, motion durations/easing and focus styles.
- Ensure every section belongs to one coherent visual identity. Project artwork may vary, but typography, spacing, metadata, borders and layout logic should feel related.
- The first screen must communicate identity and personality immediately, without forcing the visitor to scroll to understand who the site belongs to or what the person does.
- The selected projects must be image-led and editorial. Avoid identical generic cards; use varied but systematic compositions.
- Project visuals must be representative of actual project topics and must not imply features or results that don't exist.
- Use thin dividers, careful captions, section numbers, running labels and deliberate negative space where appropriate.
- Avoid unnecessary UI chrome, decorative badges, excessive rounded corners, generic icon tiles, glows, glassmorphism and random gradients.

## C. Required page/section experience

### Homepage

- Header/navigation with clear active state and responsive mobile behaviour.
- Hero with strong typographic identity, concise accurate positioning, one memorable visual and clear path to selected work/contact.
- A selected-work section featuring real projects. Respect the current lens selection behaviour.
- About section with a human point of view connecting engineering to the user's documented interests in fashion, architecture, visual design and creative technology. Do not invent biography details.
- Experience, skills and education sections with real source data, designed as an editorial information system instead of a wall of tags.
- Resume actions that retain all lens-specific PDFs.
- Contact section and footer that retain existing contact functionality.

### Project detail pages

- Keep the existing project information hierarchy and exact content source, but refine its visual presentation.
- Use strong case-study titles, summaries, roles/contributions, technical stack, decisions, challenges, results and limitations where supplied.
- Maintain diagrams and architecture interaction. Improve line, node, label, group and flow styling so diagrams match the new identity and remain legible.
- Include a meaningful link/way back to work and adjacent navigation if already present.
- Do not make every project page visually identical if the actual project subject calls for a distinct poster treatment. Maintain shared design tokens and structure.

### Supporting pages and states

- 404 page should feel part of the design system.
- All empty/loading/error states must be styled and understandable.
- Resume PDFs should remain printable and readable; do not break generated layout while changing the site.
- Data endpoints must remain machine-readable and unchanged in shape.

## D. Project-artwork direction

Create one deliberate visual treatment per real project using its actual subject. Examples below are visual metaphors only, not factual claims:

- LogPulse / observability: event traces, incident timelines, signal paths, clusters, console-like data typography, restrained amber/terracotta indicators.
- ReferrAI / referral platform: connected nodes, pathways, a flow of referrals and conversions, structured editorial labels; avoid fake product dashboards.
- Vulnerability triage: source-code structure, scan layers, heatmap-like masks or classification marks; avoid implying vulnerabilities or accuracy numbers not in source.
- Computer vision / image understanding work: masks, image crops, segmentation layers, bounding geometry, before/after visual analysis only when source images and metrics actually exist.
- Research and prediction projects: restrained charts, grids, axes, trajectories or model diagrams using real supplied results only.

Claude must inspect the actual project list and source material first. If one of the example projects is not in the published project set, do not add it as a public project without an explicit existing record.

## E. Interaction and motion requirements

1. **Liquid type:** Create a subtle cursor-reactive water-ripple/distortion effect on one or two selected display phrases. The DOM text must remain real and accessible. No canvas-only text replacement.
2. **Scroll assembly:** Use progressive reveals/staggers/masks so text and imagery form a composition while scrolling. Core content must remain visible if JavaScript fails.
3. **Hover/focus:** Provide calm and consistent hover, active and keyboard-focus states. Hover is not the only way to access content.
4. **3D:** Retain and evaluate the existing 3D scene. Make it visually harmonious with the new editorial art direction. Preserve a flat/static fallback for browsers/devices without WebGL.
5. **Reduced motion:** Respect `prefers-reduced-motion` across all effects.
6. **Touch:** Provide non-hover alternatives; don't require cursor interaction on phones/tablets.
7. **Performance:** Avoid scroll listeners that trigger layout thrashing, unnecessary requestAnimationFrame loops, large animation libraries, repeated React re-renders, blocking scripts and massive image assets.

## F. Responsive requirements

Check at minimum:

- Desktop wide: 1920×1080 and 1440×900.
- Desktop/laptop: 1280×800.
- Tablet portrait: 768×1024.
- Mobile: 390×844 and 360×800.

Expected behaviour:

- No horizontal overflow, clipped critical text or broken grid.
- Hero headline wraps intentionally, not by accident.
- The editorial layout can simplify at small widths without losing hierarchy.
- Images maintain intentional crops and focal points.
- Navigation works on touch and keyboard.
- Heavy effects gracefully downgrade on mobile/low-power devices.
- Project architecture diagrams remain usable on narrower screens (scroll/zoom/pan only if already supported or a carefully designed responsive fallback).

## G. Accessibility and usability

- Maintain semantic heading order, landmark regions, button/link semantics and alt text for meaningful images.
- Keyboard navigation must work for navigation, project links, interactive diagrams, controls and forms.
- Focus must be clearly visible in the approved visual language.
- Do not use colour alone to communicate status or category.
- Maintain WCAG AA contrast for normal text (target at least 4.5:1) and large text (3:1); measure combinations rather than guessing. Terracotta may be a decorative/large type accent, not low-contrast body copy.
- Provide accessible labels for icon-only controls.
- Respect reduced motion and support zoom/reflow.
- Ensure page content is still understandable when animations and 3D are unavailable.

## H. Performance and reliability

- Avoid adding dependencies unless there is a measurable reason.
- Reuse the existing Three.js and Playwright packages where appropriate.
- Keep 3D code lazy/isolated where possible; do not load it for every page unnecessarily.
- Optimize/size imagery appropriately (prefer modern formats and responsive dimensions when feasible).
- Keep fonts local/self-hosted where practical, and do not bundle proprietary Helvetica files.
- Prevent layout shift; reserve image/render dimensions.
- Test with browser console and network failures; no uncaught runtime errors.
- Do not introduce external services requiring an API key, paid subscription or ongoing fee.

## I. Content and factual accuracy

- Use repository data and the transferred `My portfolio` source documents as sources of truth.
- Do not make up job titles, employers, project metrics, users, accuracy, scale, results, timelines, certifications or public claims.
- Do not expose private contact details, internal HR/onboarding information, credentials, secrets or private project notes.
- Keep wording changes to the minimum required for visual formatting. Preserve established project descriptions unless the source material explicitly approves a corrected wording.
- Where sources disagree, report the conflict and prefer the current published repository data until the user confirms otherwise.

## J. Out of scope

- No deployment, production publish, GitHub push, PR merge or release.
- No backend, Worker, D1 schema, migration, Resend, Turnstile, secrets, auth, contact API or production data changes.
- No domain/DNS/Cloudflare/CI/CD restructuring.
- No new public projects or unverified content.
- No paid fonts, stock images, plugins, APIs, design subscriptions or services.
- No complete replatforming or replacement of Astro.
