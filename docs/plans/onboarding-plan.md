# Plan — `onboarding` (Physical Telemetry, Step 1 of 3)

Task: `tasks/onboarding.md`
Design map: `docs/design-decomposition/onboarding.md`
Design source: `tasks/onboarding/design/onboarding/{screen.png,DESIGN.md,code.html,tokens.css}`
Target branch: `feat/onboarding` (already checked out; never commit to `main`).

---

## 1. Goal

Ship the first onboarding screen at `/onboarding` and a placeholder `/plan`:

- the user configures a training baseline (goals, experience, biometrics,
  lifestyle, limitations, caution);
- the draft is kept **in memory only** and emitted on a valid submit via
  `onGenerated(draft)`;
- the page stores it in the `onboarding` entity store and navigates to `/plan`;
- `/plan` shows the stored draft summary or an empty state when opened directly.

No backend, no reload persistence, no new dependencies.

## 2. Context read and ADR / contract status

Read before planning:

- `docs/design-decomposition/onboarding.md` (the only `DESIGN_MAPS` entry).
- `docs/design-decomposition/onboarding-tokens.css` (token source).
- `docs/design-decomposition/components/*.md` for the new components.
- `tasks/onboarding/design/onboarding/DESIGN.md` and `screen.png`.
- `AGENTS.md`, `agents/where-ui-goes.md`, `agents/add-module.md`.
- `eslint.config.mjs`, `tsconfig.json`, `vite.config.ts`, `src/**`.

KNOWLEDGE GAP: `docs/context/glossary.md`, `docs/adr/README.md` and `docs/context/repo-map.md` do not exist in this worktree, so ADR-0001/ADR-0002 cannot be cited or checked for conflict.

Consequence: the plan follows `AGENTS.md` + the FSAA playbook addendum. No ADR conflict is known; if the human gate holds an accepted ADR that contradicts a decision below, that ADR wins and this plan must be revised before implementation.

`docs/contracts/plan-schema.md` is also absent; this document follows the
planner output contract in the role prompt (goal, layers/files, steps with
paths + signatures, acceptance, risks).

---

## 3. PROFILE MAPPING (FSAA playbook active)

Import direction: `shared ← entities ← features ← pages ← app`. Features never
import features. UI primitives are domain-free; scenario composition stays in
the feature; pages stay thin.

| Concern | Layer | Exact location |
|---|---|---|
| Draft types, validation, defaults, store | `entities` | `src/entities/onboarding/` |
| Dumb primitives (button, chip, pill, tile, inputs) | `shared/ui` | `src/shared/ui/atoms/`, `src/shared/ui/molecules/` |
| Onboarding scenario UI + form state | `features` | `src/features/onboarding/` |
| Route composition | `pages` | `src/pages/OnboardingPage.tsx`, `src/pages/PlanPage.tsx` |
| Routes / home link | `pages` | `src/pages/router.tsx`, `src/pages/HomePage.tsx` |
| Design tokens | bootstrap style | `src/app/tokens.css`, imported by `src/app/main.tsx` |
| Shared primitive styles | `shared/ui` | `src/shared/ui/primitives.css` |
| Feature styles | `features` | `src/features/onboarding/ui/onboarding.css` |

No component is placed in a "misc" location. `src/app/` receives only style
imports (bootstrap), no feature code.

---

## 4. Assumptions (human gate confirms)

1. **Goal count.** The task type lists 5 goals; the screen shows 5 tiles
   (Strength, Hypertrophy, Endurance, Fat loss, Mobility & Core Health) despite
   the map's prose saying "six-goal". Use the task + image: 5 goals, ids
   `strength | hypertrophy | endurance | fat-loss | mobility`.
2. **Validation ranges** are not specified by the task. Chosen:
   - age: integer `13..100` years;
   - height: `120..230` cm;
   - weight: `35..300` kg (one decimal allowed);
   - empty / `null` / `NaN` / non-finite → invalid.
   Ranges live as `BIOMETRIC_RANGES` in the entity so the human can change one
   constant without touching UI.
3. **Caution length.** `MAX_CAUTION_LENGTH = 280`. `setCaution` clamps to 280
   and the textarea uses `maxLength={280}`; `getValidationIssues` still reports
   an over-limit issue for programmatically built drafts. Caution does **not**
   gate the CTA (the task names only goals, experience and biometrics).
4. **Biometric tiles are editable.** The design map shows static `StatTile`
   values ("editable state unknown"), the task requires number inputs. Resolve
   by giving `StatTile` an optional `onChange` (renders a number input) while
   keeping it read-only when `onChange` is absent.
5. **Icon system.** No icon package/component exists. Add a dependency-free
   inline-SVG `Icon` atom in `shared/ui/atoms` with only the names this screen
   uses (see step S2). This is the gap resolution named by the design map.
6. **Tokens integration.** Copy the exported `:root` block verbatim into
   `src/app/tokens.css` and import it before `globals.css`. Do not edit the
   exported file under `docs/design-decomposition/` or `tasks/.../design/`.
   Translucent fills use `color-mix(in srgb, var(--color-…) N%, transparent)`
   so every colour still resolves through `var(--…)` — no raw colours.
7. **App shell.** The template `TopBar` and `.page` wrapper in `main.tsx` stay
   as-is. `OnboardingScreen` renders its own design header inside that shell,
   centered with a `~480px` max width. Hiding the template chrome is out of
   scope.
8. **In-memory store.** `entities/onboarding/api.ts` holds a module-level
   `let storedDraft`. Client-side navigation preserves it; a reload clears it
   (required by the task). No subscription is needed because `/plan` mounts
   after navigation and reads once.
9. **Component cards.** The plan adds an optional `onChange` to `StatTile`
   (a contract extension). Per the component-card law the Developer updates
   `docs/design-decomposition/components/stat-tile.md`'s Contract/Data line.
   If the human gate treats every file under `docs/design-decomposition/**` as
   a protected generated map, leave the card untouched and record the delta in
   the PR description instead.
10. **React component tests.** `vitest` runs without jsdom and
    `@testing-library/react` is not installed; adding them would violate "no new
    dependencies". Tests therefore cover entity logic and feature config only;
    UI is verified by `lint` / `typecheck` / `build` plus the manual checklist.

KNOWLEDGE GAP: biometric validation ranges are not stated anywhere in the task or design; the plan's ranges are a chosen convention awaiting human confirmation.

KNOWLEDGE GAP: no icon system exists in the repo and the design's biometric tiles are static while the task requires number inputs; the plan resolves both with an inline-SVG `Icon` atom and an optional editable `StatTile`.

---

## 5. Component sheet (BEFORE implementation)

Every entry is a new component or an existing one explicitly reused. Paths are
exact FSAA targets.

### Shared primitives — dumb, prop-driven, token-styled (`src/shared/ui`)

| Component | Responsibility (one line) | States | Layer / path |
|---|---|---|---|
| `Icon` | Inline-SVG glyph renderer for the screen's icon names. | static | new, `shared/ui/atoms/Icon.tsx` |
| `Button` | Pressable control: full-width volt CTA or square icon button. | idle / hover / pressed / disabled / loading | new, `shared/ui/atoms/Button.tsx` |
| `StatusPill` | Small uppercase label with tone/variant (+ optional dot). | static (tone-driven) | new, `shared/ui/atoms/StatusPill.tsx` |
| `Chip` | Selectable label chip with optional leading icon. | selected / unselected / pressed | new, `shared/ui/atoms/Chip.tsx` |
| `IconTile` | Rounded square icon container. | static | new, `shared/ui/atoms/IconTile.tsx` |
| `InlineNote` | Icon + one-line helper text. | static | new, `shared/ui/atoms/InlineNote.tsx` |
| `TextArea` | Styled multiline input with focus ring and counter support. | idle / focus / filled / disabled | new, `shared/ui/atoms/TextArea.tsx` |
| `SectionHeading` | Numbered caps label + optional right-aligned meta. | static | new, `shared/ui/molecules/SectionHeading.tsx` |
| `SelectableCard` | One selectable surface: `layout=tile` (icon + check) or `layout=row` (title + description + radio/rail/badge). | selected / unselected / pressed | new, `shared/ui/molecules/SelectableCard.tsx` |
| `SegmentedControl` | Label + meta row over a single-select segment track. | selected / unselected / pressed | new, `shared/ui/molecules/SegmentedControl.tsx` |
| `StatTile` | Compact metric tile; editable number input when `onChange` is supplied. | static / idle / focus / filled / error | new, `shared/ui/molecules/StatTile.tsx` |

### Feature composition — `src/features/onboarding/ui/`

| Component | Responsibility | States | Path |
|---|---|---|---|
| `OnboardingScreen` | Owns the draft state, wires entity helpers, composes header + six sections + primary actions. | idle | `features/onboarding/ui/OnboardingScreen.tsx` |
| `OnboardingHeader` | Step eyebrow, title, back control, avatar. | static | `.../OnboardingHeader.tsx` |
| `TrainingFocusSection` | Section 01: heading + selected count + 2-column goal grid. | multi-select | `.../TrainingFocusSection.tsx` |
| `ExperienceSection` | Section 02: heading + stacked single-select rows. | single-select | `.../ExperienceSection.tsx` |
| `BiometricsSection` | Section 03: three editable `StatTile`s + inline rationale. | idle / focus / error | `.../BiometricsSection.tsx` |
| `HardwareCard` | One read-only telemetry pipeline card. | static | `.../HardwareCard.tsx` |
| `HardwarePipelineSection` | Section 04: heading + synced meta + config-driven card list. | static | `.../HardwarePipelineSection.tsx` |
| `LifestyleRecoverySection` | Section 05: three config-driven `SegmentedControl`s. | single-select per row | `.../LifestyleRecoverySection.tsx` |
| `ConstraintField` | "Joints / movements to protect" label + `TextArea` + footer. | idle / focus / filled | `.../ConstraintField.tsx` |
| `OrthopedicSection` | Section 06: joint chips + free-text caution. | multi-select + text | `.../OrthopedicSection.tsx` |
| `ReadinessBar` | Shield glyph + readiness sentence + status pill. | ready / not-ready | `.../ReadinessBar.tsx` |
| `PrimaryActions` | Readiness bar + CTA + engine-version caption. | idle / disabled | `.../PrimaryActions.tsx` |
| `OnboardingDraftSummary` | Read-only draft summary used by `/plan`. | empty / populated | `.../DraftSummary.tsx` |

### Page

| Component | Responsibility | Path |
|---|---|---|
| `OnboardingPage` | Thin route: pass `onGenerated` → store + `navigate('/plan')`, `onBack` → `navigate('/')`. | `src/pages/OnboardingPage.tsx` |
| `PlanPage` | Read stored draft; render summary or empty state with a link to `/onboarding`. | `src/pages/PlanPage.tsx` |

No existing feature/entity is reused; `shared/ui` currently holds only
`TableCell`/`DataTable`, which do not fit.

---

## 6. Affected files

**New — entity**

- `src/entities/onboarding/types.ts`
- `src/entities/onboarding/slice.ts`
- `src/entities/onboarding/api.ts`
- `src/entities/onboarding/index.ts`
- `src/entities/onboarding/__tests__/onboarding.test.ts`

**New — shared UI**

- `src/shared/ui/atoms/Icon.tsx`
- `src/shared/ui/atoms/Button.tsx`
- `src/shared/ui/atoms/StatusPill.tsx`
- `src/shared/ui/atoms/Chip.tsx`
- `src/shared/ui/atoms/IconTile.tsx`
- `src/shared/ui/atoms/InlineNote.tsx`
- `src/shared/ui/atoms/TextArea.tsx`
- `src/shared/ui/molecules/SectionHeading.tsx`
- `src/shared/ui/molecules/SelectableCard.tsx`
- `src/shared/ui/molecules/SegmentedControl.tsx`
- `src/shared/ui/molecules/StatTile.tsx`
- `src/shared/ui/primitives.css`

**New — feature**

- `src/features/onboarding/index.ts`
- `src/features/onboarding/config/onboardingOptions.ts`
- `src/features/onboarding/ui/OnboardingScreen.tsx`
- `src/features/onboarding/ui/OnboardingHeader.tsx`
- `src/features/onboarding/ui/TrainingFocusSection.tsx`
- `src/features/onboarding/ui/ExperienceSection.tsx`
- `src/features/onboarding/ui/BiometricsSection.tsx`
- `src/features/onboarding/ui/HardwareCard.tsx`
- `src/features/onboarding/ui/HardwarePipelineSection.tsx`
- `src/features/onboarding/ui/LifestyleRecoverySection.tsx`
- `src/features/onboarding/ui/ConstraintField.tsx`
- `src/features/onboarding/ui/OrthopedicSection.tsx`
- `src/features/onboarding/ui/ReadinessBar.tsx`
- `src/features/onboarding/ui/PrimaryActions.tsx`
- `src/features/onboarding/ui/DraftSummary.tsx`
- `src/features/onboarding/ui/onboarding.css`
- `src/features/onboarding/__tests__/onboarding-config.test.ts`

**New — page/bootstrap**

- `src/pages/OnboardingPage.tsx`
- `src/pages/PlanPage.tsx`
- `src/app/tokens.css`

**Edit**

- `src/app/main.tsx` — import `tokens.css` and `primitives.css` before `globals.css`.
- `src/pages/router.tsx` — add `/onboarding` and `/plan`.
- `src/pages/HomePage.tsx` — add an onboarding link.
- `docs/design-decomposition/components/stat-tile.md` — only the contract/data line (assumption 9).

**Do not touch**

- `tasks/onboarding/design/**`, `docs/design-decomposition/onboarding.md`,
  `docs/design-decomposition/onboarding-tokens.css`.
- `package.json`, `pnpm-lock.yaml`, `index.html`, `vite.config.ts`,
  `eslint.config.mjs`.
- `src/shared/ui/atoms/TableCell.tsx`, `src/shared/ui/molecules/table/DataTable.tsx`.

---

## 7. Ordered implementation steps

### S0 — Design tokens and shared styles

**Files:** `src/app/tokens.css` (new), `src/app/main.tsx` (edit),
`src/shared/ui/primitives.css` (new, filled by S1–S2).

1. Copy the complete `:root { … }` block from
   `docs/design-decomposition/onboarding-tokens.css` into
   `src/app/tokens.css`, byte-for-byte (all `--color-*`, `--font-*`, `--size-*`,
   `--weight-*`, `--leading-*`, `--tracking-*`, `--radius-*`, `--space-*`).
   Header comment: WHY — the design token set is the only colour/type source.
2. In `src/app/main.tsx`, import in this order, before `@app/globals.css`:
   ```ts
   import '@app/tokens.css';
   import '@shared/ui/primitives.css';
   import '@app/globals.css';
   ```
3. In `src/shared/ui/primitives.css`, use only `var(--…)` for colours, fonts,
   sizes and radii. Class names are namespaced `ui-*` to avoid collisions with
   the template's `.chip`, `.btn`, `.card`, `.pill` in `globals.css`.
   Translucent fills use `color-mix(in srgb, var(--color-…) N%, transparent)`.

**Check:** zero raw hex/rgb/hsl in any new CSS/TSX; `pnpm typecheck` passes.

### S1 — Entity `onboarding` (types, pure logic, store)

**Files:** `src/entities/onboarding/{types.ts,slice.ts,api.ts,index.ts}`.

`types.ts`

```ts
export type TrainingGoal =
  | 'strength' | 'hypertrophy' | 'endurance' | 'fat-loss' | 'mobility';

export type ExperienceTier = 'novice' | 'intermediate' | 'advanced';

export type SleepBand = 'under-6' | '6-7h' | '7-8h' | 'over-8';
export type DailyActivity = 'sedentary' | 'light' | 'moderate' | 'high';
export type StressLevel = 'low' | 'moderate' | 'high';

export type OrthopedicLimitation =
  | 'knee' | 'lower-back' | 'shoulder' | 'wrist' | 'custom';

export interface Biometrics {
  age: number | null;
  heightCm: number | null;
  weightKg: number | null;
}

export interface Lifestyle {
  sleep: SleepBand;
  dailyActivity: DailyActivity;
  stress: StressLevel;
}

export interface OnboardingDraft {
  goals: TrainingGoal[];
  experience: ExperienceTier | null;
  biometrics: Biometrics;
  lifestyle: Lifestyle;
  limitations: OrthopedicLimitation[];
  caution: string; // max MAX_CAUTION_LENGTH
}

export type ValidationField =
  | 'goals' | 'experience' | 'age' | 'heightCm' | 'weightKg' | 'caution';

export interface ValidationIssue {
  field: ValidationField;
  message: string;
}

export const MAX_CAUTION_LENGTH = 280;
export const BIOMETRIC_RANGES = {
  age: { min: 13, max: 100 },
  heightCm: { min: 120, max: 230 },
  weightKg: { min: 35, max: 300 },
} as const;
```

`slice.ts` — all functions pure and immutable (return a new draft):

```ts
export function createDefaultDraft(): OnboardingDraft;
// goals [] ; experience null ; biometrics {null,null,null}
// lifestyle { sleep: '7-8h', dailyActivity: 'moderate', stress: 'low' }
// limitations [] ; caution ''

export function toggleGoal(draft: OnboardingDraft, goal: TrainingGoal): OnboardingDraft;
export function setExperience(draft: OnboardingDraft, tier: ExperienceTier): OnboardingDraft;
export function setBiometric(
  draft: OnboardingDraft,
  key: keyof Biometrics,
  value: number | null,
): OnboardingDraft;
export function setLifestyle<K extends keyof Lifestyle>(
  draft: OnboardingDraft,
  key: K,
  value: Lifestyle[K],
): OnboardingDraft;
export function toggleLimitation(
  draft: OnboardingDraft,
  limitation: OrthopedicLimitation,
): OnboardingDraft;
export function setCaution(draft: OnboardingDraft, text: string): OnboardingDraft;
// clamps to MAX_CAUTION_LENGTH

export function isValidBiometric(key: keyof Biometrics, value: number | null): boolean;
export function getValidationIssues(draft: OnboardingDraft): ValidationIssue[];
export function isReady(draft: OnboardingDraft): boolean;
```

Rules (WHY comments required):

- `isReady` ⇔ `draft.goals.length > 0` **and** `draft.experience !== null`
  **and** all three biometrics pass `isValidBiometric`.
- `getValidationIssues` reports exactly: missing goal(s), missing experience,
  each invalid biometric (`age`, `heightCm`, `weightKg`), caution over 280.
  It never reports optional lifestyle or limitations.
- `toggleGoal` / `toggleLimitation` preserve the current order on add and
  remove by id on second call.
- `isValidBiometric` accepts finite numbers inside the inclusive range; rejects
  `null`, `NaN`, `±Infinity`, non-integers for `age`/`heightCm` if the Developer
  chooses integer UI steps (document the choice in a WHY comment).

`api.ts` — the task's "entity store", no persistence:

```ts
export function saveDraft(draft: OnboardingDraft): void;
export function getStoredDraft(): OnboardingDraft | null;
export function clearStoredDraft(): void; // test isolation only
```

Module-level `let storedDraft: OnboardingDraft | null = null;` with a WHY
comment: the task forbids backend and reload persistence, so memory is the
whole store.

`index.ts` re-exports types, constants and functions (`export type` for types
under `isolatedModules`).

**Check:** entity compiles alone; no imports from `@features/*`/`@pages/*`.

### S2 — Shared primitives

**Files:** `src/shared/ui/atoms/*.tsx`, `src/shared/ui/molecules/*.tsx`,
`src/shared/ui/primitives.css`.

All props are domain-free. Import `IconName`/`Icon` only from the shared atom
itself. Signatures below use `ReactElement`; add
`import type { ReactElement } from 'react';` in files that keep the explicit
return annotation (or omit the annotation and let TS infer).

```ts
// Icon.tsx
export type IconName =
  | 'arrow-left' | 'check' | 'radio' | 'plus' | 'bolt' | 'dumbbell'
  | 'activity' | 'flame' | 'mobility' | 'heart' | 'watch' | 'phone'
  | 'shield' | 'info' | 'spark';
export function Icon(props: {
  name: IconName;
  size?: number;          // default 20
  className?: string;
  title?: string;         // accessible name when not aria-hidden
}): ReactElement;

// Button.tsx
export function Button(props: {
  children: React.ReactNode;
  variant?: 'primary' | 'icon';   // default 'primary'
  type?: 'button' | 'submit';     // default 'button'
  onClick?: () => void;
  disabled?: boolean;
  loading?: boolean;              // shows spinner; aria-busy
  ariaLabel?: string;
  className?: string;
}): ReactElement;

// StatusPill.tsx
export type StatusPillTone = 'volt' | 'secondary' | 'tertiary' | 'neutral';
export type StatusPillVariant = 'solid' | 'plain';
export function StatusPill(props: {
  children: React.ReactNode;
  tone?: StatusPillTone;          // default 'neutral'
  variant?: StatusPillVariant;    // default 'plain'
  dot?: boolean;
}): ReactElement;

// Chip.tsx
export function Chip(props: {
  label: string;
  selected: boolean;
  icon?: IconName;                // "Custom" passes 'plus'
  onToggle: () => void;
}): ReactElement;

// IconTile.tsx
export function IconTile(props: { name: IconName; size?: number }): ReactElement;

// InlineNote.tsx
export function InlineNote(props: {
  icon?: IconName;
  children: React.ReactNode;
}): ReactElement;

// TextArea.tsx
export function TextArea(props: {
  id?: string;
  value: string;
  placeholder?: string;
  rows?: number;                  // default 3
  maxLength?: number;
  disabled?: boolean;
  onChange: (value: string) => void;
  ariaLabel?: string;
}): ReactElement;

// SectionHeading.tsx
export function SectionHeading(props: {
  index: string;                  // '01'
  label: string;                  // 'Primary Training Focus'
  meta?: React.ReactNode;         // StatusPill
}): ReactElement;

// SelectableCard.tsx
export function SelectableCard(props: {
  layout: 'tile' | 'row';
  title: string;
  description?: string;           // row only
  icon?: IconName;                // tile only
  selected: boolean;
  indicator: 'check' | 'radio';
  badge?: React.ReactNode;        // 'Recommended'
  accentRail?: boolean;           // row selected left rail
  onSelect: () => void;
}): ReactElement;

// SegmentedControl.tsx
export function SegmentedControl<T extends string>(props: {
  label: string;
  meta?: string;
  options: ReadonlyArray<{ id: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
}): ReactElement;

// StatTile.tsx
export function StatTile(props: {
  id?: string;
  label: string;
  value: number | null;
  unit: string;
  verified?: boolean;
  onChange?: (value: number | null) => void; // absent => read-only
  min?: number;
  max?: number;
  step?: number;
  inputMode?: 'numeric' | 'decimal';
  error?: string;
}): ReactElement;
```

Implementation notes:

- `SelectableCard` is keyboard-accessible (`button`-based), exposes
  `aria-pressed` (tile) / `aria-checked` inside `role="radio"` (row).
- `SegmentedControl` renders `role="radiogroup"` with `role="radio"` buttons.
- `StatTile` with `onChange` renders `<input type="number">`; empty string →
  `null`; otherwise `Number(value)`; the parent validates, the atom only maps.
- `StatusPill` is the single implementation for "2 Selected", "3 Synced",
  "LIVE SETS", "PASSIVE", "MANUAL", "1 Flagged", "Recommended", "Ready to
  build", "Protection engine active" (map antipattern).
- All visual values from `var(--color-*)`, `var(--font-*)`, `var(--size-*)`,
  `var(--radius-*)`, `var(--space-*)`. No raw colours.

**Check:** shared files import nothing from `@entities`, `@features`, `@pages`;
`pnpm lint` stays green.

### S3 — Feature config (plain data)

**File:** `src/features/onboarding/config/onboardingOptions.ts`.

```ts
import type {
  TrainingGoal, ExperienceTier, OrthopedicLimitation, SleepBand,
  DailyActivity, StressLevel,
} from '@entities/onboarding';
import type { IconName } from '@shared/ui/atoms/Icon';
import type { StatusPillTone } from '@shared/ui/atoms/StatusPill';

export const GOAL_OPTIONS: ReadonlyArray<{
  id: TrainingGoal; label: string; icon: IconName;
}>; // Strength/dumbbell, Hypertrophy/bolt, Endurance/activity,
   // Fat loss/flame, Mobility & Core Health/mobility

export const EXPERIENCE_OPTIONS: ReadonlyArray<{
  id: ExperienceTier; title: string; description: string; recommended: boolean;
}>; // Novice, Intermediate (recommended), Advanced — descriptions from screen.png

export interface HardwareCardData {
  id: string;
  icon: IconName;
  title: string;
  statusLabel: string;      // 'Live sets' | 'Passive' | 'Manual'
  statusTone: StatusPillTone;
  method: string;           // 'Bluetooth LE · Live during sets'
  metrics: string[];        // ['Heart rate', 'Recovery metrics']
  description: string;
}
export const HARDWARE_CARDS: ReadonlyArray<HardwareCardData>; // exactly 3, read-only

export type LifestyleRow =
  | { id: 'sleep'; label: string; meta: string;
      options: ReadonlyArray<{ id: SleepBand; label: string }> }
  | { id: 'dailyActivity'; label: string; meta: string;
      options: ReadonlyArray<{ id: DailyActivity; label: string }> }
  | { id: 'stress'; label: string; meta: string;
      options: ReadonlyArray<{ id: StressLevel; label: string }> };
export const LIFESTYLE_ROWS: ReadonlyArray<LifestyleRow>;
// sleep <6h / 6-7h / 7-8h / 8+h ; activity Sedentary/Light/Moderate/High ;
// stress Low/Moderate/High

export const LIMITATION_OPTIONS: ReadonlyArray<{
  id: OrthopedicLimitation; label: string;
}>; // Knee, Lower back, Shoulder, Wrist, Custom (icon 'plus' for custom)

export const READINESS_COPY = {
  readyMessage: 'All critical inputs calibrated',
  notReadyMessage: 'Add a goal, an experience tier and valid biometrics',
  readyStatus: 'Ready to build',
  notReadyStatus: 'Incomplete',
  engineCaption: 'Periodization engine · v4.2 neural autoregulation',
} as const;
```

Add a WHY comment: hardware is display-only in this task, so it is config,
not draft state.

**Check:** every union member has exactly one option (enforced by S6 test).

### S4 — Feature UI composition

**Files:** all `src/features/onboarding/ui/*.tsx`, `ui/onboarding.css`.

1. `OnboardingHeader.tsx`
   ```ts
   export function OnboardingHeader(props: {
     step?: number;        // default 1
     totalSteps?: number;  // default 3
     title?: string;       // default 'Physical Telemetry'
     onBack: () => void;
   }): ReactElement;
   ```
   Eyebrow `STEP 1 OF 3`, title, back `Button variant="icon"`, avatar dot.
2. `TrainingFocusSection.tsx`
   ```ts
   export function TrainingFocusSection(props: {
     selected: TrainingGoal[];
     onToggle: (goal: TrainingGoal) => void;
   }): ReactElement;
   ```
   `SectionHeading index="01" label="Primary Training Focus"` with
   `StatusPill tone="secondary"` `{n} Selected`; 2-column grid, last tile spans
   both columns; `SelectableCard layout="tile" indicator="check"`.
3. `ExperienceSection.tsx`
   ```ts
   export function ExperienceSection(props: {
     value: ExperienceTier | null;
     onChange: (tier: ExperienceTier) => void;
   }): ReactElement;
   ```
   Stacked `SelectableCard layout="row" indicator="radio" accentRail` with
   `badge` for recommended.
4. `BiometricsSection.tsx`
   ```ts
   export function BiometricsSection(props: {
     biometrics: Biometrics;
     onChange: (key: keyof Biometrics, value: number | null) => void;
   }): ReactElement;
   ```
   Three `StatTile`s (Age/yrs, Height/cm, Weight/kg) with `onChange`, correct
   `min`/`max`/`step`/`inputMode`, plus `InlineNote` ("Required to accurately
   model your power-to-weight and volume threshold.").
5. `HardwareCard.tsx` + `HardwarePipelineSection.tsx`
   ```ts
   export function HardwareCard(props: { card: HardwareCardData }): ReactElement;
   export function HardwarePipelineSection(props: {
     cards?: ReadonlyArray<HardwareCardData>; // default HARDWARE_CARDS
   }): ReactElement;
   ```
   `IconTile`, title, `StatusPill`, `method`, `metrics` list, description.
   No inputs, no handlers — read-only by construction.
   Heading meta: `StatusPill tone="secondary"` `{cards.length} Synced`.
6. `LifestyleRecoverySection.tsx`
   ```ts
   export function LifestyleRecoverySection(props: {
     value: Lifestyle;
     onChange: <K extends keyof Lifestyle>(key: K, value: Lifestyle[K]) => void;
   }): ReactElement;
   ```
   Maps `LIFESTYLE_ROWS` to `SegmentedControl`; each row narrows its own
   option id union before calling `onChange`.
7. `ConstraintField.tsx` + `OrthopedicSection.tsx`
   ```ts
   export function ConstraintField(props: {
     value: string;
     onChange: (text: string) => void;
     footerLabel: string;
   }): ReactElement;

   export function OrthopedicSection(props: {
     selected: OrthopedicLimitation[];
     onToggle: (limitation: OrthopedicLimitation) => void;
     caution: string;
     onCautionChange: (text: string) => void;
   }): ReactElement;
   ```
   Heading meta `{n} Flagged` when n > 0; chip row; `TextArea` with
   `maxLength={280}`, live `{caution.length}/280` counter, placeholder from the
   screen; footer `Protection engine active`.
8. `ReadinessBar.tsx` + `PrimaryActions.tsx`
   ```ts
   export function ReadinessBar(props: {
     ready: boolean;
     message: string;
     statusLabel: string;
   }): ReactElement;

   export function PrimaryActions(props: {
     ready: boolean;
     onGenerate: () => void;
     caption?: string;
   }): ReactElement;
   ```
   `ReadinessBar` gets the message/status from `READINESS_COPY` based on
   `ready`. CTA label `Generate my plan`, trailing `bolt` icon, `disabled={!ready}`.
9. `OnboardingScreen.tsx`
   ```ts
   export interface OnboardingScreenProps {
     onGenerated: (draft: OnboardingDraft) => void;
     onBack: () => void;
   }
   export function OnboardingScreen(props: OnboardingScreenProps): ReactElement;
   ```
   - `const [draft, setDraft] = useState(createDefaultDraft);`
   - handlers call `toggleGoal`, `setExperience`, `setBiometric`,
     `setLifestyle`, `toggleLimitation`, `setCaution` from the entity and
     `setDraft` with the result;
   - `const ready = isReady(draft);`
   - `handleGenerate = () => { if (isReady(draft)) props.onGenerated(draft); }`
     (re-check at submit, not just the disabled flag);
   - composes header → six sections → `PrimaryActions`;
   - imports `./onboarding.css`;
   - WHY comments: state is scenario state; every rule lives in the entity.
10. `DraftSummary.tsx`
    ```ts
    export function OnboardingDraftSummary(props: {
      draft: OnboardingDraft;
    }): ReactElement;
    ```
    Renders labelled rows for goals, experience, biometrics, lifestyle,
    limitations (or "None"), caution (or "None"). Uses label maps derived from
    `onboardingOptions.ts`; no styling of its own beyond shared/token classes.

`onboarding.css`: layout only (max-width ~480px, section spacing, grids).
Colours/type/radii via `var(--…)` only.

**Check:** no `fetch`/`axios` anywhere in `features/**/ui/**`; no feature
imports another feature; every component path matches section 5.

### S5 — Feature public API and pages

**File:** `src/features/onboarding/index.ts`

```ts
export { OnboardingScreen } from './ui/OnboardingScreen';
export type { OnboardingScreenProps } from './ui/OnboardingScreen';
export { OnboardingDraftSummary } from './ui/DraftSummary';
export {
  saveDraft as saveOnboardingDraft,
  getStoredDraft as getOnboardingDraft,
} from '@entities/onboarding';
```

**File:** `src/pages/OnboardingPage.tsx`

```tsx
import { useNavigate } from 'react-router-dom';
import {
  OnboardingScreen,
  saveOnboardingDraft,
} from '@features/onboarding';

export function OnboardingPage() {
  const navigate = useNavigate();
  return (
    <OnboardingScreen
      onBack={() => navigate('/')}
      onGenerated={(draft) => {
        saveOnboardingDraft(draft);
        navigate('/plan');
      }}
    />
  );
}
```

**File:** `src/pages/PlanPage.tsx`

```tsx
export function PlanPage() {
  const draft = getOnboardingDraft();
  if (!draft) {
    return (
      <section>
        <h1>Your plan</h1>
        <p>No baseline yet. Complete onboarding to configure your training plan.</p>
        <Link to="/onboarding">Start onboarding</Link>
      </section>
    );
  }
  return (
    <section>
      <h1>Your plan</h1>
      <p>The plan is not generated yet. This is the baseline we stored.</p>
      <OnboardingDraftSummary draft={draft} />
      <Link to="/onboarding">Edit baseline</Link>
    </section>
  );
}
```

No fake workout data. Page imports only the feature public API.

**File:** `src/pages/router.tsx` — add:

```tsx
<Route path="/onboarding" element={<OnboardingPage />} />
<Route path="/plan" element={<PlanPage />} />
```

**File:** `src/pages/HomePage.tsx` — add one list item:

```tsx
<li><Link to="/onboarding">Onboarding — configure your physical telemetry baseline</Link></li>
```

### S6 — Tests (same commit as the code)

**File:** `src/entities/onboarding/__tests__/onboarding.test.ts`

Use `vitest` (`describe`/`it`/`expect`, `beforeEach`). Cases:

1. `createDefaultDraft` — goals `[]`, experience `null`, all biometrics `null`,
   limitations `[]`, caution `''`, lifestyle `{ sleep:'7-8h',
   dailyActivity:'moderate', stress:'low' }`.
2. `toggleGoal` / `toggleLimitation` — add, remove on second call, original
   draft not mutated; limitation order preserved.
3. `isValidBiometric` boundaries — each range: `min-1` false, `min` true,
   `max` true, `max+1` false; `null`, `NaN`, `Infinity` false.
4. `getValidationIssues` — default draft reports 1 goal, 1 experience and 3
   biometric issues; valid draft reports `[]`; a `caution` of 281 reports the
   caution field; 280 is accepted.
5. `isReady` — default `false`; goals + experience + all three valid
   biometrics → `true`; clearing goals, experience, age, height or weight in
   turn each flips it back to `false`; a 281-char caution stays `true`.
6. `setCaution` — clamps a 400-char string to `MAX_CAUTION_LENGTH`.
7. Store — `saveDraft`/`getStoredDraft` round-trip; `clearStoredDraft` → `null`
   (`beforeEach` clears).

**File:** `src/features/onboarding/__tests__/onboarding-config.test.ts`

1. `GOAL_OPTIONS` covers every `TrainingGoal` id exactly once.
2. `EXPERIENCE_OPTIONS` covers every `ExperienceTier` exactly once and marks
   exactly one `recommended`.
3. `LIMITATION_OPTIONS` covers every `OrthopedicLimitation` exactly once.
4. `HARDWARE_CARDS` has exactly 3 cards, all with non-empty `method` and
   `metrics`.
5. `LIFESTYLE_ROWS` ids are `['sleep','dailyActivity','stress']` and each row
   contains its default value (`7-8h`, `Moderate`, `Low`).

**Check:** `pnpm test` green; no test imports from `@pages` or `@app`.

---

## 8. Acceptance checklist (Tester role)

- [ ] `/onboarding` renders header, sections 01–06 and primary actions.
- [ ] Defaults: goals empty, experience `null`, biometrics empty, limitations
      empty, caution empty, lifestyle `7-8 h` / `Moderate` / `Low`; CTA disabled.
- [ ] Select Strength + Hypertrophy, Intermediate, age/height/weight valid →
      CTA enabled; clearing any required field disables it again.
- [ ] Invalid biometrics (empty, below min, above max, non-numeric) keep the
      CTA disabled and surface the field error.
- [ ] Hardware cards are read-only (no inputs/handlers) and do not change the
      draft.
- [ ] Clicking the enabled CTA calls `onGenerated(draft)` exactly once with
      goals, tier, biometrics, lifestyle, limitations and caution.
- [ ] `OnboardingPage` stores the draft and navigates to `/plan`.
- [ ] `/plan` after onboarding shows goals, tier, biometrics, lifestyle and
      limitations; a direct `/plan` load shows the empty state and a link to
      `/onboarding`.
- [ ] Reloading `/plan` loses the draft (in-memory only).
- [ ] Entity unit tests cover defaults, `isReady`, validation boundaries,
      limitation toggle and the store.
- [ ] `pnpm lint` — 0 errors.
- [ ] `pnpm typecheck` — 0 errors.
- [ ] `pnpm test` — green (if the worktree sweep picks up stale trees, use
      `pnpm test --dir src` and report both results).
- [ ] `pnpm build` — green.
- [ ] `node scripts/check-agents-md.mjs` — drift-check green.
- [ ] No raw hex/rgb/hsl in new TSX/CSS; every colour is `var(--color-*)`.
- [ ] No new dependencies; `package.json` and `pnpm-lock.yaml` unchanged.
- [ ] No imports cross FSAA layers upward and no feature-to-feature import.

## 9. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Design map says "six goals", task + image show five. | Five goals; recorded as Assumption 1 for the human gate. |
| Static `StatTile` vs required number inputs. | Optional `onChange`; editable when present, read-only otherwise (Assumption 4). |
| Icon fidelity / no icon library. | Minimal inline-SVG `Icon` atom, no dependency (Assumption 5). |
| Raw rgba glows/shadows in the design. | Use `color-mix` over tokens; no untokened colours; omit decorative glows if needed. |
| CSS class collisions with template `globals.css`. | Namespace all new classes `ui-*` / `onb-*`. |
| Global `TopBar`/`.page` shell differs from the full-screen design. | Onboarding renders a centered ~480px column inside the shell; recorded as Assumption 7. |
| No jsdom/testing-library, so UI cannot be component-tested. | Entity + config tests cover all acceptance logic; manual/browser check covers rendering (Assumption 10). |
| In-memory store means `/plan` empty on reload. | Explicit acceptance item; no persistence attempted. |
| `pnpm test` may sweep stale `work/*` trees in this sandbox. | Use `pnpm test --dir src` for the local check and report the unscoped result too. |

---

## 10. Knowledge gaps (self-report)

KNOWLEDGE GAP: `docs/context/glossary.md`, `docs/adr/README.md` and `docs/context/repo-map.md` are missing from this worktree, so project terminology and governing ADRs cannot be verified.

KNOWLEDGE GAP: biometric validation ranges are not specified by the task or design; the plan chooses age 13–100, height 120–230 cm, weight 35–300 kg and exposes them as `BIOMETRIC_RANGES`.

KNOWLEDGE GAP: no icon system exists and the design shows static biometric tiles while the task requires number inputs; the plan resolves both with an inline-SVG `Icon` atom and an optional editable `StatTile`.
