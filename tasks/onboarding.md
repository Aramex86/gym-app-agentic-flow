# Task: onboarding — Physical Telemetry (Step 1 of 3)

## Source

Design files live in `tasks/onboarding/design/onboarding/`:

- `screen.png` — the visual source of truth (Stitch export)
- `DESIGN.md` — colors, typography, spacing and component rules
- `code.html` — exported markup, reference only
- `tokens.css` — flat `:root` tokens exported from the Stitch design system

Use the tokens via `var(--...)`; do not hardcode hex values in components.

## Goal

Implement the first onboarding screen at `/onboarding`. The user configures a
training baseline; the app keeps the draft locally and moves to a placeholder
`/plan` page. No backend, no persistence across reloads.

## Scope

1. **Entity `onboarding`** — types and pure logic only:
   - `TrainingGoal` (strength, hypertrophy, endurance, fat-loss, mobility)
   - `ExperienceTier` (novice, intermediate, advanced)
   - `Biometrics` (age, height cm, weight kg)
   - `Lifestyle` (sleep, daily activity, stress)
   - `OrthopedicLimitation` (knee, lower-back, shoulder, wrist, custom)
   - `OnboardingDraft` combines the above plus `caution` text (max 280)
   - selectors: default draft, validation issues, `isReady(draft)`
2. **Feature `onboarding`** — state and UI:
   - goals multi-select, experience single-select
   - biometrics number inputs
   - hardware map: three read-only cards (heart-rate strap, smart watch,
     phone logger) with method and tracked metrics
   - lifestyle chip rows (sleep, daily activity, stress)
   - limitations multi-select plus free-text caution
   - primary CTA `Generate my plan` disabled until: at least one goal, one
     experience tier, and age/height/weight are valid
   - on valid submit: emit the draft via `onGenerated(draft)`
3. **Page `OnboardingPage`** — thin composition; route `/onboarding`, link
   from home. `onGenerated` stores the draft in the entity store and navigates
   to `/plan`.
4. **Page `PlanPage`** — minimal placeholder that reads the stored draft and
   says the plan is not generated yet. No fake workout data.

## Acceptance

- Defaults: goals empty, experience `null`, biometrics empty, limitations
  empty, caution empty; lifestyle defaults to `7-8 h`, `Moderate`, `Low`.
  CTA starts disabled.
- Selecting Strength + Hypertrophy, Intermediate and valid biometrics enables
  the CTA; clearing any required field disables it again.
- Hardware cards are read-only; they do not affect the draft.
- `/plan` shows the stored draft summary (goals, tier, biometrics, lifestyle,
  limitations) or an empty state if opened directly.
- Entity logic has unit tests: validation boundaries, `isReady`, draft
  defaults, limitation toggle.
- `pnpm lint`, `pnpm typecheck`, `pnpm test` green.
- No new dependencies.

## Laws

- FSAA layers: pages → features → entities/shared; features never import
  another feature.
- Design tokens only through `var(--...)`; no raw colors in TSX/CSS.
- Developer code: section banners and WHY comments.
- Do not edit `tasks/onboarding/design/**` or the generated design maps.
