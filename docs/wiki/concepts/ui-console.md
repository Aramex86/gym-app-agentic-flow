---
title: UI Console (Stage 1 Observe)
created: 2026-11-27
updated: 2026-11-30
type: concept
tags: [ui, flow, howto, doctor]
sources: [scripts/ui.mjs, docs/adr/0009-UI-Console-law.md, docs/adr/0010-ui-console-dogfood-law.md]
---

# UI Console (Stage 1 Observe)

`scripts/ui.mjs` — zero-dep single-file HTTP server (929 lines, merged PR #42):
all HTML/CSS/JS inlined, port 1921 (`UI_PORT` overrides), loopback only.

**Run:** `node scripts/ui.mjs` from the repo root. `PIPELINE_TRACE_BASE=<repo root>`
points the live feed at another checkout's `.pipeline`.

**What it shows (live):** header (run id, status pill, month cost, UTC clock),
stat strip (runs today / errors / warnings / budget — `unlimited · NO CAP` when
no cap), hop timeline (roles derived from agents-pipeline.yaml + trace hop_start, so reviewer and the design-review phase appear automatically; columns role/id, model, status, duration,
tools_used, expandable artifact + tail), trace feed (real events from the latest
run, honest `n/a` when none), human checkpoint (APPROVE `Y` / DENY `N` write
`.pipeline/gates/<run>.answer` byte-exact), report drawer.

**Exhibits:** ST-42 (source laws + honest empty state), ST-43 (live boot, real
trace, gate answer contract) — suite 41/41 green after the merge.

**Built by the factory itself** (ADR-0010 dogfood): Figma design (PNG + HTML
export) → screen-skeleton (zero tokens) → design-review hop → component map →
full circle. See [[designer]].

**Stage 2 (next):** stdin bridge — gate buttons wired to the live circle's
Y/N asks. Stage 3: config persist.

**Fidelity note:** the Figma export had no CSS/token file, so colors and type
are approximated from the screen (planner knowledge gap); master's visual gate
is the fidelity check.

See [[system-overview]], [[c4-diagrams]], [[eval]].
