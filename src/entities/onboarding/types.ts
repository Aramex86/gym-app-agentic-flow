/* src/entities/onboarding/types.ts — FSAA entities layer.
   Onboarding draft model + validation limits. Types and constants only:
   behaviour lives in slice.ts, storage in api.ts. Consumers: the onboarding
   feature (scenario state) and, later, plan-generation steps 2-3. */

/** Training goals a lifters can multi-select. Exactly one option exists per member in the onboarding feature config. */
export type TrainingGoal =
  | 'strength'
  | 'hypertrophy'
  | 'endurance'
  | 'fat-loss'
  | 'mobility';

/** Barbell-training experience tier, single-select. */
export type ExperienceTier = 'novice' | 'intermediate' | 'advanced';

/** Sleep bands for the lifestyle segmented row. */
export type SleepBand = 'under-6' | '6-7h' | '7-8h' | 'over-8';

/** Non-exercise daily activity level. */
export type DailyActivity = 'sedentary' | 'light' | 'moderate' | 'high';

/** Allostatic stress load band. */
export type StressLevel = 'low' | 'moderate' | 'high';

/** Orthopedic areas the user flags for protection. */
export type OrthopedicLimitation =
  | 'knee'
  | 'lower-back'
  | 'shoulder'
  | 'wrist'
  | 'custom';

/** Body metrics required before a plan can be generated (all three gate `isReady`). */
export interface Biometrics {
  age: number | null;
  heightCm: number | null;
  weightKg: number | null;
}

/** Defaulted lifestyle inputs — collected but NOT required by `isReady`. */
export interface Lifestyle {
  sleep: SleepBand;
  dailyActivity: DailyActivity;
  stress: StressLevel;
}

/**
 * The in-memory onboarding baseline. Kept in a module store (no persistence);
 * emitted through `onGenerated(draft)` on a valid submit.
 */
export interface OnboardingDraft {
  goals: TrainingGoal[];
  experience: ExperienceTier | null;
  biometrics: Biometrics;
  lifestyle: Lifestyle;
  limitations: OrthopedicLimitation[];
  caution: string; // max MAX_CAUTION_LENGTH
}

/** Fields that can carry a validation issue; used to route error text to the right input. */
export type ValidationField =
  | 'goals'
  | 'experience'
  | 'age'
  | 'heightCm'
  | 'weightKg'
  | 'caution';

/** One problem found in a draft; `field` selects the UI slot that shows `message`. */
export interface ValidationIssue {
  field: ValidationField;
  message: string;
}

/** Free-text caution cap. The textarea also enforces it via maxLength; this constant is the single source. */
export const MAX_CAUTION_LENGTH = 280;

/**
 * Inclusive biometric validation ranges. Chosen convention (not specified by
 * the task/design): age 13-100 integer years, height 120-230 integer cm,
 * weight 35-300 kg with one decimal. Change here, not in the UI.
 */
export const BIOMETRIC_RANGES = {
  age: { min: 13, max: 100 },
  heightCm: { min: 120, max: 230 },
  weightKg: { min: 35, max: 300 },
} as const;
