---
title: Door (Notion)
created: 2026-11-27
updated: 2026-11-27
type: concept
tags: [flow, faq]
sources: [scripts/notion-door.mjs, scripts/flow.mjs]
---

# Door (Notion)

`notion-door.mjs` is the ONLY board writer besides the human. Agents never move board status.

- `notion:<id>` → take card by id (`flow.mjs:597-603`)
- `--next` → FIFO first To Do card
- Token from `NOTION_INTEGRATION_TOKEN` env only, never in files.

**Gotcha:** card Description is authoritative. If you hit the Notion description limit, edit the task file `tasks/<name>.md` — the task file wins when the board is unreachable.

`trace --watch` needs a **run id** from `.pipeline/runs/`, not a Notion id.

See [[circle]], [[trace]].
