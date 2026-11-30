---
title: How to find a run
created: 2026-11-27
updated: 2026-11-27
type: query
tags: [howto, faq, trace]
sources: [scripts/trace.mjs]
---

# How to find a run

1. `Get-ChildItem .pipeline\runs -Name | Select-Object -Last 5` (PowerShell)
2. `node scripts\trace.mjs show <run-id>`
3. Look for `HOP <role> <model> … tools_used=…` — the tools that agent really called.

`show` without an id prints only the latest run — that is deliberate, not a bug.

See [[trace]], [[tool-journal]], [[circle]].
