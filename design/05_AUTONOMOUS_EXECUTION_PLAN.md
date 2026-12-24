# 05 — Autonomous Execution Plan (2–3 Day Target)

## Mission

The project coordinator in the existing `vidyuth website` project is accountable for delivering a polished, locally tested, deployment-ready redesign in a **2–3 day working window**. This is a target for Claude's active work, not a promise of background completion. Keep the session running or resume it as needed; Claude Code subagents run within a session unless a supported background-agent workflow is available.

The user wants minimal involvement. Make reasonable reversible design decisions without repeatedly asking questions. Ask only when a missing source or a potentially destructive decision blocks accurate work. No deployment or push under any circumstances.

## Coordinator operating model

The lead session is the **Design + Engineering Coordinator**. It owns the plan, assigns independent tasks, resolves disagreements, enforces this brief, integrates changes and signs off QA. Inspect existing project instructions and any existing coordinator/orchestrator before adding or replacing anything. Extend the existing coordinator rather than creating competing orchestration systems.

Use these specialist agents where supported:

1. **Repository Auditor** — read-only codebase map, current functionality, routes, tests and risky files.
2. **Visual Researcher / Moodboard Curator** — studies reference sites and supplied images; extracts design principles and proposes original art direction. Read-only.
3. **Content & Data Verifier** — compares repository project content with transferred `My portfolio` docs; reports facts and conflicts, does not rewrite content.
4. **Frontend Implementer** — implements the approved design in the existing Astro architecture.
5. **Interaction Specialist** — prototypes liquid typography and scroll assembly; tests reduced-motion/touch/performance.
6. **Visual QA Critic** — uses Chrome screenshots and Playwright to critique desktop, tablet and mobile output; reports concrete fixes.

Parallelise bounded independent tasks (repository audit, reference research, content-source inventory). Do not have multiple agents edit the same global CSS/template files simultaneously. The coordinator should integrate all changes deliberately.

## Work strategy and checkpoints

### Day 1 — Understand, art-direct, prototype

**Phase 1: Safe preflight**
- Read this whole package and all existing `CLAUDE.md` files/instructions.
- Inspect the local git status and branch. Preserve user changes. Create a local feature branch such as `redesign/the-designed-mind` only if the worktree is safe and clean; otherwise use a separate worktree or preserve the user's existing branch and ask only if there is a real conflict.
- Inspect the linked `portfolio` folder, `3d-collection` folder and 3D artifact.
- Verify the repo stack and commands against the local files. Confirm the Chrome extension/browser connection.
- Capture baseline screenshots and run baseline checks.

**Phase 2: Research and content audit (parallel)**
- Visual researcher inspects the references in `02_VISUAL_REFERENCE_LIBRARY.md` and supplied screenshots.
- Repository auditor maps all route/template/component dependencies and identifies the safest implementation seams.
- Content verifier checks available source docs and published JSON; identifies which public projects are actual current entries.
- Coordinator creates `design/BASELINE_AUDIT.md`, `design/DECISIONS.md` and an approved implementation plan.

**Phase 3: Design system and homepage direction**
- Define CSS tokens, typography system, layout grid, responsive rules, image treatments and motion principles.
- Create original visual prototypes (CSS/SVG/Three.js) for hero and at least one project poster.
- Prototype both liquid typography and scroll-triggered assembly, then select the implementation that performs and reads best.
- Capture screenshots. Do not proceed to a broad site rewrite until the direction is internally coherent.

**Day 1 checkpoint:** Save a concise progress summary and hero screenshot. If the user is unavailable, do not halt on minor style preferences; use the approved palette/type direction and proceed.

### Day 2 — Implement the core experience

**Phase 4: Homepage and system implementation**
- Build the approved global layout and type/color system.
- Redesign the header, opening hero, project index, about, experience/skills, resume, contact and footer.
- Rework the existing 3D experience to harmonise with the editorial aesthetic while preserving its purpose and fallback.
- Implement the liquid type and scroll choreography as progressive enhancements.
- Create bespoke poster-style visuals for every currently published project using its real content.
- Avoid introducing a new application framework or replatforming.

**Phase 5: Project-page implementation**
- Restyle project detail templates and content sections.
- Restyle interactive architecture diagrams without changing graph data or interaction semantics.
- Ensure lens-based ordering and résumé actions still work.

**Day 2 checkpoint:** Capture screenshots of the homepage and at least two structurally different project pages. Review them against the acceptance contract. The coordinator should fix major design weaknesses before polishing.

### Day 3 — Responsive, refine and verify

**Phase 6: Responsive and motion refinement**
- Refine desktop, tablet and mobile layouts.
- Test touch alternatives, keyboard focus, reduced motion, WebGL fallback and image/font loading.
- Check no content is hidden when JavaScript or animations fail.

**Phase 7: Full QA and performance pass**
- Run static checks, unit tests, full build, résumé generation and end-to-end tests where local prerequisites are available.
- Verify routes, data endpoints, project count/lenses, resume downloads, architecture interactions and contact form behaviour in a local environment only.
- Inspect browser console/network errors and check layout shift/overflow.
- Capture final screenshots for every key route and viewport.

**Phase 8: Handoff**
- Save `design/FINAL_QA_REPORT.md`, `design/CHANGELOG.md`, screenshot set and known limitations.
- Summarise files changed, tests run, tests blocked, design choices, performance notes and rollback instructions.
- Stop with all changes local. Wait for explicit user approval before deployment or push.

## Autonomous decision rules

- Proceed autonomously on reversible visual choices consistent with the approved system.
- Prefer the smallest change that achieves the visual goal while respecting existing architecture.
- When two visual choices are both viable, choose one, document why and capture a screenshot; don't ask the user to arbitrate every detail.
- Do not create facts or assets that imply unsupported product capabilities.
- If a reference is inaccessible, use the supplied screenshot and documented interpretation; don't invent what the reference site does.
- If an MCP, plugin, font, image library or service requires paid access, an account, secret or new subscription, do not use it; choose a free local alternative.
- If the current coordinator cannot spawn agents, execute tasks sequentially itself and maintain the same checklist.
- Do not run a duplicate broad research pass after the references are already understood. Use credits on implementation, iteration and QA.

## Progress communication

The user does not want long explanations. Provide short milestone notes only:
- `Preflight complete — baseline and risks recorded.`
- `Art direction locked — hero prototype ready.`
- `Core pages implemented — project visuals and mobile refinement underway.`
- `QA complete — local build ready for your final visual approval.`

Do not dump large logs into the chat. Save details in the design folder and report only key findings, blockers and screenshots.
