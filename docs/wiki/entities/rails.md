---
title: Rails (claude / copilot)
created: 2026-11-27
updated: 2026-11-27
type: entity
tags: [rail, adr, howto]
sources: [docs/adr/0002-rail-and-model-resolution-law.md, scripts/run-agent.mjs]
---

# Rails (claude / copilot)

Two agent transports. `PIPELINE_CLI=claude` (default, walled) or `copilot` (rail #2, premium requests). The unwalled `opencode` rail was DELETED (ADR-0002).

**Preflight:** flow checks the rail CLI before the first paid hop; missing CLI = one-line stop with `npm i -g <pkg>`. Silent auto-install is DENIED (zero-network default).

**Copilot gotcha:** on rail #2 the copilot table wins over frontmatter model — otherwise `glm-5.3-flash` dies as an unknown id.

See [[hop]], [[circle]], [[passport]].
