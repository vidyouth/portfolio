# Decisions

- **One idea runs through the site: the building.** The eight project models are stacked as the floors of a building on the cover. Scrolling takes it apart, each floor becomes a project, and the contact page puts it back together.
- **Name as the masthead.** The cover works like a magazine: VIDYUTH across the page, the building in front of it.
- **Flat paper colours.** No tone mapping in the 3D scene, so a lit model matches the page. The page itself catches the shadows.
- **Helvetica.** Neither Windows nor Android has Helvetica, and its files are not free. TeX Gyre Heros is a free Helvetica and looks the same everywhere. Space Grotesk sets headings, and Newsreader italic is kept for a few lines.
- **Ripple lettering is real text.** The WebGL water is drawn over the heading and the text stays in the page for search, selection and screen readers. It is off on touch, with reduced motion, and without a graphics card.
- **Scroll effects never hide content for good.** The hidden starting states exist only after the script has loaded.
- **Posters are SVG drawn in code** (`src/site/art.ts`), so they are sharp, small and original.
- **Contact stays dark**, because the spam check is set to its dark theme and `contact.js` must not change.
- **The running head is 99% opaque.** Chrome cut the bottom off the 3D canvas when the head covered its top completely.
- **Safety rules file is stored, not active.** `PRODUCTION_SAFETY_DENY_RULES.json` would also block the branch pushes the owner approved.
