---
title: Hop
created: 2026-11-27
updated: 2026-11-27
type: concept
tags: [hop, rail, sandbox, trace]
sources: [scripts/run-agent.mjs, scripts/flow.mjs]
---

# Hop

One role invocation = one OS process. `flow.mjs` spawns `run-agent.mjs` per hop (`flow.mjs:58-75`).

**Model resolution:** `RUN_MODEL` env > role frontmatter `model:` > `agents-pipeline.yaml` table (ADR-0008). On rail #2 the copilot table wins over frontmatter.

**Tool wall:** per-role allowlist from frontmatter `tools:`, plus global deny for git mutations (`run-agent.mjs:194-212`, `:272-298`).

**Prompt:** role contract + context + optional `-i` file. Engine-fed text >20K tokens is offloaded to head+tail+path ([[context-hygiene]]); CLI-internal tool results are invisible to the engine.

**After the hop:** `hop_end` event carries `tools_used`; usage, tool journal and window telemetry are written to [[trace]].

See [[circle]], [[tool-journal]], [[verdict]].
