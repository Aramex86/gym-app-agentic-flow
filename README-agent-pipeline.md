# README - Agent Pipeline ("Flow")

Deterministic multi-agent development loop for this repo: a task file goes
in, a chain of role-hops produces a plan, code, tests, a verdict and a
copy-ready commit. One router + one orchestrator, zero npm dependencies,
models routed per role via two files. Plain Node only - works identically
in cmd and PowerShell (no ExecutionPolicy concerns).

## File map

| File | Role |
|---|---|
| `AGENTS.md` | dispatcher: hard rules for every agent (FSAA layers, no direct main) |
| `agents/<role>.md` | role contract: frontmatter (`model`, `tools`, `in`, `out`) + FLOW CONTRACT + PROJECT RULES |
| `agents/committer.md` | committer role: produces COMMIT MESSAGE / ADD LIST / PR TITLE / PR BODY |
| `agents-pipeline.yaml` | rail #1 routing table: `role: model` + gates; the ONLY place models live |
| `agents-pipeline.copilot.yaml` | rail #2 (Copilot) table; wins on `PIPELINE_CLI=copilot`; lists every circle role incl. reviewer/design-reviewer |
| `pricing.json` | rail #1 estimate table for Ollama models (USD/1M input · cached · output); `claude-*` is priced by the CLI, not this file |
| `scripts/run-agent.mjs` | router: resolves model, assembles the prompt (injects the exact OUTPUT PATH), spawns CLI, artifact gate, colored heartbeat |
| `scripts/flow.mjs` | orchestrator: full circle (`pnpm flow`), fix loop (`pnpm flow:fix`), committer Y-commit |
| `scripts/component-cards.mjs` | zero-token card builder: screen maps -> docs/design-decomposition/components/<kebab>.md (create-if-missing) |
| `scripts/env.mjs` | dep-free `.env` loader (system env wins) |
| `.env` (gitignored) | `PIPELINE_CLI`, `OLLAMA_BASE_URL`, `OLLAMA_API_KEY` - env only, never in files |

Costs: rail #1 `claude-*` trusts the CLI's `total_cost_usd`; Ollama models are estimated from `pricing.json` and printed as `~$` (the CLI prices them with the wrong Anthropic tariff). Rail #2 is billed in AI credits (`1 credit = $0.01`, `USD = totalNanoAiu / 1e11`) plus a legacy premium-request count.
| `.pipeline-last-run.log` | full CLI output of the last hop (gitignored, local) |
| `scripts/trace.mjs` | the black box: per-run JSONL trace + prompt/artifact snapshots; `trace.mjs show` = table of a finished run, `trace.mjs watch` = live event stream |
| `scripts/tui.mjs` | live bottom-bar viewer (phase-4 TUI V1): run · task · phase · hop count · rail + live tail of `.pipeline-last-run.log` (JSON blobs compressed to fact lines) + `Σ month` budget ledger (env `PIPELINE_BUDGET_USD`, unset by default); `--once` = one plain frame; Ctrl+C only, history stays scrollable |
| `docs/adr/` | Architecture Decision Records: settled decisions live here (superseded-only, never edited); index `docs/adr/README.md` |
| `docs/context/glossary.md` | single source of terminology; AGENTS.md and role contracts reference it, never re-explain |
| `.pipeline/runs/<run-id>/` | trace.jsonl (hop/gate/verdict events with cwd + branch), prompts/ (exact text sent), artifacts/ (copies) |

Run artifacts (`docs/plans/`) are gitignored: plans and reports are run
state, not product. Full concept doc: `docs/flow-concept.md`.

## The Flow (one command)

``` text
pnpm flow tasks\<date>-<name>.md
```

SANDBOX MODE (default): the whole circle runs in its own git worktree copy
(`work/<name>` on branch `feat/<name>`, based on develop) - hops never touch
your main working tree; `/work/` is added to .gitignore automatically.
Artifacts live in `work/<name>/docs/plans/`; accept the commit in the
sandbox; then `cd work\<name> && git push -u origin HEAD`, and after the PR
merges: `git worktree remove work\<name>`. Opt-out: `--no-wt`.

Design phase inside the circle: when `tasks/<stem>/design/<screen>/` exists,
the flow copies the design tree into the sandbox, exports real tokens to
`docs/design-decomposition/<screen>-tokens.css` (zero-token parse; screen tokens
win over the project-level fallback `tokens.css` / `design-tokens.css` /
`DESIGN.md` / `tokens.json`; image-only screens simply produce no token file), runs ONE
design-review hop per screen BEFORE the planner, reuses an existing map at
zero cost, and passes `DESIGN_MAPS: <maps>` to the planner (one line,
omitted when there are no maps). After the per-screen loop the phase writes
one component card per component (`docs/design-decomposition/components/`),
reuses existing cards, and traces `component_cards {created, existing, total}`
— no new hop/model/flag. No design root = no design phase, no extra
noise.

Planner -> [read plan, Y] -> Developer (+ auto `git status`/diff stat) ->
[Y] -> Tester -> verdict -> Committer. On `Accept and commit? (Y/N): Y` the
tool runs `git add <report paths>` + `git commit` - the only git write it
can ever do, and strictly after an explicit human Y. Push/PR/merge stay
hand-run.

FAIL handling:

``` text
pnpm flow:fix
```
- CODE-class FAIL -> developer bug-fix hop + re-tester, up to 3 rounds.
- "uncommitted work" blocker -> HUMAN STEP screen (prints `git status
  --short` + the 3 steps). After you commit, `pnpm flow:fix` skips the fix
  hop and just re-tests; if everything was already committed the committer
  reports `files already committed` and skips git steps.

## Roles

| Role | Model (table) | Writes | Gate duty |
|---|---|---|---|
| researcher (offboard, v1.5) | passport-model | `docs/factory-profile.md` | reads the repo BEFORE circles: pnpm/uv facts, layer layout, unknown[] honesty; gate: no passport = honest stop |
| planner (green) | kimi-k2.7-code (fallback proven) | `docs/plans/<name>-plan.md` | READ FIRST: glossary → ADR index → repo map; checkable plan, FSAA mapping, never asks mid-turn |
| developer (orange) | glm-5.3-flash | code + tests | SCOPE: only plan files; runs finish gates honestly |
| tester (cyan) | glm-5.3-flash | `<name>-report.md` | PASS/FAIL verdict; bug-log in human voice (What happened / Why it matters / How to fix / Evidence); commit-verify via git history, not the working tree |
| committer (magenta) | glm-5.3-flash | `<name>-commit.md` | never touches git; the tool commits after human Y |
| e2e (violet) | glm-5.3-flash | `<name>-e2e-report.md` | runs Playwright specs after PASS; BLOCKED verdict if deps missing; never fixes code |
| reviewer (future) | deepseek-v4.1-flash | review file on PRs | scaffold only for now |

Role files have two fixed sections: `== FLOW CONTRACT ==` (identical across
projects) and `== PROJECT RULES ==` (this project's layout - the project
owner writes it).

## Model routing

Resolution order: `RUN_MODEL` env (one-shot) > `agents/<role>.md`
frontmatter `model:` > `agents-pipeline.yaml`. Changing a role's model is
one line in the table. Check frontmatter first when debugging "which model
ran". Provider: Ollama Cloud over the Anthropic-compatible API - the CLI is
only ever fed `ANTHROPIC_BASE_URL` + `ANTHROPIC_AUTH_TOKEN`; any other
`ANTHROPIC_*` model var re-triggers SDK validation and aborts. Model ids are
bare (no `:cloud`) and go on argv, never via env.

## Liveness

While a hop runs, the terminal shows a colored
`[run-agent] <role>  <model>  working Ns` (3s ticks). Full CLI output lands
in `.pipeline-last-run.log`. For a live view OUTSIDE the circle terminal:
`node scripts/tui.mjs` (second terminal) — bottom bar + log tail + money;
`--once` prints one plain frame and exits.

## Trace - the black box (always in the MAIN repo)

Every run gets `.pipeline/runs/<run-id>/` even when hops execute inside a
sandbox worktree - so visibility never depends on where you stand:

``` text
node scripts/trace.mjs show      # table of the latest (or given) run
node scripts/trace.mjs watch     # live stream while a circle is running (Ctrl+C stops)
node scripts/trace-search.mjs "denied plan gate last 7 days"   # NL query -> audited filters -> matching runs
```

Trace answers "where did the agents work": hop events carry `cwd` and
`branch`. The committer artifact name derives from the report basename, so
`<task>-commit.md` is found regardless of how the report path reached the hop.

## Finishing a circle (push / PR / cleanup - human)

The sandbox and its branch are already committed; no extra branch needed
(the worktree works directly on `feat/<name>`, which exists in the shared
.git). From the main checkout:

``` text
git push -u origin feat/<name>                     # 1. push the sandbox branch
gh pr create --base develop --head feat/<name>     # 2. PR (web UI works too)
# 3. review -> merge (human only)
git worktree remove work\<name> --force           # 4. cleanup AFTER merge
git branch -d feat/<name>
```

## Usage guards (per hop)

- `--max-turns 60` (env `PIPELINE_MAX_TURNS`): hard budget of agentic turns
  per hop - one orphaned hop cannot burn unbounded provider usage.
- `PIPELINE_HOP_TIMEOUT` (default 900s): a hung hop kills itself.
- Kill-switch: `touch .pipeline-stop` in the repo root -> the running hop is
  terminated within 3s (verified live), the flag self-removes, exit 130.

Background node processes can outlive a project switch - the caps bound
their worst case; when in doubt: kill node, touch the flag.

## Permissions (claude headless)

`--allowedTools 'Read,Edit,Write,Bash(pnpm:*),Bash(git status:*),Bash(git diff:*),Bash(git log:*)'`
- write/edit for artifacts, pnpm for the finish gates, read-only git for
tester/committer. Without an explicit allowlist, headless prompts hang/deny
and the plan ends up printed to stdout instead of written to a file.

## Gates

- **Machine** (free, automatic): artifact existence (exit 2 if missing; the
  OUTPUT PATH is injected into the prompt so models cannot invent names),
  CLI exit codes, `pnpm lint && typecheck && test` run by the role, AGENTS.md
  drift-check.
- **Human** (mandatory): Y/N after the plan; diff review; committer Y (the
  ONLY automated git write); push/PR; merge to `develop`/`main` is
  human-only. `pnpm-lock.yaml`, `package.json`, `.github/` are no-touch
  zones (contract rule, not convention).

## Adopting Flow in a new project (the Flow is project-agnostic)

The engine (scripts/run-agent.mjs, scripts/flow.mjs, package.json "flow"
scripts) carries no project knowledge. Project specifics live ONLY in:

- `AGENTS.md` - project rules (layer layout, import boundaries, no-touch zones)
- `agents/<role>.md` - role contract with two fixed sections:
      == FLOW CONTRACT ==   (identical across projects: output contract,
                            finish gates, no mid-turn questions)
      == PROJECT RULES ==   (this project's layout: FSAA paths, tokens,
                            naming, domain rules - written by the owner)
- `agents/where-ui-goes.md` (or equivalent) - the layer map the planner cites.

Onboarding a new repo = copy scripts + AGENTS.md skeleton + role skeletons,
fill AGENTS.md and each role's PROJECT RULES block, add models to
agents-pipeline.yaml. No engine changes.

## Running rules (learned the hard way)

- Clean worktree at circle start; branch per task (stacked branches ok:
  `feat/app-shell` -> `feat/history-table` on top; PRs land in order).
- Developer SCOPE rule lives in `agents/developer.md`; the developer drifts
  to pipeline infra when a plan is under-specified - keep acceptance tight.
- PowerShell 5.1 reads UTF-8 files without BOM as ANSI (a multi-byte dash
  can decode into a quote char and break parsing) and blocks external files
  (Zone.Identifier) - so the whole toolchain is plain Node scripts.
- Tester distinguishes code checks (working tree) from process checks
  (git history: `git show --stat HEAD` - a clean tree after a commit is not
  a defect). Bug-log entries are stories: What happened / Why it matters /
  How to fix (and WHO: developer/planner/HUMAN) / evidence one-liner.
- Task slugs should not end with the word "plan" (suffix collisions).

## Scaling

New agent = new `agents/<role>.md` (copy a role, adjust frontmatter +
instructions) + one line in `agents-pipeline.yaml`. The router needs no
changes.

## Troubleshooting cheat-sheet

| Symptom | Fix |
|---|---|
| `[claude-code:unrecognized_model]` with exit 1 | model sent via env - must be on argv; check `agents/<role>.md` frontmatter |
| 401 Invalid bearer token | key in `.env` wrong/absent; `ANTHROPIC_API_KEY` must NOT be set at all |
| plan printed to stdout, no file | `--allowedTools` missing `Write` |
| gates blocked, model asks for approval | add `Bash(pnpm:*)` to `--allowedTools` |
| artifact missing (exit 2) | read `.pipeline-last-run.log` - model refused/erred; rerun |
| `files already committed` | normal: you committed; just push/PR |
| committer not parseable | check `agents/committer.md` flat output format |
| provider usage anomaly | stop background node processes, `touch .pipeline-stop`, check dashboard per model |
| `flow:fix` touched the wrong place | it targets the sandbox of the latest traced circle; message `fix target: main checkout` means no live sandbox exists |
| `trace watch` prints nothing | hops have not started yet; check the circle is running and `.pipeline/runs` exists |
| worktree already exists | `git worktree remove work/<name>` or flow reuses it |
