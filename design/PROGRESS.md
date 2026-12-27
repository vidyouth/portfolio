# Progress

Status: overnight rounds until 06:29 UTC on 25 December 2026 (11:59 AM the owner's time). NOT DEPLOYED. The branch is `claude/project-thread-srdrqi`, pull request 8.

| Version | What it is | State |
| --- | --- | --- |
| 1 to 2 | The first redesign, reviewed by the owner (commit `bd91778`) | Shared |
| 3.0 | Line field, eight original objects, Helvetica only, composed names, new contact picture (tag `v3.0`) | Shared |
| 4.0 | One set of lines through every project, one type system, new skills and education (tag `v4.0`) | Shared |
| 5.0 | Project pages as magazine features, key numbers as full-page posters, posters that lift (tag `v5.0`) | Shared |
| 6.0 | Much shorter: the projects are eight floors and one opens at a time. Also a dark and a red version (tag `v6.0`) | Shared |
| 7.0 | Colours you can switch on the site, floors that grow into their project page, shorter project pages, the diagram set in type | Shared |
| 8.0 | The building on the cover is the index of projects; simpler skills and experience; the big number introduces the results | Shared |
| 9.0 | Every project fills the screen, with the rest of the building beside it; no list rows and less text | Shared |
| 10.0 | The next project waits at the end of each page as a live panel; whole posters; clearer diagrams | Shared |
| 11.0 | Skills shown on the building; Experience and Education together with a poster; Contact on one screen | Shared |
| 12.0 | Straight project titles that only move as they arrive; larger text; tidier phones and tablets | Shared |
| 13.0 | Project pages: poster stays beside the story; results in the project's colour, drawn as lines | Shared |
| 14.0 | Warm window light on the models; one red thread from the posters to the contact form | Shared |
| 15.0 | Project screens in three layouts, some with a huge cropped model; bigger building on the cover; less repetition | Shared |
| 16.0 | Resumes on the cover; huge models on their own pages; About on one screen | Shared |
| 17.0 | Last polish: each model is gone before the next title crosses it | Shared |
| 18.0 | Drag the building from side to side to turn it (asked for by the owner) | Shared |
| 19.0 | From the owner's notes: project pages keep their size, models travel as flat plans and stand up, models left, right and centre, the cover building follows the cursor | Shared |

Seven looks have been live since 25 December 2026 (pull request 9). Round of 26 and 27 December: smoother scrolling and transitions in every look (measured on the owner's laptop), no green and red flash after a transition, whole letters in Comic, City centred on laptops, no typing cursor in plain text and a new LinkedIn address. The owner approved putting it live once it was smooth.

Second round of 27 December (pull request 11): the Tesla and Orbit transitions are whole the second time too, clean letter edges in both, and much lighter drawing on phones. The owner chose the tag you pull (from the ideas in tag `ideas-5-to-8`): it hangs under the Change the look button on the cover, only until a visitor changes the look for the first time (`src/site/tag.js`). Visits are counted by Cloudflare, outside this repository.

## Night of 27 to 28 December 2026: House and Zoom (20.0 to 40.0)

NOT DEPLOYED. Branch `claude/project-thread-jinrvf`. A new look, House, opens the site; the older looks are still under Change the look. The house is `src/outfits/house.js`, its page parts are `src/styles/house.css`. Every version has its own preview, shared in the thread.

| Version | What it added |
| --- | --- |
| 20.0 | The building cut open: a room for every project, titles painted on the walls |
| 21.0, 22.0 | The light goes down as you read, and it is evening at the end of the page |
| 23.0 | The light switch in the running head |
| 24.0 | Walking round the model on a project page |
| 25.0 | The house builds itself while the site loads |
| 26.0 | All projects as a gallery of framed posters |
| 27.0 | A plan in the running head that shows where you are and flies to any room |
| 28.0 | "What I chose, and why", from the project records |
| 29.0 | The key number painted across the room, readable from one spot |
| 30.0 | Hiring for: `?lens=ai-engineering`, `ml-research` or `fullstack` opens the site for that work |
| 31.0 | About and the internship are told in their rooms |
| 32.0 | The tour that plays by itself; upright tablets and phones on their side |
| 33.0 | How it works as a town of blocks (`src/site/city.js`) |
| 34.0 | Results as beams, commands as keys |
| 35.0 | Lessons as a stair; a share picture for every page (`scripts/artwork/share.cjs`); a new 404 |
| 36.0 | On phones and tablets the house stays beside the skills |
| 37.0 | The edited house: half the wait in each room, the internship before the list of projects, no filter on the cover. Every room is a link again |
| 38.0 | Zoom, a second direction: flat posters that each hold the next one |
| 39.0 | Zoom with bold pages, posters beside the skills and the i of the name beside the contact form |
| 40.0 | The shape of each poster, larger than the page, behind the words of its project page and of Experience (`src/site/motifs.js`) |

Zoom is `src/outfits/zoom.js`, `src/styles/zoom.css` and `src/site/letter.js`. House opens the site; build with `PUBLIC_FIRST=zoom` to open it in Zoom, or change `FIRST` in `src/outfits/list.ts`.

Measured on the owner's laptop (1536 x 695): every frame of the house takes 7 to 14 ms, where 16 ms is still smooth. `tests/e2e/contact-api.spec.ts` needs to reach Turnstile, so it fails where that host is blocked.

## How a round works

1. A fresh critic sees only screenshots and names the worst things (`design/12_CRITIQUES.md`).
2. Research what would fix them, and drop ideas that do not suit this site.
3. Improve, check every size, run the tests, push to the branch.
4. Make a new preview for the version, so that every version stays viewable, and share it in the thread.

Keep the colours and the theme. The feedback behind version 3 is in `design/11_ROUND_2_FEEDBACK.md`.

## Set up again

1. `npm ci`, copy `.dev.vars.example` to `.dev.vars`, then `npm run build:all`.
2. Use the built site for review. `astro dev` also loads draft projects, which have no art direction yet.
3. Check at 1440x900, 1536x690 (the owner's laptop window), 820x1100 and 390x844.
4. When the owner approves, merge the pull request. Merging deploys the site.
