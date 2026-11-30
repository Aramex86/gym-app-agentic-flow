---
title: Eval (eval-all)
created: 2026-11-27
updated: 2026-11-27
type: concept
tags: [eval, howto, faq]
sources: [scripts/eval-all.mjs, scripts/self-tests.mjs]
---

# Eval (eval-all)

`node scripts/eval-all.mjs` = one command, one honest verdict over self-tests + doctor + adlc + eval.

**Contract:** `runAll(runner, checks)` with two adapters (real spawnSync + injected CLI module). **Skip is never a failure**; a red check is named and sets exit 1.

**Normal results:** VPS `39/39`; Windows `35/39 + 4 win32 skip` (POSIX-stub exhibits); eval-all `3/3 green · 0 fail · 1 skip`.

**FAQ — "FAIL doctor":** read `.pipeline/diagnosis-report.md`. A closed old failure is INFO; only open ERROR fails the gate.

See [[doctor]], [[wiki]], [[verdict]].
