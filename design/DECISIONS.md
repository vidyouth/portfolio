# Decisions

- **One idea runs through the site: the building.** The eight project models are stacked as the floors of a building on the cover. Scrolling takes it apart, each floor becomes a project, and the contact page puts it back together.
- **Name as the masthead.** The cover works like a magazine: VIDYUTH across the page, the building in front of it.
- **Flat paper colours.** No tone mapping in the 3D scene, so a lit model matches the page. The page itself catches the shadows.
- **Helvetica.** Neither Windows nor Android has Helvetica, and its files are not free. TeX Gyre Heros is a free Helvetica and looks the same everywhere. Since version 3 it is the only typeface: regular for titles, bold for the masthead and figures.
- **The line field replaced the water (version 3).** Four settings were compared: engraved, solid at rest, terrain and coarse. The blend of the first two stayed the most readable. Each line behaves like a taut string, so it reads as a machine drawing and not as water. The real text stays in the page. With reduced motion the lines stand still, and without a graphics card the plain lettering shows.
- **Every project has its own object (version 3).** Each one shows what the project does, for example a brick drawn out of a wall for vulnerability triage. They are modelled in Blender with the light in their corners calculated there. No icons and no shared template.
- **Every project name does what its project does (version 3).** RectifyCLIP straightens, IntentBridge meets under a deck, LogPulse spikes. One scroll value drives them all.
- **Contact picture (version 3).** Compared a landscape of lines, a concrete stair in hard light and a close crop of the building. The landscape won because it repeats the cover's lines and can move. The stair went to the about section.
- **Colours and theme are fixed.** The owner asked for every later version to keep them, with at most a slight detour.
- **Scroll effects never hide content for good.** The hidden starting states exist only after the script has loaded.
- **Posters are SVG drawn in code** (`src/site/art.ts`), so they are sharp, small and original.
- **Contact stays dark**, because the spam check is set to its dark theme and `contact.js` must not change.
- **The running head is 99% opaque.** Chrome cut the bottom off the 3D canvas when the head covered its top completely.
- **Safety rules file is stored, not active.** `PRODUCTION_SAFETY_DENY_RULES.json` would also block the branch pushes the owner approved.
- **One set of lines (version 4).** The lines have a job on every spread: splitting like a payout, straightening like a photo, jumping like a log. They avoid the text blocks, so the layout itself shapes them. Drawn on the graphics card, only while something moves.

## Version 6
- **One floor open at a time.** The cover says the projects are one building, so the projects section works like one. It also shows all eight names on every screen.
- **Lessons instead of figures on the homepage.** They are the most personal words in the write-ups. `lesson` in `src/site/art.ts` picks which one.
- **Colours by tokens.** Dark and red change only the tokens under `[data-theme]` in `src/styles/site.css`; layout and code are shared.

## Version 7
- **The visitor chooses the colours.** Paper is always the default. The choice is read before the first paint, so there is no flash.
- **One movement between pages.** The model is drawn live through the change, so it is the same object on both pages.

## Version 8
- **The building is the index.** Its names are ordinary links in the page. Only their height and the lines follow the 3D, so they work without it and with a keyboard.

## Version 9
- **One object from the cover to the contact form.** The models are the same eight objects all the way down: the building, the open project, the building again.
- **One project per screen.** The poster wall right after it is the overview, so the list rows were a repeat.

## Version 12
- **Titles rest straight.** Movement explains a title, but a still page has to look set with care. This replaces the composed names of versions 5 to 11.

## Version 13
- **Bars are drawn, not filled.** The main measurement is told apart by weight instead of a second colour, so the chart works on all five fields and in dark and red. The numbers themselves are unchanged.
