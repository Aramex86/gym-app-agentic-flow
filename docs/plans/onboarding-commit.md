COMMIT MESSAGE: feat(onboarding): add onboarding flow with draft entity, plan route and shared ui kit
ADD LIST:
src/app/tokens.css
src/app/main.tsx
src/pages/HomePage.tsx
src/pages/OnboardingPage.tsx
src/pages/PlanPage.tsx
src/pages/router.tsx
src/entities/onboarding/index.ts
src/entities/onboarding/types.ts
src/entities/onboarding/slice.ts
src/entities/onboarding/api.ts
src/entities/onboarding/__tests__/onboarding.test.ts
src/features/onboarding/index.ts
src/features/onboarding/config/onboardingOptions.ts
src/features/onboarding/ui/onboarding.css
src/features/onboarding/ui/OnboardingScreen.tsx
src/features/onboarding/ui/OnboardingHeader.tsx
src/features/onboarding/ui/TrainingFocusSection.tsx
src/features/onboarding/ui/ExperienceSection.tsx
src/features/onboarding/ui/BiometricsSection.tsx
src/features/onboarding/ui/HardwarePipelineSection.tsx
src/features/onboarding/ui/HardwareCard.tsx
src/features/onboarding/ui/LifestyleRecoverySection.tsx
src/features/onboarding/ui/OrthopedicSection.tsx
src/features/onboarding/ui/PrimaryActions.tsx
src/features/onboarding/ui/ConstraintField.tsx
src/features/onboarding/ui/ReadinessBar.tsx
src/features/onboarding/ui/DraftSummary.tsx
src/features/onboarding/__tests__/onboarding-config.test.ts
src/features/onboarding/__tests__/onboarding-ui.test.tsx
src/shared/ui/primitives.css
src/shared/ui/atoms/Button.tsx
src/shared/ui/atoms/Chip.tsx
src/shared/ui/atoms/Icon.tsx
src/shared/ui/atoms/IconTile.tsx
src/shared/ui/atoms/InlineNote.tsx
src/shared/ui/atoms/StatusPill.tsx
src/shared/ui/atoms/TextArea.tsx
src/shared/ui/molecules/SectionHeading.tsx
src/shared/ui/molecules/SegmentedControl.tsx
src/shared/ui/molecules/SelectableCard.tsx
src/shared/ui/molecules/StatTile.tsx
src/shared/ui/__tests__/icon.test.tsx
PR TITLE: feat(onboarding): add /onboarding flow and /plan draft summary backed by onboarding entity
PR BODY:
This adds the onboarding scenario: a six-step /onboarding route whose validated draft (goals, experience, biometrics, lifestyle, limitations, caution) seeds a /plan summary page, giving the app its first-run intake flow ahead of plan generation. The in-memory draft store is intentional for this increment — /plan shows an empty state with a link back to /onboarding on direct load or reload, so the store round-trip is testable without persistence commitments.

Layers touched: entities (new src/entities/onboarding with types/slice/api + 16 unit tests covering defaults, boundaries, validation issues, isReady and store round-trip); features (new src/features/onboarding with sections 01–06, read-only hardware pipeline cards, readiness-gated primary action, config options, plus one config and one render test file using react-dom/server); shared/ui (new atoms Button/Chip/Icon/IconTile/InlineNote/StatusPill/TextArea and molecules SectionHeading/SegmentedControl/SelectableCard/StatTile + primitives.css, colours exclusively via var(--color-*) tokens defined in src/app/tokens.css which is byte-identical to the S0 design token source); pages (thin OnboardingPage/PlanPage composing feature public API, router wiring, HomePage link, main.tsx token import order tokens→primitives→globals).

No new dependencies were added; react-dom/server powers the render tests. No feature-to-feature imports and no upward imports — all page imports use feature/entity public APIs only, and no UI component or page calls fetch/axios (business logic stays in the entity), so the eslint fsaa boundary rules pass at error severity.

Verification: lint 0 errors, typecheck 0 errors, build green (vite 7.3.7, 94 modules), tests 30/30 green both unscoped and with --dir src. The drift-check gate could not execute in the sandbox (node script execution approval-blocked) and was manually replicated statically: single lockfile, script policy, contract files, all 12 AGENTS.md markers mapped 1:1, and rule checks delegated to eslint-plugin-fsaa at error severity with lint green.

Tester verdict: PASS, 18/18 checklist items (two items verified at logic level plus code inspection because the sandbox has no browser: the goal+tier+biometrics CTA enable/disable flow and the one-click-one-call submit; a human visual click-through of /onboarding → /plan against screen.png is a reasonable follow-up gate).

Reviewer notes: hardware cards are deliberately input-free and draft-immutable (WHY comment at HardwareCard.tsx:14, config test asserts exactly 3 cards). BiometricsSection synthesizes a minimal draft to isolate biometric validation issues from getValidationIssues — cosmetic refactor candidate for a narrower entity helper. docs/design-decomposition/** and tasks/** were left untouched per plan; stat-tile.md component doc was updated for StatTile's optional onChange prop.
