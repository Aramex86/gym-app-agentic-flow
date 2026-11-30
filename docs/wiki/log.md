# Wiki Log

> Append-only. Format: `## [YYYY-MM-DD] action | subject`

## [2026-11-27] create | Wiki initialized
- Domain: the agentic factory kit (human-facing knowledge base).
- Created `SCHEMA.md`, this log, and 15 pages across concepts/entities/comparisons/queries.
- Filled from repo facts: scripts, ADRs, roadmap, combat traces at commit `5d3dd53`.
- `index.md` lists all 15 pages with one-line summaries; `raw/` intentionally empty.

## [2026-11-27] lint | 0 issues
- 16 content pages + SCHEMA/index/log; no broken links, no orphans, all indexed.
- The only `[[page-name]]` hit is a syntax example inside SCHEMA.md.

## [2026-11-27] create | wiki.html (browser build)
- `_build_wiki_html.py` + `_template.html` -> self-contained `wiki.html` (28 KB, zero deps).
- Sidebar with search (Ctrl+K), clickable [[wikilinks]], hash navigation, grouped nav.
- Verified in browser: 16 items, link click + hash OK, search "trace" = 9 hits, clear = 16.
- Rebuild after adding pages: `python3 docs/wiki/_build_wiki_html.py`

## [2026-11-27] create | C4 diagrams page
- Added `concepts/c4-diagrams.md` + `assets/c4-all-in-one.html` (3.5M, all 4 levels offline).
- Sources: .archify/c4-l1..l4 runs, revision 5d3dd53.

## [2026-11-27] update | overview diagram v6
- Rebuilt "Honest Machine" overview to v6 (22 comps): + context-hygiene, tool-journal, eval-all, wiki; doctor closed-class; ADR 0001..0011; repo rev 2f9ead1.
- Archify gates all pass; 5 advisory route crossings (fan-out) — perceptual review done, no edge-through-node.
- Bundled as assets/factory-kit-architecture-v6.html (841K).

## [2026-11-27] create | designer page
- Added concepts/designer.md: design-reviewer hop (design-review.mjs wrapper, zero-token skeleton, component map to docs/design-decomposition).

## [2026-11-27] update | overview v6.1 — designer added
- +Design export → design-reviewer (read-only hop) in the circle region; card note "feeds planner first"; 24 components.
- Perceptual review: designer chain renders, edge intact; crowding noted, no hard collisions.

## [2026-11-27] update | overview v6.1 — rails node added
- +Rails (claude | copilot adapters) wired to run-agent; budget shifted to (240,390); master-gates rerouted right→left; 25 components.
- Gates all pass; 15 advisory crossovers — perceptual review: dense but ordered, rails node + edge intact.

## [2026-11-27] restructure | Diagrams section
- Diagrams now feature-divided: [[system-overview]] (v6.1), [[c4-diagrams]] (4 levels), [[design-to-ui]] (built 27.11).
- Bundled assets/design-to-ui.html (813K); c4 page slimmed to C4-only.

## [2026-11-27] fix | self-contained diagram links
- Bundled all 3 diagrams INTO wiki.html (5.4MB, </ escaped); links open a blob iframe modal — works from any location, no assets/ folder needed.
- Verified in browser: modal opens, diagram renders, close works.

## [2026-11-27] create | Flows section — 7 pipeline diagrams
- standard-circle, fix-resume, hospital, pr-review-gate, cli-preflight, eval-all, install — all Archify-validated (gates + browser-check).
- Bundled into assets/ and embedded into wiki.html; group "Flows" in the sidebar; index updated (26 pages).

## [2026-11-27] update | skin circle + UI Console (evening)
- First 2.5b skin circle ran the full path: Figma design -> map -> plan -> developer -> tester PASS -> verdict 41/41 (after renumber) -> PR #42 merged.
- New page [[ui-console]]; [[designer]] marked combat-proven.
- Hospital findings from the circle: tool-journal ENOENT path bug, changedTests undefined in verdict targeted mapping, window warning counts cache_read, stray test run in .pipeline/runs, passport researcher Bash refusals.

## [2026-11-28] query | how to run a circle
- New step-by-step guide in queries/run-a-circle.md: preflight → card → 3 Y/N gates → push/PR → cleanup → resume; PTY and gate-file caveats documented honestly.

## [2026-11-28] restructure | diagrams section
- New top-level `diagrams.md`: every HTML diagram listed once, links open in-page from any wiki page.
- 10 concept/flow pages de-duplicated: local "Open: assets/..." lines replaced with `[[diagrams]]`; sources keep canonical asset path.
- Builder still embeds the files once for the offline modal; no duplicate copies.

## [2026-11-29] diagrams | pre-PR reviewer added
- Three Archify diagrams updated (standard-circle, fix-resume, pr-review-gate) with cross-model reviewer, bounded rework and outcome events; all gates green; assets replaced once.
- Wiki circle/flows/guide pages refreshed to match the 29.11 engine.

## [2026-11-29] fix | doubled wiki titles
- _build_wiki_html.py now strips the leading markdown H1 when it repeats frontmatter `title` (template already renders it); browser check: 1 h1 per page.

## [2026-11-30] update | design phase runs inside the circle
- New `scripts/design-phase.mjs` (screen resolver + sandbox copy + orchestration) and `scripts/design-tokens.mjs` (real token export: `*.css` -> `DESIGN.md` fences -> `tokens.json`, one `:root` block, first value wins, junk skipped).
- `flow.mjs` runs the design phase before the planner hop: copy tree -> tokens -> ONE design-review hop per screen (`design_start`/`design_end`/`design_tokens`/`design_reuse` events); existing maps are reused at zero cost; the planner gets ONE `DESIGN_MAPS:` line (N maps -> one plan).
- Proven by self-tests ST-56/ST-57 (no model calls); `agents/planner.md` and `README-agent-pipeline.md` gained the `DESIGN_MAPS` paragraph. 2.5b complete.

## [2026-11-30] docs | 2.5b reflected everywhere
- standard-circle diagram regenerated (sandbox carries the optional design phase, planner reads DESIGN_MAPS); all Archify gates green.
- designer, design-to-ui, system-overview, run-a-circle, glossary, index updated to the in-circle design phase (multi-screen, token export, map reuse).

## [2026-11-30] create | component cards (2.5c)
- New `scripts/component-cards.mjs` (zero-token, zero deps): parses each screen map's `## Components`, merges by exact component name across screens (statuses/tokens/states first-seen unions, responsibility/layer first non-empty, both consumer lines), renders `docs/design-decomposition/components/<kebab>.md` — create-if-missing, a re-run never overwrites a card (byte-identical law), malformed map lines are skipped.
- `design-phase.mjs` wires the writer after the per-screen loop (fresh or reused maps): `component_cards {created, existing, total}` trace event; no new hop/model/flag.
- Proven by ST-58 (exact card bytes, kebab filename, two-screen merge, create-if-missing vs human edit, malformed skip, no components -> no cards, design-phase integration via deps seam with a throwing spawn). Suite = 49 exhibits.
- `agents/planner.md` gained `## COMPONENT CARDS (2.5c)` (component tasks read the card first; logic-only vs contract change), plus glossary, README file map and wiki pages updated.

## [2026-11-30] trace | search + outcomes in ADLC
- `scripts/trace-search.mjs`: natural language -> audited filters -> matching runs (no models, no embeddings); CLI + JSON.
- ADLC now clusters outcome events next to failures; report and `--json` carry the outcome section. ST-60/61.

## [2026-11-30] ui | dynamic roles
- Console timeline no longer hardcodes four roles: roles come from `agents-pipeline.yaml` + trace `hop_start` order, so reviewer sits between tester and committer and a design-review phase hop appears before planner; hop count is dynamic. ST-59 added.

## [2026-11-30] design | token corner cases
- Project-level token fallback (`tokens.css` / `design-tokens.css` / `DESIGN.md` / `tokens.json`) after the screen dir; screen values win, first source wins.
- Image-only screens (e.g. a PNG-only export) are first-class: no token file, map marks `tokens: proposed (no token source found)`. ST-62.
