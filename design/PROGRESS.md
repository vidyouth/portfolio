# Progress

Status: finished, waiting for the owner's approval. NOT DEPLOYED. The branch is `claude/project-thread-srdrqi`.

| Milestone | State |
| --- | --- |
| 1. Design system, cover, ripple lettering, architecture images | Done |
| 2. Rest of the homepage, eight posters | Done |
| 3. Project pages, architecture diagrams, results | Done |
| 4. Phone, tablet, short windows, reduced motion, no WebGL | Done |
| 5. Independent design critique, full tests, final screenshots | Done |

## Continue from here

1. `npm ci`, copy `.dev.vars.example` to `.dev.vars`, then `npm run build:all`.
2. Use the built site for review. `astro dev` also loads draft projects, which have no art direction yet.
3. Check at 1440x900, 1536x640 (the owner's laptop window), 768x1024 and 390x844.
4. When the owner approves, merge the pull request. Merging deploys the site.
