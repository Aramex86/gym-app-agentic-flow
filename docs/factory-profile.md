---
schema: 1
ecosystem: node
package_manager: pnpm
install: pnpm install --frozen-lockfile --prefer-offline
lint: pnpm lint
typecheck: pnpm typecheck
test: pnpm test
test-targeted: pnpm vitest run $FILES
test-exclude: work/**
ui-libs: react, react-dom, react-router-dom (no chart/component library)
build: pnpm build
lockfile: pnpm-lock.yaml
commit_rules: unknown
structure: layered
playbook: fsaa
unknown: [commit_rules]
---

# Project passport

## Evidence

- `package.json`: `"packageManager": "pnpm@10.34.9"`; scripts `dev: vite`, `build: tsc -b && vite build`, `lint: eslint .`, `typecheck: tsc --noEmit`, `test: vitest run`; deps `react 19.3.1`, `react-dom 19.3.1`, `react-router-dom ^7.18.4`; devDeps include `vite ^7`, `vitest ^3.0.0`, `typescript ~5`, `eslint ^9`; `pnpm.onlyBuiltDependencies: ["esbuild"]`.
- `pnpm-lock.yaml`: present at repo root — the only root lockfile (no root `package-lock.json`/`yarn.lock`; a `yarn.lock` exists only inside `node_modules/.pnpm/uri-js@4.4.1/...`, i.e. vendored, not this repo's).
- `factory/scripts/ecosystems.js`: node detector matches on `package.json`, maps `pnpm-lock.yaml` → `pnpm`, and its `pnpm` template gives install `pnpm install --frozen-lockfile --prefer-offline` plus `pnpm <script>` for lint/typecheck/test/build. (Bash execution of the detector was gated in this sandbox; values above are this template applied to the read facts, not invented.)
- `factory/scripts/detect-playbook.mjs`: verdict = `fsaa` when all of `src/features`, `src/entities`, `src/shared` exist AND AGENTS.md carries FSAA markers.
- Directory glob of `src/**`: `src/app`, `src/pages`, `src/features` (orders-overview, projects-overview — each with `index.ts`, `ui/`, `config/`), `src/entities` (order, project), `src/shared` (ui/atoms, ui/molecules, config) → all three required FSAA layer dirs present → `structure: layered`.
- `AGENTS.md`: title "FSAA machine contract (fsaa-vite)"; names `src/app/`, `src/pages/`, `src/features/`, `src/entities/`, `src/shared/`; states layer/import rules ("no upward imports, features never import features, no cycles", enforced by `eslint.config.mjs`); commands section lists `pnpm install`, `pnpm lint`, `pnpm typecheck`, `pnpm build`; "pnpm ONLY. pnpm-lock.yaml is the single lockfile."
- `.fsaa.json`: `{ "fsaa": "0.1.0", "template": "vite" }` → FSAA template confirmed.
- `vite.config.ts`: FSAA path aliases (`@app`, `@pages`, `@features`, `@entities`, `@shared`); no `test` block (vitest runs on defaults).
- Test files visible in the tree: `src/entities/order/__tests__/order.test.ts`, `src/entities/project/__tests__/project.test.ts` — vitest is the real runner behind `pnpm test`.
- Targeted-test derivation: `test` script is `vitest run` (devDep `vitest ^3.0.0`); pnpm + vitest file-scoped form is `pnpm vitest run $FILES`.
- Commit rules: no `.husky/`, no `commitlint.config.*` / `.commitlintrc*` found; AGENTS.md only prescribes branch names (`feat/<topic>`, `fix/<topic>`), not commit-message rules → no evidence, so `unknown`.

## Unknown (human fills)

- `commit_rules` — no husky hooks, commitlint config, or conventional-commit evidence found in the repo; human decides whether commit messages are enforced and how.
