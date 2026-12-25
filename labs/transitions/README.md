# The transitions

What happens when a visitor changes the site from one look to another. There is no lightning in any of them.
An experiment for choosing a direction. It is not part of the site's build, and it borrows the looks from `labs/struck` and `labs/worlds`.

    node labs/transitions/build.mjs page.html

`transitions.js` holds them all: when each part happens, how things move and what the picture does.
`main.js` runs the page and the clock. `words.js` copies the page's text into the picture, so that it can burn, tear or fold with it.
`sets.js` holds the pieces that are more than a flat picture: the sparks, the streets, the comic's big word and the page that lies down.
`picker.js` and `picker.css` are the outfit picker: a small button that is always there, and a building with a look on each floor. The small pictures in `previews/` are the covers without their words.

Nothing flashes the whole screen, and the comic's big shapes are redrawn at most three times a second (WCAG 2.3.1).
With reduced motion the look changes at once.

| Transition | Look | What happens |
| --- | --- | --- |
| Head to toe | Tesla | The lights go down, and a ring of current dresses the building floor by floor |
| Sparkler | Stardust | A match is struck where you pressed, the page burns like paper, and sparks write the name in the dark |
| Skyline | City | The page is a street plan, and the city grows out of it from where you pressed |
| Hot off the press | Posters | Three rollers print yellow, then red, then blue |
| Krakoom | Comic | The page is inked, and a giant sound effect bursts it open |
| New planet | Orbit | The page curls into a planet, and the camera falls to its dawn |
| Ricochet | Pinball | A pinball is let loose where you pressed, and the page flips over behind it |
| Floor plan | Original | The page lies down and becomes a floor of the building, the one it had in the picker |
| Line drawing | Original | The page turns into a line drawing, and the model is drawn and coloured on the same sheet |

Each one is made for its own look. City, Posters, Comic and Pinball draw their own whole screen, so a transition works on a copy of their picture.
