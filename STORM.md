# Storm

A maximalist version of the portfolio, on this branch only. The live site is unchanged.

**Idea.** "Vidyuth means lightning." Each project is a full-screen poster drawn live as its own kind of electricity:
ReferrAI is a branching discharge with 149 tips, RectifyCLIP a tilted tower of letters, LogPulse static that is filtered
down, Vuln Triage a strike on a line of code, IntentBridge a spark gap, Floor Plans a path to earth, Quill lightning rods,
HackForge a plasma globe.

**Look.** Yellow `#ffe600` leads, with ink `#0b0a10`, lilac `#b9a2ff`, a little magenta `#ff2e93` and white. Anybody (900,
50 to 150% wide) for display, Familjen Grotesk for text. Flat colour, halftone cloud, square blocks, zigzag cuts. No glow,
no full-screen flashing, nothing Indian.

**Rules.** One main colour per project, and at most two in its title. Every number on a poster comes from the project's own data. Text sits on flat colour. One main object per screen.
Everything stops off screen and holds still under reduced motion.

**Code.** `src/storm/field.ts` lays out the letter walls (`scripts/build-glyphs.py` makes `glyphs.json`), `bolt.ts` draws
lightning, `scenes/` holds the eight posters, `Poster.astro` and `projects.ts` their text, `circuit.ts` the architecture.

**Status.** Complete, three review rounds done. Preview: `node scripts/build-preview.mjs out.html` after `astro build`.

**Movement.** Posters stack: each holds for a moment while the next slides over it behind a torn edge (`Jag.astro`, `.slot`).
Lightning follows the pointer down the project list. Opening a project sweeps a yellow bolt across the screen (view
transitions). The halftone cloud is worked out once per dot, so it stays cheap on large screens.
