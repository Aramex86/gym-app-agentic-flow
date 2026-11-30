/* src/entities/onboarding/slice.ts — FSAA entities layer.
   Pure draft transformations + validation selectors. Every function is
   immutable: it returns a NEW draft and never mutates its argument, so the
   feature can feed results straight into React state. */

import {
  BIOMETRIC_RANGES,
  MAX_CAUTION_LENGTH,
} from './types';
import type {
  Biometrics,
  ExperienceTier,
  Lifestyle,
  OnboardingDraft,
  OrthopedicLimitation,
  TrainingGoal,
  ValidationIssue,
} from './types';

/** Fresh draft matching the task's required defaults (CTA starts disabled). */
export function createDefaultDraft(): OnboardingDraft {
  return {
    goals: [],
    experience: null,
    biometrics: { age: null, heightCm: null, weightKg: null },
    lifestyle: { sleep: '7-8h', dailyActivity: 'moderate', stress: 'low' },
    limitations: [],
    caution: '',
  };
}

/** Add `goal` (order-preserving) or remove it if already present. */
export function toggleGoal(
  draft: OnboardingDraft,
  goal: TrainingGoal,
): OnboardingDraft {
  const has = draft.goals.includes(goal);
  return {
    ...draft,
    goals: has
      ? draft.goals.filter((g) => g !== goal)
      : [...draft.goals, goal],
  };
}

/** Set the experience tier (single-select; overwrite is intentional). */
export function setExperience(
  draft: OnboardingDraft,
  tier: ExperienceTier,
): OnboardingDraft {
  return { ...draft, experience: tier };
}

/** Set one biometric to a number or clear it with `null`. Validation is NOT applied here — the parent decides via `isValidBiometric` / `getValidationIssues`. */
export function setBiometric(
  draft: OnboardingDraft,
  key: keyof Biometrics,
  value: number | null,
): OnboardingDraft {
  return { ...draft, biometrics: { ...draft.biometrics, [key]: value } };
}

/** Set one lifestyle field (typed generically so calls stay key-specific). */
export function setLifestyle<K extends keyof Lifestyle>(
  draft: OnboardingDraft,
  key: K,
  value: Lifestyle[K],
): OnboardingDraft {
  return { ...draft, lifestyle: { ...draft.lifestyle, [key]: value } };
}

/** Add `limitation` (order-preserving) or remove it if already present. */
export function toggleLimitation(
  draft: OnboardingDraft,
  limitation: OrthopedicLimitation,
): OnboardingDraft {
  const has = draft.limitations.includes(limitation);
  return {
    ...draft,
    limitations: has
      ? draft.limitations.filter((l) => l !== limitation)
      : [...draft.limitations, limitation],
  };
}

/** Store caution text clamped to MAX_CAUTION_LENGTH (the textarea mirrors the cap with maxLength). */
export function setCaution(draft: OnboardingDraft, text: string): OnboardingDraft {
  return { ...draft, caution: text.slice(0, MAX_CAUTION_LENGTH) };
}

/**
 * True when `value` is a finite number inside the inclusive range for `key`.
 * WHY: age and height must be integers because the UI uses step=1 number
 * spinners for them; weight uses step=0.1 and therefore accepts decimals.
 * Rejects `null`, NaN and ±Infinity (none of them are usable baselines).
 */
export function isValidBiometric(
  key: keyof Biometrics,
  value: number | null,
): boolean {
  if (value === null || !Number.isFinite(value)) return false;
  const { min, max } = BIOMETRIC_RANGES[key];
  if (value < min || value > max) return false;
  return key === 'weightKg' ? true : Number.isInteger(value);
}

/** Every problem that currently blocks or annotates the draft. Lifestyle and limitations are deliberately never reported (task: optional). */
export function getValidationIssues(draft: OnboardingDraft): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (draft.goals.length === 0) {
    issues.push({ field: 'goals', message: 'Select at least one training goal.' });
  }
  if (draft.experience === null) {
    issues.push({ field: 'experience', message: 'Select your training experience.' });
  }
  const biometricLabels: { key: keyof Biometrics; label: string }[] = [
    { key: 'age', label: 'age' },
    { key: 'heightCm', label: 'height' },
    { key: 'weightKg', label: 'weight' },
  ];
  for (const { key, label } of biometricLabels) {
    const value = draft.biometrics[key];
    if (!isValidBiometric(key, value)) {
      const { min, max } = BIOMETRIC_RANGES[key];
      issues.push({
        field: key,
        message: `Enter a valid ${label} between ${min} and ${max}.`,
      });
    }
  }
  if (draft.caution.length > MAX_CAUTION_LENGTH) {
    issues.push({
      field: 'caution',
      message: `Caution must be ${MAX_CAUTION_LENGTH} characters or fewer.`,
    });
  }
  return issues;
}

/**
 * Gate for the primary CTA: at least one goal, one experience tier and all
 * three valid biometrics. WHY: caution is deliberately NOT gated here (and
 * `setCaution` clamps anyway) — the task names only goals, experience and
 * biometrics as CTA requirements.
 */
export function isReady(draft: OnboardingDraft): boolean {
  return (
    draft.goals.length > 0 &&
    draft.experience !== null &&
    isValidBiometric('age', draft.biometrics.age) &&
    isValidBiometric('heightCm', draft.biometrics.heightCm) &&
    isValidBiometric('weightKg', draft.biometrics.weightKg)
  );
}
