# Original and its outfits

The site opens as **Original**. The "Change the look" button in the running head is on every page. It opens a building with a look on every
floor (`src/site/picker.js`, `src/styles/picker.css`). Picking one goes to the top of the homepage and plays a **transition**.

| Look | What it is | How it arrives |
| --- | --- | --- |
| Original | The redesign (19.0): paper, ink and terracotta. Three colours, under the building of looks. | The page lands as a floor plan and the building is put up on it. |
| Tesla | Black steel, live arcs, wide lettering. The building stands behind the name. | A ring of light runs down the building and dresses it floor by floor, then the letters. |
| City | A wet street at night. Every project has its own giant screen, and scrolling drives you from one to the next. | The page becomes a skyline that you fly through. |
| Posters | An endless flat wall of posters that moves in every direction. | The page is printed in layers of ink. |
| Comic | Every project is a page of an action comic, and its panels slam into place as you arrive. | A burst of lettering. |
| Orbit | The building floats apart above a planet while the sun comes up. | The page curls up into the planet. |
| Pinball | One long pinball table. The name is a row of targets on a table you can play, and scrolling fires the ball to each project. | A steel ball breaks the page. |

## Rules for Original

- No lightning, sparks or storm clouds. No transition has lightning either; only Tesla itself does.
- Every project's page is finished when it reaches the top, and stands still for `HOLD` screens.

## Transitions

- `src/change/stage.js` takes a picture of the page, changes the real page under it, and plays the way in `ways.js` over it. It starts
  from the floor that was picked. `sets.js` builds the 3D parts, `plan.js` the floor plan.
- A click or Escape skips it. With reduced motion, or without a graphics card, the look changes at once.
- If one fails, the new look simply shows.
- `clear` in `stage.js` is the moment a way has become the page. From then on the page itself shows and can be scrolled.
- The picture is as wide as the page without its scrollbar (`across()` in `picture.js`). With the full width of the window everything
  jumps at the end.

## The loading page

`src/site/loading.ts` puts it in the page, `main.js` reports how much has arrived (`arrived`), and it takes the colour of the look from
`--look` in `picker.css`. It shows once a visit, takes at least about two and a half seconds, leaves
at a click, a key or a scroll, and gives up after seven seconds. A preview has a tab on the left edge that plays it again (`scripts/build-preview.mjs`).

## Phones

The lines behind the pages are drawn once and stand still, shadows are coarser and the 3D is a little less sharp, because an even
movement needs the time. Measure a scroll before you add anything that draws with every step.

## How to add an outfit

1. `src/outfits/list.ts`: its id and name, in the order of the floors. Add its picture to `src/looks/`, its colours (`--c` for its floor, `--look` for the button and the loading page) to `picker.css`, and its way in to `WAY` and `HOT` in `src/change/stage.js`.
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
- `wall.js` (Posters): the wall, the hand and the poster that comes off. The homepage doesn't scroll here: `hang()` in `main.js` says
  what is off the wall (`data-wall`: a project's number, or `me` for the VIDYUTH poster, which opens about, experience and contact). `sheets.js` draws the posters; a new project gets a plain
  one until it has its own.
- `comic.js` (Comic): `WIDE`, `TALL` and `COVER` are the page layouts, `INKS` the two colours of each page. The lettering is drawn once
  per page. `outfits.css` puts the yellow caption under the figure (`--x`, `--y`) and repeats the first ink as `--glow`.
- `pinball.js` (Pinball): `opening` builds the table you play, `step` moves the ball, `ramp` is the rail to the next project, `LOOKS` the
  lacquers. Click left or right of the middle, or press Z and M or the arrow keys. It plays itself until you do, and lets a ball go that
  stays below the letters.
- `hands: true` means that a click on the cover belongs to the world. `drag(dx)` turns the model of a project.
- A world has `resize`, `frame({ p, dt, t, age, mouse })`, `refresh` (draws lettering again once the typefaces are here) and `destroy`.
  `p` is how far down the projects you are: 0 is the cover, 1 the first project, 1.5 halfway to the second.
- Without a graphics card the site shows its usual pages in the outfit's colours.

## House and Zoom

Both walk: the scroll goes from the cover through every project and out into About (`PASSAGES` in `src/site/main.js`). Then comes the internship, then the list of projects.

- **House** is a building cut open. The canvas draws the rooms, and the words stand on the floors.
- **Zoom** has one flat poster for every project in `SCENES` (`src/outfits/zoom.js`). `draw` paints it and `eye` says where the next one is. Keep the lower right free of the picture on wide screens, because the words stand there; on upright screens the picture ends at 44% of the height.

## The pictures you can play with

Each project page has one, in `src/storm/scenes/`. `bare` is true in Original and in outfits without `live`, and the scene then draws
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

A preview is one page without a server: the address stays put and the contact form is off.
