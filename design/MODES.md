# Clear Sky and the outfits

The site opens as **Clear Sky**. Every strike dresses it in the next outfit, and the strike after the last one clears the sky.
The cover's button, a click on the cover and the last square in the running head all strike. "Clear the sky" goes straight back,
and the next strike then carries on with the outfit after the one you left.

| Mode | Look |
| --- | --- |
| Clear Sky | The redesign (19.0): paper, ink and terracotta. The dark and red squares recolour it. |
| Tesla | Black steel, live arcs, wide lettering. The building stands behind the name. |
| Stardust | Everything is points of light on a night sky, with a fine high-contrast typeface. |
| City | A wet street at night. Every project has its own giant screen, and scrolling drives you from one to the next. |
| Posters | An endless wall of posters that you can drag. The project you scroll to comes off the wall. |
| Comic | Every project is a page of an action comic, and its panels slam into place as you arrive. |
| Orbit | The building floats apart above a planet while the sun comes up. |
| Pinball | One long pinball table. The name is a row of targets on a table you can play, and scrolling fires the ball to each project. |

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
   `apart` keeps the floors of the building away from each other. `sky` in the list puts stars or the planet behind every page.
3. `src/styles/outfits.css`: its colours and typeface (first part), and where the building stands on its cover (last part).
   The rest of every page follows from those.

`main.js` decides where everything stands, in every mode, so an outfit can't break the scrolling.

## Outfits that are a place: City, Posters, Comic and Pinball

`world: true` in the list. `src/outfits/worlds.js` gives such an outfit a canvas of its own behind the homepage, which takes the place
of the cover and of the project pages. The words and links of the page stay where they are, in front of it, so search engines, screen
readers and the keyboard see no difference. The next one is built and drawn once out of sight while you look at the cover, and one
that is no longer needed is put away with its memory.

- `street.js` (City): `LIGHT` is the colour of each project's screen. `outfits.css` repeats them as `--glow` for the project pages.
- `wall.js` (Posters): the wall, the hand and the poster that comes off. `sheets.js` draws the posters; a new project gets a plain
  one until it has its own.
- `comic.js` (Comic): `WIDE`, `TALL` and `COVER` are the page layouts, `INKS` the two colours of each page. The lettering is drawn once
  per page. `outfits.css` puts the yellow caption under the figure (`--x`, `--y`) and repeats the first ink as `--glow`.
- `pinball.js` (Pinball): `opening` builds the table you play, `step` moves the ball, `ramp` is the rail to the next project, `LOOKS` the
  lacquers. Click left or right of the middle, or press Z and M or the arrow keys. It plays itself until you do, and lets a ball go that
  stays below the letters.
- `hands: true` means that a click on the cover belongs to the world and doesn't strike. `drag(dx)` turns the model of a project.
- A world has `resize`, `frame({ p, dt, t, age, mouse })`, `refresh` (draws lettering again once the typefaces are here) and `destroy`.
  `p` is how far down the projects you are: 0 is the cover, 1 the first project, 1.5 halfway to the second.
- Without a graphics card the site shows its usual pages in the outfit's colours.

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
