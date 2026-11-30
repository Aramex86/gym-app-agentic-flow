---
title: Standard circle — task to PR
created: 2026-11-27
updated: 2026-11-30
type: concept
tags: [flow, howto, workflow]
sources: [.archify/workflow-standard-circle-20261130]
---

# Standard circle — task to PR

**Diagram:** [[diagrams]].

The core factory loop (30.11): Notion door → profile gate → sandbox worktree → **design phase** (optional, when `tasks/<stem>/design/<screen>/` exists: tokens + one review hop per screen + map reuse) → planner → **3 human Y/N gates** → developer → tester → verdict verification (engine re-runs the gates; red demotes PASS) → **cross-model reviewer** (deepseek ≠ glm, P1/P2 block, rework ≤2) → committer PR → master merge. The dashed P1/P2 edge feeds rework; FAIL still feeds up to 3 fix rounds. `outcome` events record gate denials, merged PRs, reverts and adoption.

**On the diagram:** Notion door · sandbox worktree · design phase · 3 Y/N gates · verdict re-check · reviewer · PR + cleanup

See [[standard-circle]], [[system-overview]], [[circle]].
