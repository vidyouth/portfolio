---
name: interaction-engineering
description: Design, implement and validate the portfolio's liquid typography and scroll-triggered editorial assembly with accessibility and performance safeguards.
---

# Interaction Engineering

Consult `design/01_ART_DIRECTION.md` and `design/03_PRODUCT_AND_DESIGN_REQUIREMENTS.md`.

## Liquid typography

- Preserve semantic HTML text.
- Prototype the lightest useful implementation: pointer-proximity letter transforms, a restrained SVG displacement filter, or a small shader only if justified.
- Limit the effect to selected display text, not all body text.
- Keep the baseline text legible and stable.
- Avoid React state updates for every pointer movement; use CSS variables or a requestAnimationFrame loop with cleanup.
- Stop work when the pointer leaves; avoid idle loops.
- Provide no-hover/touch fallback and reduced-motion fallback.

## Scroll assembly

- Prefer IntersectionObserver and CSS transitions for reveal/stagger/mask behaviour.
- Never hide content permanently if JS fails.
- Avoid scroll-jacking and forced scroll positions.
- Use small stagger values and restrained easing; do not reveal every element separately.
- Disable or simplify under `prefers-reduced-motion`.

## Validation

Test desktop pointer, mobile touch, keyboard use, reduced-motion, no-WebGL and slow/failed asset loading. Check CPU/GPU load and layout stability. Reuse the existing stack; add no animation library unless a clear benefit is demonstrated.
