# Wiki Index

> Find a fact in seconds. Every page has a one-line summary. Read this first.
> Last updated: 2026-11-28 | Total pages: 27 · flows section live
> Domain: the agentic factory kit itself (see [[SCHEMA]]).

## Concepts
- [[circle]] — one task from card to verdict; three Y/N gates; sandbox worktree; resume.
- [[hop]] — one role = one process; model resolution; tool wall; prompt assembly.
- [[door]] — Notion is the only board writer besides the human; `notion:<id>` and `--next`.
- [[trace]] — append-only JSONL runs; `show`/`watch`; events incl. `tools_used`.
- [[ui-console]] — scripts/ui.mjs: live factory console on :1921, Stage 1 Observe (built by the factory).
- [[verdict]] — engine re-runs passport gates; red demotes PASS; targeted tests.
- [[passport]] — `docs/factory-profile.md`; test-exclude/test-targeted/ui-libs keys.
- [[sandbox]] — git worktree under `work/`; cleanup after merge; `work/**` excluded from tests.
- [[tool-journal]] — post-hop audit of tool calls; `tools.jsonl` + `tools_used`.
- [[context-hygiene]] — offload >20K ctx to head+tail+path; window_usage warns at 90%.
- [[doctor]] — read-only diagnosis; closed-class rule; ADLC clusters + knowledge gaps.
- [[designer]] — design phase inside the circle: per-screen maps, optional token export, `DESIGN_MAPS` to the planner.
- [[eval]] — `eval-all.mjs`: one honest verdict; skip ≠ fail; doctor FAIL explained.
- [[wiki]] — this knowledge base: markdown + index + log; no build step.

## Entities
- [[rails]] — claude / copilot; preflight stops before any `$`; copilot table wins on rail #2.
- [[veaceslav]] — master: human gates, standing preferences, Igor agent name.

## Flows (pipeline diagrams)
- [[standard-circle]] — the core loop: door → hops → 3 Y/N gates → verdict → PR.
- [[fix-resume]] — FAIL → fix rounds (≤3) → resume checkpoints ($0.59 combat).
- [[hospital]] — doctor + ADLC loop: closed-class, knowledge gaps, repair circles.
- [[pr-review-gate]] — adversarial review by a second model before merge.
- [[cli-preflight]] — rail CLI checked before the first paid hop; honest stop.
- [[eval-all]] — one honest verdict over self-tests + doctor + adlc.
- [[install]] — new project bootstrap: env → passport → gitignore → first circle.

## Diagrams
- [[system-overview]] — Honest Machine v6.1, full factory (25 comps).
- [[c4-diagrams]] — 4 C4 levels (context/containers/components/code).
- [[design-to-ui]] — feature: design-to-UI pipeline; automated in-circle 30.11 (multi-screen + tokens).

## Comparisons
- [[phase4-vs-phase5]] — engine vs UI; what stays where; GRAPHIFY moved to 5.3.

## Diagrams
- [[diagrams]] — ALL visuals in one place; one canonical file per diagram; pages only link here.

## Queries
- [[run-a-circle]] — practical step-by-step: preflight, task card, 3 gates, push/PR, cleanup, resume.
- [[how-to-find-a-run]] — list runs → `trace show <id>` → read `tools_used`.

## Meta
- [[SCHEMA]] — conventions, tag taxonomy, quick-add recipe.

## Raw
`raw/` is empty by design — the factory's "sources" are the repo files already cited in each page's frontmatter.
