# The strike

Six ideas for the moment lightning changes the site from one look to the next.
An experiment for choosing a direction. It is not part of the site's build, and it borrows the looks from `labs/struck`.

    node labs/strike/build.mjs out.html

`strikes.js` holds the six ideas: when each part happens, how things move and what the picture does.
`main.js` runs the page, the lightning and the clock. `words.js` copies the page's text into the picture, so a strike can break, melt or tear it.

Each strike has one bright flash, which stays under the limit of three a second (WCAG 2.3.1).
With reduced motion the look changes at once, without a strike.
