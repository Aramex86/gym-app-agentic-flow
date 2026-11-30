---
title: Phase 4 vs Phase 5
created: 2026-11-27
updated: 2026-11-27
type: comparison
tags: [decision, adr, ui]
sources: [factory-roadmap.md, docs/adr/0009-UI-Console-law.md]
---

# Phase 4 vs Phase 5

| | Phase 4 — engine | Phase 5 — UI + memory |
|---|---|---|
| Scope | self-service, honesty, hospital | UI Console v1, Trace DB, GRAPHIFY |
| Consumer | agents + doctor | human at the screen |
| State | `.pipeline/runs/*.jsonl` | SQLite derived index beside jsonl |
| Gates | stdin Y/N in terminal | buttons in `ui.mjs` |

**Master decisions:** TUI v2/v3 PARKED; GRAPHIFY moved from 2.7 to 5.3 on 27.11; 3 GATES live after UI Console.

**Remaining Phase 4:** 2.5b design skins, 1.3 INSTALL-GUARD, DOOR-FACTORY presets, eval tails. PROJECT CONTRACT and PR-REVIEW GATE are queued under Phase 3, not Phase 4.

See [[wiki]], [[eval]], [[circle]].
