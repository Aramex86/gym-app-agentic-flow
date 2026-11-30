---
title: How to run a circle (step-by-step)
created: 2026-11-28
updated: 2026-11-30
type: query
tags: [howto, flow, gate, windows, vps, resume]
sources: [scripts/flow.mjs, scripts/design-phase.mjs, scripts/design-tokens.mjs, scripts/component-cards.mjs, tasks/, docs/wiki/concepts/circle.md, factory-roadmap.md]
---

# How to run a circle

The practical path from a task card to a merged PR. Both machines: Windows (your
daily driver) and VPS (Igor's checkout). PTY matters: a background process has no
stdin, and the gate would honestly read EOF as N.

## 0. Before you start (30 seconds)

```powershell
cd C:\WorkDev\agenticflow\gym-app
node scripts\self-tests.mjs        # green expected (win32 skips are honest)
node scripts\eval-all.mjs          # 3/3 green, skip != fail
```

Required: project passport `docs/factory-profile.md` (PROFILE GATE stops before
worktrees without it), rail CLI installed (`claude --version` / `copilot
--version` — CLI PREFLIGHT stops before any $), secrets in `.env` and sourced
into the shell. Missing CLI = honest one-line stop with install command.

## 1. Write the task card

Create `tasks/<name>.md`. State GOAL, SCOPE, three concrete acceptance checks,
and NO-TOUCH files. Design work: one directory per screen under `tasks/<name>/design/<screen>/` with an image (`screen.png`/jpg/webp) plus optional markup/tokens. Tokens may live at the project root instead (`tokens.css` / `design-tokens.css` / `DESIGN.md` / `tokens.json`); screen tokens override them, and an image-only screen is valid. The flow runs the design phase automatically; an image-less screen dir stops honestly.
Never name a sandbox after a directory that does not exist in `work/` for resume.

## 2. Start the circle (needs a real terminal)

```powershell
node scripts\flow.mjs tasks\<name>.md
```

On VPS, Igor launches the same command with a PTY because a plain background
process has closed stdin. A circle in a normal terminal is fine.

The engine: creates a sandbox worktree under `work/<name>` on branch
`feat/<name>`, copies passport/MCP config and the design tree, then runs the
design phase (optional), planner, developer, tester and reviewer. Each hop is
a separate process with a role contract, tool wall, and trace event. Design
maps are reused at zero cost on a re-run; the planner gets `DESIGN_MAPS`.
After the maps the phase derives component cards into
`docs/design-decomposition/components/<kebab-name>.md` (create-if-missing); a
later task that changes one component can cite the card as its stable contract.

## 3. The three gates (you decide)

`flow` pauses with `Y/N`:

1. **After planner** — read `work/<name>/docs/plans/<name>-plan.md`; Y → developer.
2. **After tester** — read the report; PASS = machine gates already re-run by
   [[verdict]], Y → committer.
3. **Before commit** — the cross-model reviewer already checked the diff
   (P1/P2 block, rework ≤2); read its report and the diff; Y → commit on the
   sandbox branch. Denials are recorded as `outcome` events.

Anything else (N, EOF, kill-switch `.pipeline-stop`) stops honestly. The
console can write `.pipeline/gates/<run>.answer` but the flow does not yet read
it — gate bridge is Stage 2. Until then: terminal or PTY.

## 4. Push and PR

```powershell
cd work\<name>
git push -u origin HEAD
# open PR: base=develop, head=feat/<name>
```

Never push without the human seeing the report. After PR review and your merge:

```powershell
node scripts\flow.mjs --cleanup <name>   # from the repo root
```

Cleanup removes the worktree + sandbox dir; with a remote branch left behind it
prints the exact command. The main tree stays clean throughout.

## 5. If the circle dies mid-flight

The plan and sandbox are preserved. Resume skips the paid planner:

```powershell
node scripts\flow.mjs --resume <name> developer   # or tester / verdict
```

Combat-proven 25.11: $0.59 vs $3.15 for two full redos. Never guess a name:
`ls work` first. If the process was launched without a terminal, the gate saw
EOF and answered N — rerun with PTY and `--resume`.

## 6. After the circle

- `node scripts/doctor.mjs` — diagnosis, closed-class rule, stale sandboxes
- `node scripts/eval-all.mjs` — one honest aggregate verdict
- operator outcomes in trace (`pr_merged` etc., 2.5b.1 done) → ADLC clusters
- move the card to Done yourself: machine PASS ≠ board honesty

See [[circle]], [[hop]], [[verdict]], [[sandbox]], [[door]], [[ui-console]].
