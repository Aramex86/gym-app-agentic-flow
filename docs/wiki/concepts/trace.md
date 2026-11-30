---
title: Trace
created: 2026-11-27
updated: 2026-11-27
type: concept
tags: [trace, sandbox, howto, faq]
sources: [scripts/trace.mjs, scripts/tool-journal.mjs]
---

# Trace

`.pipeline/runs/<run-id>/trace.jsonl` — append-only JSON events. Rebuildable truth; a future SQLite DB is a derived index, not the source.

**Commands:**
- `node scripts/trace.mjs show` — last run only
- `node scripts/trace.mjs show <run-id>` — a specific run
- `node scripts/trace.mjs watch` — live tail
- `node scripts/tool-journal.mjs <transcript.jsonl> <out.jsonl>` — audit tool calls from a CLI transcript

**Events you will see:** `run_start`, `circle_start`, `hop_start`, `hop_end` (with `tools_used`), `hop_usage`, `window_usage`, `gate`, `verdict`, `knowledge_gap`, `hop_tail_saved`, `report_digest`, `circle_end`.

**FAQ — "show prints only one run":** that is by design. Pass the exact run id from `.pipeline/runs/`.

See [[hop]], [[doctor]], [[tool-journal]].
