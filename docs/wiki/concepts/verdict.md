---
title: Verdict
created: 2026-11-27
updated: 2026-11-27
type: concept
tags: [verdict, gate, adr]
sources: [scripts/flow.mjs, docs/adr/0001-adopt-adr-process-and-glossary.md]
---

# Verdict

A PASS is not the agent's word. The engine re-runs the passport gates (`flow.mjs:782`: lint, typecheck, test, build) against the working tree; a red gate demotes PASS to FAIL.

**Targeted tests:** changed `src` files map to test paths via `changed-tests.mjs`; full suite remains the nightly run. No fork point → honest skip, never a `HEAD~1` guess.

**Closed-class fix:** [[doctor]] downgrades a failed hop to INFO when a later run of the same circle is green; open failures stay ERROR.

See [[circle]], [[doctor]], [[passport]].
