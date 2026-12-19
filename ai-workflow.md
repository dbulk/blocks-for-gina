# AI Execution Workflow

Follow these steps when actioning a backlog item.

## Branch
- Pick one backlog tag and create a branch named `feat/<tag-without-hash>` (example: `#mode-aware-hud` → `feat/mode-aware-hud`).

## Plan
- Agree on an approach before coding. Keep plans out of the repo.

## Implement
- Implement in small increments with short one-line commits.
- Keep changes scoped to the selected backlog item; if scope shifts, update the backlog in the same branch.

## PR
- Run `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build`.
- Push the branch and open a PR with a very brief description: no headings, commit lists, or test plans.

## Review & Merge
- Require human review before merge; do not self-merge.
- After merge, remove the completed item from `backlog.md` and adjust remaining items as needed.
