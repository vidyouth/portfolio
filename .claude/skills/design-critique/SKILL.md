---
name: design-critique
description: Review browser screenshots against THE DESIGNED MIND and produce prioritised, specific visual fixes.
---

# Design Critique

Read the art direction and requirements before reviewing. Inspect actual browser screenshots, not only source code.

Review:
1. First impression and visual identity.
2. Grid, alignment, margins, whitespace and asymmetry.
3. Typography hierarchy, font choices, line breaks and legibility.
4. Palette balance and measured text contrast.
5. Image crop, visual relevance, quality and consistency.
6. Motion timing, scroll choreography and liquid type restraint.
7. Responsive layout, keyboard focus and reduced-motion behaviour.
8. Overall coherence between homepage, project pages and diagrams.

Return issues grouped as P0 (breaks usability or functionality), P1 (major visual/UX defect), P2 (polish). Each issue must identify the page/viewport, describe the observed issue, explain why it matters and propose a concrete fix. Avoid vague feedback such as “make it pop.”

After each correction pass, capture new screenshots and check whether the issue was actually fixed. Do not approve based only on a code diff.
