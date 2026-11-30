---
title: Designer (design-review hop)
created: 2026-11-27
updated: 2026-11-30
type: concept
tags: [hop, roles, flow, howto, ui]
sources: [agents/design-reviewer.md, scripts/design-review.mjs, scripts/design-phase.mjs, scripts/design-tokens.mjs, scripts/component-cards.mjs, scripts/flow.mjs, factory-roadmap.md]
---

# Designer (design-review hop)

The design-reviewer is a **read-only hop** that turns ONE screen image into an exact component map — the bridge between "designer made a PNG" and "developer writes code".

**In-circle flow (2.5b, runs inside the circle — zero manual steps):**
1. Designer exports screens as PNG into `tasks/<name>/design/<screen>/` (screen.png + optional markup/tokens) — roadmap item 2.5b DESIGN SKINS.
2. `node scripts/flow.mjs tasks/<name>.md`: the design phase (`scripts/design-phase.mjs`) copies the design tree into the sandbox, then per screen — sorted, imageless dir = honest stop.
3. Zero tokens first: `design-review.mjs` runs `screen-skeleton.mjs` for a free text skeleton (`.pipeline/design-skeletons/<screen>.txt`); `scripts/design-tokens.mjs` exports real tokens to `docs/design-decomposition/<screen>-tokens.css` (one `:root` block; screen tokens win over the project-level fallback `tokens.css` / `design-tokens.css` / `DESIGN.md` / `tokens.json`; junk ignored; image-only screen -> no token file and the map marks `tokens: proposed (no token source found)`).
4. The hop runs the `design-reviewer` agent contract (`agents/design-reviewer.md`) with the skeleton as `-i` and writes the component map to `docs/design-decomposition/<screen>.md`.
5. An existing map is reused at zero cost (`design_reuse` event, no hop); the map paths go to the planner as ONE `DESIGN_MAPS:` line — multi-screen = N maps → ONE plan.
6. Component cards (2.5c): after the loop the phase writes ONE `docs/design-decomposition/components/<kebab-name>.md` per component (`scripts/component-cards.mjs`, zero-token) and traces `component_cards {created, existing, total}` — create-if-missing, so a re-run never overwrites a human-edited card.

**Contract laws:** read the image FIRST; source-agnostic (Stitch, Figma, any tool's export); never design a whole product at once — one directory per request; the map names exact code steps, not vibes.

**Planner integration:** when `tasks/<name>/design/<screen>/` exists, the flow runs the design phase before the planner and passes `DESIGN_MAPS: <map,...>`; planner does DESIGN DECOMPOSITION FIRST (`agents/planner.md`) and reads every map before planning code steps. One image-less screen dir is an honest stop.

**Related pipeline:** the design-to-UI factory flow was diagrammed on 27.11 (`.archify/workflow-design-to-ui-20261127-131221/`).

**Status:** combat-proven 27.11 — the first skin circle ran the FULL path
(PNG + HTML export → zero-token skeleton → design-review hop → map → plan →
developer → tester PASS → verdict 29/29 → commit): the UI Console (Stage 1)
was built by the factory itself. See [[ui-console]].
2.5b complete: multi-screen tasks and real token export run inside the circle (ST-56/57). 2.5c: stable component cards are derived from the maps (ST-58, create-if-missing).

See [[hop]], [[circle]], [[passport]], [[wiki]].
