---
title: Sandbox
created: 2026-11-27
updated: 2026-11-27
type: concept
tags: [sandbox, flow, howto]
sources: [scripts/flow.mjs, scripts/sandbox-exclude.mjs]
---

# Sandbox

A git worktree under `work/<task-name>/` on branch `feat/<task-name>`. Main checkout untouched.

- Create: automatic on `flow <task>`
- Inspect: `git -C work/<name> status --short`
- Cleanup after merge: `node scripts/flow.mjs --cleanup <name>`

**Law:** `work/**` must be excluded from the test assembly (`vitest.config` / `--dir src`); checker `check-agents-md.mjs` enforces marker `sandbox-exclude` in AGENTS.md.

**Dependency fact:** a fresh worktree reinstalls from the main lockfile (`pnpm install --frozen-lockfile --prefer-offline`); do not copy `node_modules` by hand.

See [[circle]], [[passport]], [[trace]].
