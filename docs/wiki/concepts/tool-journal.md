---
title: Tool journal
created: 2026-11-27
updated: 2026-11-27
type: concept
tags: [trace, sandbox, howto]
sources: [scripts/tool-journal.mjs, scripts/run-agent.mjs]
---

# Tool journal

Post-hop audit of tool calls, from the CLI transcript JSONL (not a live intercept — the engine cannot see inside the CLI process).

- `auditTools(rows)` → allowed/error rows; `toolsUsed(rows)` → unique sorted names
- Written to `<run>/tools.jsonl` after each hop
- `hop_end.tools_used` is the compact form in [[trace]]
- Secret-looking keys (`key|token|secret|password|auth`) are redacted

**Combat proof (Windows):** 27 allowed · 8 error · 35 rows from a real transcript. A small PING transcript honestly gives 0 rows.

See [[trace]], [[hop]], [[doctor]].
