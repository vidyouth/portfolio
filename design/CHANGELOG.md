# Changelog

## 19.0
From the owner's notes on 17.0 and 18.0, with 5.0 as the example.
- Each project has a page of its own again. It stands still for a moment and then scrolls away at its full size. Nothing folds or shrinks.
- Each model comes in across the title as a flat plan, lands and stands up in 3D, and folds flat again as its page leaves. Each one makes one move, and it stays clear of the words.
- The models stand on the right, on the left, in the middle, and above a title at the foot of the page.
- Back from 5.0: one large number for each project, and "3 of 8" with a way to skip the projects (wide screens).
- The building on the cover turns as you move the cursor, without holding the button. It tips up and down with the cursor and opens a little, so you can see between the floors. Dragging still works, and is how it turns on a phone.
- Removed: the folding floors, and code that nothing used.

## 18.0
- The building on the cover and the one beside the skills turn when you drag them from side to side, with a mouse or a finger. The lower floors follow a moment later, and it keeps turning a little when you let go. Dragging up and down on a phone still scrolls.
- The project names beside the building, and the resume links, now also show in windows from 1100px wide instead of 1200px.

## 17.0
- Between two projects, the first model is gone before the next title crosses its place, so titles are always readable.
- IntentBridge's name no longer slides off the edge while its halves part.

## 16.0
- The three resumes are linked on the cover. Phones and tablets have a Resume button that jumps to them. Before, they were only at the end of the page.
- LogPulse, Floor Plans and HackForge keep their very large model on their own pages.
- About fits on one screen, also in a low window.

## 15.0
- The eight project screens use three layouts on wide windows: the usual one, one turned around, and one where the model is larger than the screen and runs off its edge.
- The building on the cover is about a third larger and stands on the name.
- Removed: the small building beside each project, and the one in Contact, where the drawn mountains now stand alone. The building appears twice instead of all the way through.
- Skills no longer look switched off. All of them are the same colour, and a line under a skill means you can choose it.
- Without a graphics card, a project page opened with an empty half. It now shows a still picture of its model.

## 14.0
- The models are lit by a warm window instead of white light, and their shadows are soft and brown.
- One red line runs from the posters to the contact form. It follows the margin and the rule under each heading, and is drawn as far as you have read. With reduced motion it is complete from the start.
- "Projects" in the running head lands exactly on the first project. It stopped 52px short before, and the button was cut off.
- Next project: long names no longer run behind the model. The large number stays clear of its caption.
- Cover: no pale boxes behind the project names. Phones: less empty space around the skills building.
- Removed: the "All projects" button on project covers. The same link is in the running head and at the end of the page.

## 13.0
- Project pages: the problem and what the project does are one section. The poster fills the height of the screen beside it and stays while the words scroll. Pages are about 650px shorter.
- Results follow the big number in the same colour. Bars are five fine lines that swell as far as the value, like the name on the cover, and the values are large.
- The tilted building in RectifyCLIP's results has windows, as on its poster.
- The ReferrAI poster has more room under its title.

## 12.0
- Fixed after sharing: the "Open project" button on Explainable Vulnerability Triage was unreadable in dark and red. A test now checks every project button in every colour.
- Project titles stand straight on one line. Each still does what its project does, but only while it arrives or when you point at it.
- Larger text on the cover and in Experience, and a larger building beside the skills.
- Phones: the choices above diagrams and results fill a neat grid. Tablets: the building fills the cover.
- LogPulse's two repositories are named instead of "GitHub" and "GitHub 2".
- Removed: the bar over IntentBridge, the dimension line over the floor plan project, the red block in "Explainable".

## 11.0
- The building stands beside the skills. Choosing a skill slides out the floors of the projects that use it. Then it travels on to the contact section.
- Experience, education and certifications are one table, with the poster of the project the job was about.
- The whole contact section, with the résumés, fits on a laptop screen.
- Removed: the separate Education heading and the plain list of projects beside the skills.

## 10.0
- Every project page ends with a full-screen panel for the next project: its colour, its lines, its name and its live model. Opening it, the panel becomes the next page.
- "How it works": the lines now run right up to the words, and the side lanes have more room.
- The poster on a project page is always shown whole, with the text beside it.
- Removed: the cropped photo of the next project.

## 9.0
- Each project now fills the screen in its own colour, one sliding over the last. The building stands at the side, and each floor flies out of it, opens into the project's model, and flies back.
- Removed from the homepage: the rows of closed projects and the "What I learned" lines (they are still on each project page).
- Tablet and phone: larger names and models.
- Tabbing to a project's link brings that project up.

## 8.0
- Each floor of the building on the cover has a line to the name of its project. Pointing at a name pulls that floor out, and clicking opens the project. Below 1200 px the button stays instead.
- Skills: no small numbers. All project names are always listed, and choosing a skill lights up the ones that use it.
- Experience: what the job was comes first and large, the details after it.
- On project pages the big number now stands right before the results it introduces.
- Fixed: jumping from the top straight to Experience left the lines of a skipped project behind the text.
- Tablet: text on a project's floor no longer runs under its model.

## 7.0
- Three squares in the running head (in the footer on phones) switch between paper, dark and red. The choice is remembered in the browser.
- Opening a project grows its floor, or the "next project" block, into the title page, while the model flies to its new place. Going back does the reverse. This uses the browser's View Transitions and is skipped where it is missing or motion is reduced.
- "How it works" is set in large type on the lines, without boxes. The last step keeps its colour.
- Removed from project pages: the studio photo (the model, the poster and the next project already show one) and two ReferrAI figures that repeated the demo.
- Lines go around the names on project pages too. The 3D is drawn at 1.5 times the screen resolution or more.

## 6.0
- The homepage shows each project once. The eight spreads and the skills shelf of models are gone.
- The projects are the eight floors of the building. Scrolling opens one floor: its name grows, its model stands up and its lines are drawn.
- Each floor shows a lesson from the project's write-up. Project pages have a new "What went wrong, and what I learned" section with all of them.
- The building stands on the name on the cover. The about section has one picture. The poster wall runs edge to edge.
- Experience, education and skills share one ruled layout.
- Shadows stop at the edge of their floor.
- Two other versions of the same site: dark and red. The colours are in one place at the top of `src/styles/site.css`.

## 5.0
- Project pages: the project's own lines continue in the title spread, the problem opens in very large type, the poster fills half a page, and the key number fills a whole one.
- The next project is shown with its studio picture.
- Posters on the wall lift like paper and show the model underneath (mouse and keyboard).
- Fixed: models no longer cover letters, dates no longer sit on shadows, photo no longer runs under the about title.

## 4.0
- The cover's lines run through all eight projects. They draw what each project does, part around the text, and turn from one drawing into the next as you scroll. One line is always terracotta.
- The building stands below the name, so VIDYUTH is fully readable.
- Titles are regular weight everywhere; bold is for the name and figures.
- Skills show how many projects use them. Education is one ruled table.
- Calmer model angles, shorter shadows.

## 3.0
- The water effect is gone. VIDYUTH is drawn in fine lines that bend under the pointer like taut strings.
- Eight original 3D objects replace the icons, with studio pictures on the project pages.
- Helvetica only. Each project name is set to do what its project does.
- The contact page has a landscape of lines, and the about section a new picture.

## 2.0

- New design system: colours, type, spacing (`src/styles/site.css`).
- New homepage: cover, about, eight project spreads, poster wall, experience, skills, education, contact.
- New project pages: title spread, facts, story, architecture on a tinted field, results, previous and next.
- New 3D scene: paper models, sun and shadows, the building.
- New: water-ripple lettering, scroll reveals, project posters, five rendered images, running head, skip link, 404.
- New copy: the short about text in `src/data/about.ts`.
- Removed the unused Schibsted Grotesk font.
