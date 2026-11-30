---
title: eval-all — one honest verdict
created: 2026-11-27
updated: 2026-11-27
type: concept
tags: [flow, howto, workflow]
sources: [.archify/workflow-eval-all-20261127-193000]
---

# eval-all — one honest verdict

**Diagram:** [[diagrams]].

`node scripts/eval-all.mjs`: self-tests (39) + doctor + adlc + declared skip → one verdict, honest exit code. Skip is never a failure.

**On the diagram:** 39 exhibits · skip ≠ fail · runAll adapters

See [[standard-circle]], [[system-overview]], [[circle]].
