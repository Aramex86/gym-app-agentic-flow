---
title: PR-Review Gate — adversarial review
created: 2026-11-27
updated: 2026-11-27
type: concept
tags: [flow, howto, workflow]
sources: [.archify/workflow-pr-review-gate-20261127-193000]
---

# PR-Review Gate — adversarial review

**Diagram:** [[diagrams]].

Two review lines: a cross-model reviewer INSIDE the circle before the commit (29.11; P1/P2 block, rework ≤2) and the adversarial PR-review hop on the final GitHub diff (law `2f9ead1`) → findings as PR rows → fixes via circles → re-review → master merges (human only).

**On the diagram:** second model · rows on PR · re-review loop · human merge

See [[standard-circle]], [[system-overview]], [[circle]].
