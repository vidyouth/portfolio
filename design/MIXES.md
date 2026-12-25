# Three mixes of version 18 and the lightning design

One code base builds all three. `PUBLIC_MIX` chooses the mix, and nothing else differs between the builds.

| Mix | Idea | What it takes from each design |
| --- | --- | --- |
| `a` The live current | Version 18, with lightning as an event | Layout, colours and type of 18. Its one marked line carries a current, lightning strikes the building, and every project page has a full-screen picture you can play with. |
| `b` Lightning in paper and terracotta | The lightning layout in 18's colours | The letter wall, the wall of names and the eight playable posters. Only paper, ink, terracotta, sand and stone. |
| `c` Strike it | Two moods, never at the same time | Version 18 until you strike it. Then the whole site turns yellow, black, lilac and pink, and a second strike turns it back. |

## Rules that keep them from clashing

- One palette on screen at a time. Drawings read their colours from the page (`--s-*` in `src/styles/storm.css`).
- One display face per mood: Helvetica by day, Anybody in the storm. The letter tiles are drawn shapes.
- Lightning is a solid shape with an edge. No glow, and no flash of the full screen.
- With reduced motion, lightning appears only when you ask for it.

## Where things are

- `src/storm/`: lightning, letter walls and the eight playable scenes. `play.ts` starts and stops them.
- `src/styles/storm.css`: all of the styles for the mixes, including the storm theme.
- `MIX` in `src/site/templates.ts`: the only switch.

## Build a private preview

```
PUBLIC_MIX=a PUBLIC_PREVIEW=1 npx astro build --outDir /tmp/a
node scripts/build-preview.mjs /tmp/a /tmp/a-preview "Mix A"
```

A preview is one page without a server: the address stays put, the contact form is off, and resumes open from the live site.
