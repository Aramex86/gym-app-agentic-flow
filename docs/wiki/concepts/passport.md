---
title: Passport (factory profile)
created: 2026-11-27
updated: 2026-11-27
type: concept
tags: [sandbox, howto, faq]
sources: [docs/factory-profile.md, scripts/profile.mjs]
---

# Passport (factory profile)

`docs/factory-profile.md` is the machine-readable project card in each repo. Copied into every sandbox at hop start.

**Keys that matter:** `test-exclude: work/**`, `test-targeted`, `ui-libs`, package-manager commands (npm/pnpm/uv/poetry), and the `contract:` field planned by PROJECT CONTRACT LAW (`fsaa | custom | none`).

**Gotcha:** hyphenated keys broke the old reader; fixed in #30 (ST-33). If a key reads `unknown`, check the hyphen regex before blaming the project.

**stale repo-map:** `docs/context/repo-map.md` predates `progress-*` features and recharts — the planner falls back to `git ls-files src`. A wiki refresh is cheaper than another wasted circle.

See [[sandbox]], [[circle]], [[wiki]].
