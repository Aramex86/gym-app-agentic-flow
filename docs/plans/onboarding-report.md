# Report — onboarding (Tester role)

PASS

All machine gates green; all checklist items verified (runtime items by entity/render
tests + code inspection — see "Note on runtime verification" below).

## Gates

| Gate | Command | Result | Evidence |
|---|---|---|---|
| lint | `pnpm lint` | pass | exit 0, zero output (ESLint 9, 0 errors incl. fsaa boundary/rules at error severity) |
| typecheck | `pnpm typecheck` | pass | exit 0 (`tsc --noEmit`), zero output |
| build | `pnpm build` | pass | exit 0; `vite v7.3.7` — 94 modules transformed, `dist/assets/index-BEcgnd5H.js` 284.30 kB, built in 1.26s |
| test (unscoped) | `pnpm test` | pass | 6 files, **30/30 tests passed** (vitest 3.2.7) |
| test (scoped) | `pnpm test --dir src` | pass | identical: 6 files, 30/30 (unscoped run did **not** sweep stale `work/*` trees in this worktree — no scoped fallback needed, both reported as the plan requires) |
| drift-check | `node scripts/check-agents-md.mjs` | pass* | approval-blocked in this sandbox; replicated manually — see below |

### Note on drift-check

The gate could not be executed: `node scripts/check-agents-md.mjs` was denied by the
session's permission system ("This command requires approval"; plain `node --version`
runs). Manual equivalent executed instead:

- Contract side (verified statically):
  - `pnpm-lock.yaml` exists; no `package-lock.json` / `yarn.lock` (single-lockfile).
  - `package.json` defines `dev`, `lint`, `typecheck`, `build` scripts (cmd-* rules).
  - `packageManager: pnpm@10.34.9` (major ≥ 10) + `pnpm.onlyBuiltDependencies: ["esbuild"]` (script-policy).
  - Contract files exist: `src/pages/router.tsx`, `src/app/main.tsx`, `eslint.config.mjs` (file-paths).
  - Two-way binding: AGENTS.md carries exactly the 12 markers
    (`cmd-pnpm-install/dev/lint/typecheck/build`, `script-policy`, `single-lockfile`,
    `ui-location`, `boundary-imports`, `no-ui-fetch`, `file-paths`, `pr-flow`) which map
    1:1 onto the script's `checks` map — no unmapped rule, no unmarked check.
- Code side (rule `ui-location`, `boundary-imports`, `no-ui-fetch` — delegated to
  `eslint-plugin-fsaa` 0.1.1): `eslint.config.mjs:140` wires
  `fsaaPlugin.configs.recommended`, whose `recommended` config runs
  `fsaa/no-raw-fetch`, `fsaa/boundary-imports`, `fsaa/ui-location` at **error**
  severity over `src/**` + `app/**` — `pnpm lint` returned zero findings, so the
  plugin pass the script performs yields the same result. (`pr-flow` is
  branch-protection-only and always passes.)

Breaker named: session permission policy denies `node <script>` execution.

## Acceptance checklist

| # | Item | Verdict | Evidence |
|---|---|---|---|
| 1 | `/onboarding` renders header, sections 01–06, primary actions | pass | `OnboardingScreen.tsx:84-107` composes `OnboardingHeader` → TrainingFocus(01) → Experience(02) → Biometrics(03) → HardwarePipeline(04) → LifestyleRecovery(05) → Orthopedic(06) → `PrimaryActions`; route wired `router.tsx:19`; renderability also covered by `react-dom/server` render tests (`onboarding-ui.test.tsx`, `icon.test.tsx` — both pass) |
| 2 | Defaults + CTA disabled initially | pass | entity test `onboarding.test.ts:33-45` asserts exact default draft; `OnboardingScreen.tsx:46` seeds `createDefaultDraft`; `isReady(default)=false` tested (`:122-125`); `PrimaryActions.tsx:30` `disabled={!ready}` |
| 3 | Goals+tier+valid biometrics → CTA enabled; clearing any required field disables again | pass* | entity logic fully tested: `onboarding.test.ts:127-148` (ready=true for filled draft; flips back false clearing goals / experience / age / height / weight in turn). Wiring verified in code (`OnboardingScreen.tsx:47,78-82,105`). Browser click-through not executed (no browser in sandbox) |
| 4 | Invalid biometrics keep CTA disabled and surface field error | pass | `isReady` false on null/NaN/out-of-range (entity tests); `StatTile.tsx:75,83` renders `aria-invalid` + error line when `error` prop set; `BiometricsSection.tsx:28-37,90` routes per-field issue text from entity `getValidationIssues` |
| 5 | Hardware cards read-only, never change the draft | pass | `HardwareCard.tsx` — no inputs, no handlers, no draft imports; cards from config (`HARDWARE_CARDS`), `WHY` comment at `HardwareCard.tsx:14`; config test asserts exactly 3 cards with non-empty method/metrics |
| 6 | Enabled CTA calls `onGenerated(draft)` exactly once with all fields | pass | `OnboardingScreen.tsx:78-82` re-checks `isReady(draft)` at submit (WHY comment present) then calls `onGenerated(draft)` once per click (single `onClick` handler); the draft object carries goals, experience, biometrics, lifestyle, limitations, caution (typed `OnboardingDraft`). One-click-one-call is structural; not separately unit-tested |
| 7 | OnboardingPage stores draft and navigates to `/plan` | pass | `OnboardingPage.tsx:17-22` — `onGenerated={(draft) => { saveOnboardingDraft(draft); navigate('/plan'); }}`; imports only feature public API |
| 8 | `/plan` shows draft summary; direct load shows empty state + link | pass | `PlanPage.tsx:14-32` — `getOnboardingDraft()` null → empty state with `<Link to="/onboarding">Start onboarding</Link>`; populated → `OnboardingDraftSummary` (renders goals, experience, biometrics, lifestyle, limitations, caution — `DraftSummary.tsx:73-90`) + `Edit baseline` link. No fake workout data |
| 9 | Reload `/plan` loses draft (in-memory only) | pass | `api.ts:11` module-level `let storedDraft: OnboardingDraft \| null` with WHY comment; no localStorage/sessionStorage anywhere in the entity (store round-trip tested `:172-184`) |
| 10 | Entity unit tests cover defaults, isReady, boundaries, limitation toggle, store | pass | `src/entities/onboarding/__tests__/onboarding.test.ts` — 16 tests covering exactly plan S6 items 1–7 (defaults, toggle immutability/order, min-1/min/max/max+1 + null/NaN/±Infinity boundaries, integer age/height vs decimal weight, validation issues incl. 281 vs 280 caution, isReady transitions, caution clamp, store round-trip + clear) |
| 11 | `pnpm lint` — 0 errors | pass | see Gates |
| 12 | `pnpm typecheck` — 0 errors | pass | see Gates |
| 13 | `pnpm test` — green | pass | unscoped 30/30 and `--dir src` 30/30, both reported |
| 14 | `pnpm build` — green | pass | see Gates |
| 15 | `node scripts/check-agents-md.mjs` — green | pass* | manually replicated (see Note on drift-check); direct execution approval-blocked |
| 16 | No raw hex/rgb/hsl in new TSX/CSS; colours via `var(--color-*)` | pass | ripgrep over `src/**` for `#hex|rgba?(|hsla?(`: hits only in (a) `src/app/tokens.css` — the token **definitions**, byte-copied verbatim per S0 and the only sanctioned place raw values may appear; (b) pre-existing template files (`globals.css`, `main.tsx` brand SVG, `TableCell.tsx`, pre-existing Docs-link style in `HomePage.tsx:13`). Zero raw colours in any new feature/shared/page file |
| 17 | No new dependencies; `package.json` and `pnpm-lock.yaml` unchanged | pass | `git status --porcelain package.json pnpm-lock.yaml` and `git diff --stat` on both: empty. Only `react`/`react-dom`/`react-router-dom` + dev toolchain (also used by the new render tests via `react-dom/server` — no new dep) |
| 18 | No upward imports / no feature-to-feature import | pass | `fsaa/boundary-imports` runs at error severity and lint is green; grep for `@pages/`, `@app/`, `../../../` across entities/features/shared: 0 hits; the only `@features/*` imports outside features are in pages layer (`OrdersPage`, `ProjectsPage`, `OnboardingPage`, `PlanPage` — all downward). No fetch/axios in `features/**/ui/**` |

`pass*` = verified via the manual equivalent the plan itself designates (entity tests +
code inspection for runtime UI behaviour; static replication for drift-check), not
executed in a browser.

## Token fidelity check (S0)

`:root` block of `src/app/tokens.css` matches
`docs/design-decomposition/onboarding-tokens.css` line-for-line — all 118 declarations
(64 colour + font/size/weight/leading/tracking + radius + space tokens) identical in
order and value. Import order in `main.tsx:11-13` is exactly
`@app/tokens.css` → `@shared/ui/primitives.css` → `@app/globals.css`.

## Plan conformance notes (positive deviations)

- Plan Assumption 10 said UI component tests were impossible without new deps; the
  Developer over-delivered: 2 render-snapshot test files (`react-dom/server`, no new
  dependencies, no jsdom) covering `Icon` classes, `ConstraintField` footer/counter and
  `ReadinessBar` ready/not-ready tones — all passing. These strengthen items 1/4.
- Entity test count is 16 (plan S6 enumerated its cases across 7 describes; all present,
  plus an extra `setBiometric` mapping test).
- Assumption 9 applied as written: `docs/design-decomposition/components/stat-tile.md`
  contract updated for the optional `onChange` (lines 14-15, 23, 29-33).
- `docs/design-decomposition/**` and `tasks/**` untouched as required (untracked input
  directories, present read-only).
- File inventory matches plan §6 exactly: all listed files exist under
  `src/entities/onboarding/`, `src/shared/ui/`, `src/features/onboarding/`,
  `src/pages/`, `src/app/tokens.css`; edits to `main.tsx`, `router.tsx`, `HomePage.tsx`
  are as specified.

## Bug-log

No product defects found. Two observations for the record (neither fails a checklist item):

1. `BiometricsSection.tsx:28-35` constructs a hard-coded synthetic draft
   (`goals: ['strength'], experience: 'novice'`) solely to isolate biometric issues from
   `getValidationIssues`. It works, but the entity could offer a narrower
   biometric-issue helper to keep section code free of invented field values. Cosmetic
   refactor candidate only.
2. Checklist items 3/6/7 are verified at the logic level (entity tests + code path
   inspection + render tests) but were not exercised in a live browser — the sandbox has
   no browser tooling. The plan's risk table designated manual/browser checking for
   rendering; a human gate may still want one visual click-through of
   `/onboarding → /plan`.

## KNOWLEDGE GAP (self-report)

KNOWLEDGE GAP: no browser/dev-server tooling in this sandbox, so the visual fidelity of
`/onboarding` against `screen.png` (spacing, icon glyphs, focus rings) is not verified —
only structure, logic and gate compliance were.
