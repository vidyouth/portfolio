# 08 — Handoff, Progress and Change Control

## Communication style

The user wants minimal reading. Keep chat updates to 2–4 short sentences at meaningful milestones. Save detailed technical notes in files rather than pasting long reports.

## Project artefacts to maintain

Create/update these files during execution:

- `design/BASELINE_AUDIT.md` — current layout, routes, dependencies, baseline test status and key risks.
- `design/DECISIONS.md` — short record of important design and implementation decisions.
- `design/PROGRESS.md` — checklist and milestone status.
- `design/ASSET_SOURCES.md` — source/license notes for any externally sourced imagery or fonts.
- `design/qa/` — before/after screenshots and QA images.
- `design/CHANGELOG.md` — concise user-readable list of changes.
- `design/FINAL_QA_REPORT.md` — actual verification results.

## Git and rollback

- Inspect `git status` before any edits.
- Never discard unrelated changes, reset the branch, clean the working tree or overwrite untracked files.
- If clean, create a local branch `redesign/the-designed-mind`. If branch creation is unsafe or the user already has a suitable branch, keep work isolated using a safe worktree/branch approach.
- Local commits are optional checkpoints. They are permitted only after inspecting the diff and confirming they contain only redesign work. Do not push them.
- Keep changes reversible and avoid broad file rewrites where a focused stylesheet/template change is sufficient.
- Record the starting commit SHA and the working branch in the final report.

## File protection boundaries

Read relevant backend and security code when necessary to understand dependencies, but do not edit:

- `worker/` or any Cloudflare Worker logic;
- `migrations/` or D1 schema;
- `src/site/contact.js` or the contact API contract;
- `.env`, `.dev.vars`, credentials, tokens, secrets or local account files;
- Cloudflare configuration, deployment workflows, DNS/domain configuration, Turnstile/Resend secrets;
- resume source data or project fact data unless there is an explicit, evidence-backed issue and the change is clearly content-only and separately approved.

For this task, keep project facts and backend untouched. Visual presentation may consume data but must not rewrite it.

## Actions that are forbidden until the user explicitly approves

- `git push` or any remote branch push;
- PR creation/merge or merge into the default branch;
- `git merge`, release tagging or publishing;
- `npm run deploy`, `wrangler deploy`, Cloudflare deployment actions;
- remote D1 migrations, remote D1 writes or production contact tests;
- DNS, domain, Cloudflare, Resend or Turnstile changes;
- any paid resource or subscription purchase.

Even if tests pass or Claude believes the result is ready, stop before these actions. Final status must say **READY FOR HUMAN APPROVAL — NOT DEPLOYED**.

## When to stop and ask the user

Ask only for:

- a required source document that is genuinely inaccessible and necessary to avoid factual fabrication;
- a destructive action that cannot be safely reversed;
- a major content/factual conflict that cannot be resolved from published site data;
- an account, paid service or secret requirement (prefer a free alternative instead).

Do not ask about ordinary colour, spacing, font scale, image crop, hover timing or other reversible design choices. Make the best judgement under the approved art direction and document it.

## Final response to user

Keep it compact and include:

- a link/path to local preview and final screenshots;
- the most important 3–5 visual changes;
- build/test status;
- any known limitation;
- explicit statement that no push/merge/deploy occurred and the next step is user's approval.
