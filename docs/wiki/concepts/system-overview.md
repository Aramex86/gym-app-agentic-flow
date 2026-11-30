---
title: System Overview (Honest Machine v6.1)
created: 2026-11-27
updated: 2026-11-27
type: concept
tags: [architecture, overview, howto]
sources: [gym-app/.archify/factory-architecture-v6-20261127-182000]
---

# System Overview (Honest Machine v6.1)

**Diagram:** [[diagrams]].

The full factory on one diagram, grounded in the repo at `2f9ead1` (PR-REVIEW GATE law), built 27.11 via Archify. 25 components:

- **Circle roles:** Researcher → Planner → Developer → Tester → Committer (tool wall + Y-gates)
- **Trust core:** run-agent tool wall, context-hygiene (offload >20K, warn ≥90%), budget breaker, verdict verification + changed-tests
- **Observability:** trace.jsonl (tools_used), tool-journal
- **Hospital:** doctor (closed-class), ADLC, diagnosis artifacts, eval-all (skip ≠ fail)
- **Transport:** Rails (claude | copilot adapters)
- **Design chain:** inside the circle, before the planner — design tree copy → token export → one design-review hop per screen → component maps (`DESIGN_MAPS`)
- **Laws & human:** ADR 0001..0011 + glossary, drift checker, wiki (human KB), Master with Y/N gates

**Rule:** diagrams are facts, not plans — if a circle changes the architecture, rebuild (see [[log]]).

See [[c4-diagrams]], [[design-to-ui]], [[wiki]].
