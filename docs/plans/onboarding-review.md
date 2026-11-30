VERDICT: APPROVED

# Review — onboarding (pre-PR gate)

Reviewed the plan (`docs/plans/onboarding-plan.md`), `AGENTS.md`, `git status --short`,
`git diff HEAD` (only `src/app/main.tsx`, `src/pages/HomePage.tsx`,
`src/pages/router.tsx` are tracked edits), and every untracked file: the new
`src/entities/onboarding/**`, `src/features/onboarding/**`, `src/shared/ui/**`,
`src/pages/OnboardingPage.tsx`, `src/pages/PlanPage.tsx`, `src/app/tokens.css`,
`src/shared/ui/primitives.css`, plus the untracked `docs/design-decomposition/**`,
`docs/plans/**` and `tasks/**` inputs.

No P1 or P2 finding survived verification. The diff follows the FSAA layer
contract, keeps scenario UI in `features/onboarding/ui`, keeps pages thin, and
leaves every "do not touch" file alone. The notes below are P3 (optimization /
naming) only.

## Machine gates

Not re-run by this reviewer: `pnpm lint`, `pnpm typecheck`, `pnpm test`,
`pnpm build` and `node scripts/check-agents-md.mjs` are permission-blocked in
this session. `docs/plans/onboarding-report.md` reports them green, and
`dist/` + `tsconfig.tsbuildinfo` are timestamped after the last source edit
(21:38 vs 21:35), which is consistent with a successful `tsc -b` + Vite build.
This verdict rests on the contract and readability review, not on re-running
the gates.

## Findings

### P1 — none

No lies, law violations or observed real bugs in the diff.

### P2 — none

The new files carry header banners, section banners and WHY comments on the
non-obvious decisions (memory store, integer biometrics, caution clamp,
submit-time re-check, config-only hardware, lifestyle narrowing, token import
order). No silent catches, no dead paths reachable from the UI.

### P3 — notes only

- `src/features/onboarding/ui/BiometricsSection.tsx:28-35` — the synthetic draft
  (`goals: ['strength']`, `experience: 'novice'`, hard-coded lifestyle) works,
  but the sentinels are magic; add a one-line WHY or an entity-level
  `getBiometricIssues` helper so future required fields cannot silently leak
  into this section.
- `src/entities/onboarding/types.ts:82` vs `src/entities/onboarding/slice.ts:104`
  — the range doc says weight allows one decimal, while the validator accepts
  any finite decimal; align the comment or enforce one decimal (UI `step=0.1`,
  `src/features/onboarding/ui/BiometricsSection.tsx:68`).
- `src/pages/PlanPage.tsx:29` — "Edit baseline" lands on `/onboarding`, which
  always seeds `createDefaultDraft` (`OnboardingScreen.tsx:46`); either seed
  from `getOnboardingDraft()` or rename the link so it does not promise an edit.
- `src/shared/ui/primitives.css:351,421,450,500,516` and
  `src/features/onboarding/ui/onboarding.css:135,168,181,209,223` — raw px font
  sizes/widths where S0/S2 asked for token values; the token set has no
  10/12/16/40/44/56 px entries, so record the delta or add size tokens.
- `src/shared/ui/molecules/SelectableCard.tsx:20,33-113` — `indicator` is
  required but ignored for `layout="row"` (always renders the radio); make it
  a discriminated prop or document the row-only behavior.
- `src/features/onboarding/ui/onboarding.css:81,96` — feature CSS selects
  shared-primitive classes (`.ui-card-tile:last-child`,
  `.ui-stat-error-message`); a shared class change can move this layout, so a
  wrapper or modifier class would be safer.
- `src/features/onboarding/__tests__/onboarding-ui.test.tsx:14,39` and
  `src/shared/ui/__tests__/icon.test.tsx:10` — test descriptions cite review
  IDs (`review P2.1`…) rather than behavior; rename for future readers.
- `docs/factory-profile.md` — `git status` shows it modified, but
  `git diff HEAD` has no content change (CRLF churn); keep it out of the PR.

## Compliance table (AGENTS.md rules touched by the diff)

| AGENTS.md rule | file:line | ok / violation |
|---|---|---|
| Layers / where UI goes (`src/features/<feature>/ui`, thin pages, app bootstrap only) | `src/features/onboarding/ui/OnboardingScreen.tsx:85`; `src/pages/OnboardingPage.tsx:16`; `src/app/main.tsx:11-13` | ok |
| Import boundaries (downward only, features never import features, no cycles) | `src/features/onboarding/ui/OnboardingScreen.tsx:8-17`; `src/pages/OnboardingPage.tsx:7-10`; `src/shared/ui/molecules/SelectableCard.tsx:7-8` | ok |
| Data (no `fetch`/`axios` in `features/**/ui`, `shared/ui`, `pages`) | `src/features/onboarding/ui/BiometricsSection.tsx:9-14`; `src/pages/PlanPage.tsx:6-10` | ok |
| Files (`src/pages/router.tsx` routing table, `src/app/main.tsx` bootstrap, `eslint.config.mjs` boundaries) | `src/pages/router.tsx:19-20`; `src/app/main.tsx:11` | ok |
| Do NOT touch (`package-lock.json`/`pnpm-lock.yaml`, `index.html`, `vite.config.ts`, `eslint.config.mjs`) | `src/app/main.tsx:11-13` (only token/primitives/globals imports; `git status` shows none of the forbidden files) | ok |
| Commands (`pnpm lint`, `typecheck`, `build`) | `src/app/main.tsx:11-13` | ok — not re-run here; see Machine gates |
| Git & PR (`feat/<topic>`, never commit to `main`) | `src/pages/router.tsx:19` | ok — worktree is on `feat/onboarding`; this review made no commits |

No `package.json`, `pnpm-lock.yaml`, `index.html`, `vite.config.ts` or
`eslint.config.mjs` change appears in `git status`; the plan's "no new
dependencies" constraint holds.

## Plan conformance highlights

- Every §5 component path exists under `src/shared/ui/`, `src/features/onboarding/ui/`,
  and `src/pages/`; the §6 inventory matches, plus two extra render tests
  (`onboarding-ui.test.tsx`, `icon.test.tsx`) using `react-dom/server` only —
  no new dependency, so assumption 10 was satisfied by over-delivery rather
  than violated.
- `src/app/tokens.css:10-137` is a verbatim copy of the source token `:root`
  block (including the extra accent/canvas/text tokens at the end of the
  source), and `main.tsx:11-13` imports tokens → primitives → globals in the
  S0 order.
- `src/entities/onboarding/slice.ts:97-154` matches S1's readiness and
  validation rules; `src/entities/onboarding/__tests__/onboarding.test.ts`
  covers defaults, toggle immutability/order, boundaries, issues, readiness,
  caution clamp and the store; config coverage tests pin every entity union.
- `stat-tile.md:13-33` records the optional `onChange` contract as assumption 9
  required; the other new component cards still say "not specified", which the
  plan scoped to the `stat-tile.md` update only.
- No raw hex/rgb/hsl appears outside `src/app/tokens.css` (the sanctioned token
  definitions) and the pre-existing template files.

## Knowledge gaps

KNOWLEDGE GAP: I could not execute the project gates in this session, so lint/typecheck/test/drift-check status is taken from `docs/plans/onboarding-report.md` and build artifacts rather than re-verified.
KNOWLEDGE GAP: `docs/design-decomposition/**` and `tasks/**` are untracked inputs, so I cannot tell whether any generated map or design file other than `stat-tile.md` was modified.
KNOWLEDGE GAP: no browser tooling is available here, so visual fidelity of `/onboarding` against `screen.png` (spacing, glyph shapes, focus rings) remains unverified.
