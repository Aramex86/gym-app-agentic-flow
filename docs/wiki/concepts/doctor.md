---
title: Doctor (hospital)
created: 2026-11-27
updated: 2026-11-30
type: concept
tags: [doctor, adlc, howto]
sources: [scripts/doctor.mjs, scripts/adlc.mjs]
---

# Doctor (hospital)

Read-only diagnosis of the factory from [[trace]]. One artifact: `.pipeline/diagnosis-report.md`. Repairs go through a normal [[circle]], never directly.

**Findings:** hop failures, N-gates (human stops — INFO, not blame), cost-blind hops, outliers, stale/merged sandboxes, AGENTS.md drift.

**Closed-class rule:** a failed hop is INFO when a later run of the same circle (`resume-` stripped) has a green hop_end of that role or PASS verdict. Open failures stay ERROR. `--fail-on-error` is honest (exit 1 on any ERROR).

**ADLC:** clusters failures AND outcomes (`gate_denied` / `pr_merged` / `reverted` / `adopted`) into `.pipeline/adlc-issues.md`; surfaces `knowledge_gap` events FIRST; auto-runs after every 5th circle unless `PIPELINE_AUTO_DIAG=0`.

See [[trace]], [[verdict]], [[eval]].
