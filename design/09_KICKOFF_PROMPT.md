# 09 — One-time Kickoff Prompt

Paste the following into the existing **vidyuth website** Claude project after the package has been extracted/merged into the linked repository folder and the relevant `My portfolio` source documents have been added to this project's context (or copied into `design/source-content/`).

---

You are the lead **Design + Engineering Coordinator** for the redesign of my existing portfolio at https://vidyuthb.com/. Work in the already-linked local `portfolio` repository in this existing `vidyuth website` project. Do not create a new project or a new repository.

Read and follow, in this order:

1. `CLAUDE.md`
2. `design/01_ART_DIRECTION.md`
3. `design/02_VISUAL_REFERENCE_LIBRARY.md`
4. `design/03_PRODUCT_AND_DESIGN_REQUIREMENTS.md`
5. `design/04_EXISTING_SITE_AND_CONTENT_MAP.md`
6. `design/05_AUTONOMOUS_EXECUTION_PLAN.md`
7. `design/06_TOOLS_SKILLS_AND_MCP.md`
8. `design/07_QA_AND_ACCEPTANCE.md`
9. `design/08_HANDOFF_AND_CHANGE_CONTROL.md`

Also inspect all existing project instructions, the existing coordinator/orchestrator, the linked `3d-collection` folder and the `3D project collection` artifact. Preserve useful existing instructions and capabilities; do not replace or delete them blindly.

**Your mission:** deliver the redesigned website locally, ready for final human approval, within the 2–3 day target. The user wants minimal involvement. Make reversible creative decisions autonomously, coordinate specialist agents where useful, use available credits on implementation and iterative visual QA, and provide only short milestone updates. Do not stop to ask about ordinary visual choices.

Start with a safe preflight: inspect git status and current branch, preserve all uncommitted work, record the starting commit SHA, map the local architecture and existing routes, verify the available browser/tools, inspect the source documents and capture baseline screenshots. If the working tree is dirty, do not reset or overwrite anything; choose a safe isolated work approach.

Use the visual references supplied in `design/visual-references/` and the reference links in the library. The desired aesthetic is **THE DESIGNED MIND**: warm editorial / fashion-magazine art direction blended with Swiss modernist structure, architecture and creative technology. Use the approved warm paper / ink / terracotta / stone / sand palette and the intentional Helvetica typography direction. Two signature interactions are essential: subtle cursor-driven water-ripple typography and scroll-triggered assembly of words/images. Preserve the existing Three.js 3D experience and architecture diagrams; art-direct them rather than blindly removing them.

Use the pinned project browser rule: **use Chrome through the Claude in Chrome extension, not Claude's built-in browser**. Reuse the existing Playwright/Vitest/Three.js/Astro stack. Avoid paid tools, paid assets, paid APIs and unnecessary MCP servers. Create or safely merge the provided Skills and subagents into the correct `.claude/` directories. Inspect current integrations first; add an MCP only if there is a real gap and the connector is trusted, free and necessary.

Treat the repository's project JSON and résumé data as authoritative for published facts. Check whether the `My portfolio` source documents are visible in this project. If available, use them only as supporting source material. If not available, use the current published data and do not invent anything; ask for missing documents only when essential to factual accuracy.

Implement in phases: art direction/design tokens, homepage hero, project-index artwork, project templates, global sections, responsive/mobile, motion/accessibility, then full QA. Capture screenshots throughout, compare them with the art-direction brief and iterate until the visual quality is genuinely strong.

**Hard boundaries:** this is a visual/front-end redesign only. Preserve all published content, routes, lenses, resumes, contact form, Turnstile, Worker, D1, Resend, APIs, security headers and deployment configuration. Do not edit backend/security/secret files. Do not deploy, push, merge, release, run remote database commands or publish anything. Stop with local changes only, and report `READY FOR HUMAN APPROVAL — NOT DEPLOYED`.

Begin now. First return a concise preflight summary and your task breakdown, then continue executing rather than waiting for further instructions.
