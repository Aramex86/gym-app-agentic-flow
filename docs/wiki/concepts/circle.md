---
title: Circle
created: 2026-11-27
updated: 2026-11-27
type: concept
tags: [flow, gate, verdict, resume]
sources: [scripts/flow.mjs, factory-roadmap.md]
---

# Circle

One task from card to verdict. Entry: `node scripts/flow.mjs notion:<id>` or a `tasks/*.md` path.

**Roles in order (29.11):** planner → developer → tester → **reviewer (cross-model, before commit)** → committer. Each role is a separate [[hop]] in its own process. P1/P2 findings return to the developer, max 2 rework rounds, then escalate to the human.

**Three gates (Y/N):** after plan (`flow.mjs:703`), after diff (`:721`), before commit (`:168`). Human decides; the machine only adds eyes.

**Sandbox law:** each circle runs in a git worktree under `work/`; main tree stays clean. Cleanup after merge: `node scripts/flow.mjs --cleanup <name>`.

**Fix loop:** a FAIL report feeds up to 3 fix rounds; a PASS is recorded only after [[verdict]] re-runs the passport gates.

**Resume:** `flow --resume <name> [developer|tester|verdict]` skips the planner and reuses the paid plan + sandbox (combat-proven 25.11: $0.59 vs $3.15 ×2 redo).

See [[hop]], [[door]], [[trace]], [[doctor]].
