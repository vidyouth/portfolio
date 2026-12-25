# Clear Sky and the outfits

The site opens as **Clear Sky**. Every strike dresses it in the next outfit, and the strike after the last one clears the sky.
The cover's button, a click on the cover and the last square in the running head all strike. "Clear the sky" goes straight back,
and the next strike then carries on with the outfit after the one you left.

| Mode | Look |
| --- | --- |
| Clear Sky | The redesign (19.0): paper, ink and terracotta. The dark and red squares recolour it. |
| Tesla | Black steel, live arcs, wide lettering. The building stands behind the name. |
| Stardust | Everything is points of light on a night sky, with a fine high-contrast typeface. |
| four more | To come. |

## Rules for Clear Sky

- No lightning, sparks or storm clouds. The one exception is the strike that starts the reveal.
- Every project's page is finished when it reaches the top, and stands still for `HOLD` screens.

## How to add an outfit

1. `src/outfits/list.ts`: its id and name, in the order the strikes bring them.
2. `src/outfits/<id>.js`: a function that returns
   - `scene`, `fov`, `bloom`, and `spin` (how fast the building turns by itself);
   - `dress(shape, 'model' | 'letter')`: the material for one model or one letter, as a three.js object;
   - `name({ W, V, wide, shapes })`: where the seven letters stand on the cover;
   - `update({ letters, stands, mode, … })`: anything that moves each frame;
   - optionally `back` (moves the building behind the name), `letter` (how thick the letters are) and `roam` (where the light wanders).

   Light that is added must use `GLOW` from `kit.js`, because the picture is see-through and lies over the page.
   Then add it to `MAKE` in `src/outfits/wardrobe.js`.
3. `src/styles/outfits.css`: its colours and typeface (first part), and where the building stands on its cover (last part).
   The rest of every page follows from those.

`main.js` decides where everything stands, in every mode, so an outfit can't break the scrolling.

## The pictures you can play with

Each project page has one, in `src/storm/scenes/`. `bare` is true in Clear Sky and in outfits without `live`, and the scene then draws
its calm version: a fan of 149 branches, planks across a gap, a route on a plan, pages that step forward, a frame that reads code,
a wheel of agents. Outfits with `live: true` get the versions with lightning.

## The 3D canvas

It is fixed to the screen, except on the cover and beside the skills. There it moves into the page (`moor()` in `src/site/main.js`),
because a fixed canvas is always a frame behind a fast scroll.

## Build a private preview

```
PUBLIC_PREVIEW=1 npx astro build --outDir /tmp/site
node scripts/build-preview.mjs /tmp/site /tmp/preview "Portfolio preview"
```

A preview is one page without a server: the address stays put, the contact form is off, and resumes open from the live site.
