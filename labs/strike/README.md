# The strike

Eight effects for the moment the site changes from one look to the next.
An experiment for choosing a direction. It is not part of the site's build, and it borrows the looks from `labs/struck` and `labs/worlds`.

    node labs/strike/build.mjs effects.html pickers.html

`strikes.js` holds the effects: when each part happens, how things move and what the picture does.
`main.js` runs the page, the lightning and the clock. `words.js` copies the page's text into the picture, so a strike can break, melt or tear it.

Each strike has one bright flash, and Comic adds a softer one of its own as its title lands. That stays under the limit of three a second (WCAG 2.3.1).
With reduced motion the look changes at once, without a strike.

| Strike | Outfit | What happens |
| --- | --- | --- |
| Head to toe | Tesla | A ring of current dresses the building floor by floor |
| Sparkler | Stardust | The page burns like paper, and sparks write the name in the dark |
| Skyline | City | The page is a street plan, and the city grows out of it |
| Hot off the press | Posters | Three rollers print yellow, then red, then blue |
| Krakoom | Comic | A drawn bolt and a giant sound effect burst the page open |
| New planet | Orbit | The page curls into a planet, and the camera falls to its dawn |
| Ricochet | Pinball | The bolt becomes the ball, and the page flips over behind it |
| Fresh sheet | Clear Sky | No lightning: the old page is crumpled up and thrown away, and the model is stacked again |

Each strike is made for its own outfit. City, Posters, Comic and Pinball draw their own whole screen, so a strike works on a copy of their picture.
`sets.js` holds the pieces that are more than a flat picture: the sparks, the streets and the comic's big word.

The second page has four ideas for the outfit picker, in `picker.js` and `picker.css`. The small pictures in `previews/` are the covers without their words.
