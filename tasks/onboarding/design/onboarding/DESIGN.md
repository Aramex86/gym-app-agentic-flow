---
name: Kinetic Obsidian
colors:
  surface: '#0f131c'
  surface-dim: '#0f131c'
  surface-bright: '#353942'
  surface-container-lowest: '#0a0e16'
  surface-container-low: '#181c24'
  surface-container: '#1c2028'
  surface-container-high: '#262a33'
  surface-container-highest: '#31353e'
  on-surface: '#dfe2ee'
  on-surface-variant: '#c4c9ac'
  inverse-surface: '#dfe2ee'
  inverse-on-surface: '#2c3039'
  outline: '#8e9379'
  outline-variant: '#444933'
  surface-tint: '#abd600'
  primary: '#ffffff'
  on-primary: '#283500'
  primary-container: '#c3f400'
  on-primary-container: '#556d00'
  inverse-primary: '#506600'
  secondary: '#4edea3'
  on-secondary: '#003824'
  secondary-container: '#00a572'
  on-secondary-container: '#00311f'
  tertiary: '#ffffff'
  on-tertiary: '#00354a'
  tertiary-container: '#c4e7ff'
  on-tertiary-container: '#006c93'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#c3f400'
  primary-fixed-dim: '#abd600'
  on-primary-fixed: '#161e00'
  on-primary-fixed-variant: '#3c4d00'
  secondary-fixed: '#6ffbbe'
  secondary-fixed-dim: '#4edea3'
  on-secondary-fixed: '#002113'
  on-secondary-fixed-variant: '#005236'
  tertiary-fixed: '#c4e7ff'
  tertiary-fixed-dim: '#7bd0ff'
  on-tertiary-fixed: '#001e2c'
  on-tertiary-fixed-variant: '#004c69'
  background: '#0f131c'
  on-background: '#dfe2ee'
  surface-variant: '#31353e'
typography:
  display-hero:
    fontFamily: Space Grotesk
    fontSize: 56px
    fontWeight: '700'
    lineHeight: 60px
    letterSpacing: -0.03em
  display-hero-mobile:
    fontFamily: Space Grotesk
    fontSize: 40px
    fontWeight: '700'
    lineHeight: 44px
    letterSpacing: -0.02em
  headline-xl:
    fontFamily: Space Grotesk
    fontSize: 36px
    fontWeight: '700'
    lineHeight: 42px
    letterSpacing: -0.02em
  headline-xl-mobile:
    fontFamily: Space Grotesk
    fontSize: 28px
    fontWeight: '700'
    lineHeight: 34px
    letterSpacing: -0.01em
  headline-lg:
    fontFamily: Space Grotesk
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 30px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Space Grotesk
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 26px
  body-lg:
    fontFamily: Hanken Grotesk
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 28px
  body-md:
    fontFamily: Hanken Grotesk
    fontSize: 15px
    fontWeight: '400'
    lineHeight: 22px
  body-sm:
    fontFamily: Hanken Grotesk
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 18px
  label-data-lg:
    fontFamily: Space Grotesk
    fontSize: 22px
    fontWeight: '700'
    lineHeight: 24px
    letterSpacing: 0.02em
  label-caps:
    fontFamily: Space Grotesk
    fontSize: 11px
    fontWeight: '600'
    lineHeight: 14px
    letterSpacing: 0.12em
  label-ui:
    fontFamily: Hanken Grotesk
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 18px
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  gutter: 1rem
  gutter-desktop: 1.5rem
  margin: 1rem
  margin-tablet: 2rem
  margin-desktop: 3rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2.5rem
---

## Brand & Style

This design system expresses relentless drive, precision, and high-performance discipline. Designed for elite athletes, strength coaches, and dedicated lifters, it eliminates ornamental distractions in favor of brutal clarity and kinetic focus.

The aesthetic fuses **Precision Technical Minimalism** with **High-Contrast Athletic Energy**:
- **Deep Obsidian Immersion:** A pitch-black to slate canvas (#0B0F17) mimics high-performance gym hardware, HUD metrics, and late-night iron sessions.
- **Electric Volt Velocity:** Pure energetic neon strikes (#CCFF00) cut through darkness, drawing laser-like focus to progressive overload metrics, PR notifications, and immediate action triggers.
- **Technical Utility:** Clean architectural framing, razor-sharp micro-borders, and dense, highly readable typography inspire confidence and mechanical reliability under physical fatigue.

## Colors

The color system relies on extreme dynamic contrast tailored specifically for low-light, high-intensity training environments:

- **Primary (`#CCFF00` - Electric Volt):** The kinetic ignition color. Reserved for active timers, record milestones, primary execution buttons, and target trajectory points. Use sparingly to preserve visceral visual punch.
- **Secondary (`#10B981` - Emerald Volt):** Denotes completed sets, locked progressions, recovery states, and positive performance pacing.
- **Tertiary (`#38BDF8` - Cyan Velocity):** Reserved for technical telemetry, velocity metrics, cadence charts, and heart-rate monitoring zones.
- **Neutral Surface Ecosystem (`#0B0F17` base):**
  - Background Base: `#0B0F17` (Deep Obsidian)
  - Surface Tier 1 (Cards, Modules): `#111726`
  - Surface Tier 2 (Elevated Sheets, Drawers): `#172033`
  - Surface Borders: `rgba(255, 255, 255, 0.08)` and active borders with `rgba(204, 255, 0, 0.35)`
  - Text Primary: `#F8FAFC` (Pure Titanium Off-White)
  - Text Secondary: `#94A3B8` (Cool Steel Slate)
  - Text Muted: `#475569` (Dark Iron)

## Typography

The type system blends the cold-engineered, geometric power of **Space Grotesk** with the human-calibrated legibility of **Hanken Grotesk**.

- **Display & Numerical HUD Elements:** Set in **Space Grotesk**. Weight sets, countdown clocks, reps, and RPE readings are styled with prominent tabular scaling and compact letter spacing for instant recognition while moving.
- **Micro Labels & Metric Indicators:** `label-caps` must always be rendered uppercase with extended tracking (`0.12em`) to function like high-visibility equipment markings.
- **Narrative & Instructions:** Set in **Hanken Grotesk** to maximize comfort when reviewing coach notes, exercise technique breakdowns, and injury tracking logs.

## Layout & Spacing

A compact, disciplined grid structure engineered to prioritize thumb reach and quick interaction during rigorous movement.

- **Mobile (Phone):** Fluid 4-column layout. 16px (`1rem`) outer margins and 16px gutters maximize active screen real estate for barbell logging tables and telemetry meters.
- **Tablet:** 8-column layout. 32px (`2rem`) margins with responsive side drawer for set rest timers and workout queues.
- **Desktop / Dashboard:** 12-column fixed-max layout (`1280px` max canvas width, centered) with 48px margins and 24px gutters.
- **Rhythm & Touch Clearance:** A 4px base increment drives all spacing. Critical workout actions (Log Set, Stop Timer) must observe minimum tap targets of 48px to accommodate shaking hands and sweat contact.

## Elevation & Depth

Visual hierarchy is maintained through disciplined tonal layering and high-contrast ambient glow instead of heavy blur shadows:

- **Surface Tiers:**
  - `Base`: `#0B0F17` (Canvas root)
  - `Level 1`: `#111726` with hairline border `rgba(255, 255, 255, 0.08)`
  - `Level 2`: `#172033` with hairline border `rgba(255, 255, 255, 0.12)`
  - `Active/Focused`: `#172033` paired with `1px solid rgba(204, 255, 0, 0.6)` and an outer glow `0 0 24px rgba(204, 255, 0, 0.12)`.
- **Ghost Borders:** Cards, inputs, and list rows maintain structural legibility against the obsidian background using crisp 1px borders at low opacity, keeping surfaces flat yet distinct.

## Shapes

The geometric framework favors controlled, athletic chamfers:

- **Base Radius:** `0.25rem` (4px). Provides a solid, mechanical feel to data boxes, inputs, and log rows.
- **Card & Container Radius (`rounded-lg`):** `0.5rem` (8px). Softens larger containment structures without diluting the aggressive, technical edge.
- **Pill Radius (`rounded-full`):** Exclusively utilized for athletic state chips, workout phase indicators (Warmup, Working Set, Dropset), and floating quick-record FABs.

## Components

### Buttons
- **Primary Kinetic:** Background `#CCFF00`, text `#0B0F17` (heavy weight), border none. Hover/Press shifts to `#B8E600` with an electric volt perimeter aura.
- **Secondary Armor:** Background `transparent`, border `1px solid rgba(255, 255, 255, 0.18)`, text `#F8FAFC`. Active states glow emerald `#10B981`.
- **Destructive/Discard:** Minimalist dark zinc with `#EF4444` textual cue.

### Athletic Chips & Tags
- **Metric Chips:** Pill-shaped with semi-translucent dark slate fill (`rgba(17, 23, 38, 0.8)`), 1px border matching metric context (Volt for RPE 9-10, Emerald for Target Achieved, Sky Blue for Tempo).
- **Interactive Exercise Filters:** Uppercase `label-caps` in technical monoline framing. Selected state converts to solid `#CCFF00` text with dark volt-tinted background.

### Cards & Workout Blocks
- Surface background `#111726` bounded by 1px subtle outline `rgba(255, 255, 255, 0.08)`.
- Header areas integrate high-contrast Space Grotesk labels with right-aligned mini stat telemetry.
- Active exercise card features an illuminated left border indicator (3px `#CCFF00`).

### Form Controls & Numeric Inputs
- **Numeric Stepper Inputs (Weight/Reps):** Engineered for rapid adjustments. Large Space Grotesk characters centered inside `#0B0F17` input cavities with flanking high-tactile `+` and `-` increments.
- **Checkboxes (Set Completion):** Square with 4px border radius. Unchecked state is framed with `rgba(255, 255, 255, 0.25)`. Checked state transitions immediately to `#10B981` with an off-black check glyph.

### List Rows & Telemetry Tables
- Striped, minimal divider structure using `1px solid rgba(255, 255, 255, 0.04)`.
- Explicit numerical alignment with tabular spacing to track historical progression and rep cadence effortlessly.

### Specialty: Set Rest HUD
- Persistent docking bar pinned to viewport bottom with high-contrast electric countdown progress ring and tactile +30s increment triggers.