---
title: Design-to-UI factory pipeline
created: 2026-11-27
updated: 2026-11-30
type: concept
tags: [workflow, ui, designer, howto]
sources: [scripts/design-phase.mjs, scripts/design-tokens.mjs, scripts/component-cards.mjs, scripts/design-review.mjs, scripts/flow.mjs, agents/design-reviewer.md]
---

# Design-to-UI factory pipeline

**Diagram:** [[diagrams]] (feature view, 27.11).

A screen becomes UI **inside a normal circle** — no manual pre-step:

- `tasks/<stem>/design/<screen>/` — one directory per screen, image required (png/jpg/webp), optional markup/tokens
- The flow copies the design tree into the sandbox, exports real token values (screen dir first, project-root `tokens.css` / `design-tokens.css` / `DESIGN.md` / `tokens.json` as fallback; zero-token parse), and runs **one design-review hop per screen** before the planner
- Each hop writes a component map `docs/design-decomposition/<screen>.md`; an existing map is reused at zero cost
- Multi-screen: N maps → one planner input via `DESIGN_MAPS`
- Component cards (2.5c): the phase then derives ONE stable contract per component into `docs/design-decomposition/components/<kebab-name>.md` (create-if-missing — a re-run never overwrites a card, not even a human-edited one)
- Planner → developer → tester → reviewer → committer as usual

**Status:** 2.5b complete 30.11 (PR #55, ST-56/57). 2.5c: component cards derived from the maps, traced as `component_cards` (ST-58). The original 27.11 feature diagram
shows the manual path that is now automated; see [[designer]] for the in-circle sequence.

Related: [[designer]], [[system-overview]], [[c4-diagrams]].
