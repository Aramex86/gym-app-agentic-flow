---
title: Fix loop & resume checkpoints
created: 2026-11-27
updated: 2026-11-27
type: concept
tags: [flow, howto, workflow]
sources: [.archify/workflow-fix-resume-20261127-193000]
---

# Fix loop & resume checkpoints

**Diagram:** [[diagrams]].

What happens after a FAIL: report → fix rounds (≤3) → `flow --resume <name>` reuses the paid plan and sandbox ($0.59 vs $3.15, combat 25.11) → developer/tester/verdict → **reviewer** → commit. Since 29.11 a P1/P2 review also feeds rework, bounded at 2 rounds before escalation to the human.

**On the diagram:** FAIL report · resume skips planner · ≤3 rounds · $0.59 combat number

See [[standard-circle]], [[system-overview]], [[circle]].
