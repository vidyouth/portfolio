# Six new directions

Six different sites the calm page could become, for choosing from: Mirage, City, Rooms, Elastic, Posters, Dial.
An experiment. It is not part of the site's build.

    node labs/worlds/build.mjs out.html

`main.js` runs the strike, the scrolling and the pauses. Each file in `worlds/` is one design. `projects.js` holds the words, copied from `src/content/projects`.

## Second set: three more ideas

`node build.mjs <out.html> three` builds `stage` (Broadway), `comic` and `pinball`, the round shown after Mirage and Glass were turned down for the fifth outfit. The opening of Pinball is a real table: click, or press Z and M, to flip; it plays itself when nobody does. `window.lab({ to: 'pinball', p: 0, more: { secs: 120 } })` plays two minutes without drawing and logs whether the ball ever sticks.

## Posters on a ball

`node build.mjs <out.html> ball` builds `worlds/ball.js`, which replaces the wall in `worlds/posters.js` (it still draws the project posters; `Q` there sets how finely they are printed). Drag, swipe or scroll turns the ball in every direction, it settles with a poster square to you, and a click opens it. Poster 0 is about you: name, experience, education and contact.
