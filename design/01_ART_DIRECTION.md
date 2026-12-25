# 01 — Art Direction: THE DESIGNED MIND

## Creative brief

Create a personal portfolio that feels art-directed by a graphic designer with an editorial eye, built by someone who understands engineering. The website should communicate that Vidyuth is an AI/ML engineer with an unusually strong interest in fashion, architecture, graphic design, interiors and visual culture.

The intended reaction is: **“Wait, an AI engineer made this?!”** The site must still be credible, fast, readable and easy for a recruiter or collaborator to navigate. It is not a résumé template, a generic SaaS landing page or an experimental art piece that hides the work.

**Concept name:** THE DESIGNED MIND  
**Descriptor:** Editorial design × Swiss modernism × architecture × creative technology  
**Mood:** Sophisticated, editorial, warm, assured, understated, slightly experimental.  
**Personality:** Both professional and personal.  
**Creative balance:** 65% editorial/Swiss structure, 20% architectural visual culture, 15% expressive digital experimentation. This is a guide, not a rigid formula.

## Visual principles

1. **Composition before decoration.** Use grid, scale, cropping, negative space and alignment to create visual interest. Never add decoration to compensate for a weak layout.
2. **Editorial, not corporate.** Design project features like magazine spreads, exhibition posters or art-directed case-study covers rather than identical rounded cards.
3. **Swiss structure with controlled disruption.** Use a disciplined underlying grid, precise alignment, typographic hierarchy and asymmetry. Break the grid intentionally, not randomly.
4. **Warm materiality.** The site should feel like uncoated paper, ink, printed matter, concrete, warm light and tactile photography—not a neon software dashboard.
5. **Technology as visual material.** Use system diagrams, signal traces, data patterns, grids, masks and abstract 3D forms where they express the actual project.
6. **Restraint.** One or two memorable moments per section are better than animation everywhere.
7. **Clarity wins.** Visual expression must never compromise body-text readability, navigation, accessibility or the understanding of a project.

## Approved colour palette

| Token | Hex | Role |
|---|---|---|
| Paper | `#F1EEE7` | Primary page background; the warm paper foundation. |
| Ink | `#20201E` | Main text, dark surfaces, strong contrast. |
| Terracotta | `#B94B32` | Signature accent, markers, rules, selected graphic fields. |
| Stone | `#A7A69B` | Secondary metadata, quiet UI elements, muted fills. |
| Sand | `#D8D0C1` | Panels, subtle surface contrast, image frames. |

Suggested usage: paper is the dominant canvas; ink carries nearly all essential text; sand and stone support hierarchy; terracotta is selective and recognisable. Do not use terracotta as tiny body copy on paper unless contrast is measured and passes. Do not add arbitrary neon blue, purple, glowing gradients or a second unrelated accent palette. If another tone is genuinely needed for a project visual, keep it inside that project's artwork and subordinate it to the site identity.

Define CSS custom properties centrally. Do not scatter literal hex values through components.

## Typography system

### Helvetica is a deliberate signature

Use **Helvetica Neue / Helvetica** deliberately for navigation, utility text, labels, microcopy, metadata, buttons and selected headings. Respect font licensing: do not download, bundle or redistribute proprietary Helvetica font files. Use a system stack such as `"Helvetica Neue", Helvetica, Arial, sans-serif`; where Helvetica is unavailable, fall back cleanly to an existing or openly licensed sans-serif.

### Supporting typefaces

- **Display sans:** Space Grotesk (preferred) or a close, open alternative. Use for oversized expressive headings, numeric section markers and selected project titles.
- **Editorial serif:** a restrained serif such as Newsreader or Instrument Serif for occasional contrast—short pull quotes, one-line editorial accents or selected title words. Do not use it everywhere.
- **Body/UI:** Helvetica/Arial first, with a robust system sans fallback. Body copy should be highly legible and calm.

The repository currently includes `@fontsource/schibsted-grotesk`. Inspect the current font usage before adding dependencies. Prefer reusing what exists if it serves the direction. If adding fonts, choose open fonts with clear licenses and self-host only the weights actually used. Do not load a large font family or rely on multiple third-party font CDNs.

### Hierarchy

- Oversized display typography should be a major part of the composition, but its line length and wrapping must be art-directed at desktop and mobile sizes.
- Body text should usually be 16–18 CSS px on desktop and remain comfortable on mobile.
- Metadata can be small, but must remain readable and never become decorative noise.
- Establish a consistent scale for H1/H2/H3, project titles, body, captions, eyebrow labels and micro-metadata.
- Use uppercase sparingly for labels, section numbers and running headers; don't uppercase paragraphs.

## Layout and composition

- Use a consistent 12-column or equivalent responsive grid with a clear maximum content width and deliberate outer margins.
- Allow asymmetry: split columns, offset text blocks, image crops, vertical labels and occasional full-bleed visual sections.
- Use whitespace intentionally. Do not fill every empty area with shapes or text.
- Use fine 1px dividers, understated borders and clear section markers.
- Avoid the default web-app pattern of a centered heading followed by a row of identical rounded cards.
- Avoid excessive corner rounding. Use square or lightly rounded image frames where appropriate; reserve larger radii for actual interactive controls only when justified.
- Every page should have a clear reading rhythm and consistent grid logic.

## Imagery and graphic language

Prioritise:

- Architectural photography: concrete, geometric structures, stairs, façades, apertures, strong shadows, structural rhythms and human scale.
- Editorial photography and collage: image crops, overlapping frames, figure/architecture relationships, tactile paper-like composition and restrained colour grading.
- Abstract 3D: sculptural glass, translucent material, metal, liquid forms, soft reflections and light/shadow. Keep forms elegant and purposeful.
- Technical graphics: diagrams, timelines, signal traces, log patterns, masks, node networks, data plots and system maps.
- Original project artwork: bespoke poster-like artwork that translates each project's *actual* subject into a compelling visual.

The visual identity can draw on fashion, architecture, interiors, print and graphic design, but the portfolio must remain recognisably about engineering and real work. Do not use random stock photographs as fake project screenshots. Do not invent interfaces, dashboards, data, outcomes or metrics.

## Signature interactions

### A. Liquid / water-ripple typography

A memorable, subtle interaction inspired by the reference the user described: when the pointer moves near selected large letters, the letters gently ripple, bend or react as if disturbed by water.

Implementation requirements:

- Apply only to one or two selected display-text areas, ideally the hero headline and perhaps one transition phrase.
- Preserve real HTML text for accessibility, selection, search and screen readers. Do not replace the entire headline with a canvas bitmap.
- Prototype a lightweight local effect first: pointer-proximity letter transforms, an SVG displacement technique or a small shader if truly justified. Compare quality, performance and legibility before choosing.
- Keep the resting state beautiful and readable. The effect must not make the sentence difficult to read.
- Use `requestAnimationFrame` or CSS variables rather than a heavy React state update on every pointer event.
- Avoid expensive full-screen WebGL for a small typographic effect. Reuse existing Three.js only if it is genuinely the best fit.
- On touch devices, provide a tasteful static or tap-triggered alternative; never require hover.
- Respect `prefers-reduced-motion` and disable/reduce the effect when requested.
- Provide a graceful fallback if the effect fails or the browser lacks support.

### B. Scroll-triggered assembly / reveal

Inspired by the user's Heva Health reference: words, images and graphic layers should progressively appear, align and form a composition as the visitor scrolls.

Use purposeful choreography:

- Headings may reveal line-by-line or word-by-word.
- Image crops may reveal through masks or clipping, then settle into place.
- Metadata and small supporting elements may stagger after the main element.
- A section may visually assemble from separate pieces, but the end state must be stable and readable.
- Use IntersectionObserver and CSS transitions where possible. Add a library only when it clearly improves the interaction and is justified.
- Avoid scroll-jacking, forced scroll speed, long pinned scenes, excessive parallax or hiding meaningful content until JavaScript runs.
- Respect reduced-motion preferences; ensure all content is visible without animation.

### C. Other microinteractions

- Deliberate nav hover/active underline or marker movement.
- Project image hover can reveal a small amount of depth, crop movement or label change.
- Buttons should have refined, tactile hover/focus states.
- Cursor customisation is optional and should not be implemented unless it adds genuine value and doesn't harm accessibility.
- Avoid constant floating, pulsing, spinning, bouncing, glow or cursor-chasing decorations.

## Homepage experience — target composition

1. **Opening frame / hero:** Immediate sense of art direction. Small identity and issue-like metadata, editorial navigation, a large memorable statement and a signature visual. Candidate headline: “I build intelligent things. I care about how they’re designed.” Treat as proposed copy; use the site's current accurate positioning if more appropriate. Pair it with one concise line about AI/ML engineering and creative technology. Do not use fake location/status labels.
2. **Selected work:** A visual index of the real featured projects. Give each project its own carefully designed poster/composition that reflects the real work. Use varied proportions and editorial rhythm while keeping a coherent design system.
3. **About / point of view:** A short, human introduction that connects engineering with visual interests such as fashion, architecture and design. Use only facts in the approved source material. Do not invent a personal story or force a portrait if none is supplied.
4. **Experience and skills:** A clear editorial index, not a long list of pill badges. Preserve accurate roles, organisations, dates and skill names from the data sources.
5. **Contact / closing frame:** A strong final invitation, clear contact route and tasteful closing visual. Keep the existing contact form/API behaviour.

## Project pages

Project pages should feel like individual editorial case studies, not clones of a generic template. Keep their information architecture and real content, but present it with stronger hierarchy, artwork, structured metadata, diagrams, results and technical detail. The interactive architecture visualisation is an existing feature: preserve and art-direct it rather than replacing it with a static image.

## Reference hierarchy

Treat the user's own uploaded visual collage and palette screenshot as the strongest visual signal. Then learn from Flayks for graphic energy, Marc Kuiper for typography and restraint, Bruno Simon for memorable 3D interaction, Carter Ogunsola for distinctive technical identity, and Heva Health for scroll choreography. Do not copy layouts, logos, code, imagery or distinctive proprietary assets.

## What this should never look like

- Generic AI portfolio with blue/purple neon gradients, glassmorphism cards and glowing blobs.
- Corporate SaaS landing page with uniform cards, icon tiles and generic feature grids.
- Dark terminal theme as the primary visual identity.
- A pure art portfolio where technical work is impossible to evaluate.
- An over-animated page that is tiring, inaccessible or slow.
- A collage of unrelated stock images with no coherent art direction.
- A copied clone of any inspiration site.
