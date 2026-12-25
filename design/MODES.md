# Clear Sky and Thunderstruck

The site has two modes. It opens as **Clear Sky**. A strike on the cover turns it into **Thunderstruck**, and another turns it back.

| Mode | Look | Where |
| --- | --- | --- |
| Clear Sky | The redesign (19.0): paper, ink and terracotta. The dark and red squares recolour it. | `src/styles/site.css` |
| Thunderstruck | Yellow, black, lilac and pink, warped lettering, lightning. Its look is still being chosen. | `[data-theme='storm']` in `src/styles/storm.css` |

## Rules for Clear Sky

- No lightning, sparks or storm clouds. The one exception is the strike that starts the reveal.
- It may borrow the warped lettering, as RectifyCLIP and IntentBridge do.

## The pictures you can play with

Each project page has one, in `src/storm/scenes/`. `bare` is true in Clear Sky, and the scene then draws its calm version:
a fan of 149 branches, planks across a gap, a route on a plan, pages that step forward, a frame that reads code, a wheel of agents.

## The 3D canvas

It is fixed to the screen, except on the cover and beside the skills. There it moves into the page (`moor()` in `src/site/main.js`),
because a fixed canvas is always a frame behind a fast scroll.

## Build a private preview

```
PUBLIC_PREVIEW=1 npx astro build --outDir /tmp/site
node scripts/build-preview.mjs /tmp/site /tmp/preview "Portfolio preview"
```

A preview is one page without a server: the address stays put, the contact form is off, and resumes open from the live site.
