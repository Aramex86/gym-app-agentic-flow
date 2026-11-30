/* src/entities/onboarding/__tests__/onboarding.test.ts — FSAA entities layer tests.
   Spec: plan S6 — defaults, toggles (immutability + order), biometric
   boundaries, validation issues, isReady transitions, caution clamp, store. */

import { beforeEach, describe, expect, it } from 'vitest';
import {
  MAX_CAUTION_LENGTH,
  clearStoredDraft,
  createDefaultDraft,
  getStoredDraft,
  getValidationIssues,
  isReady,
  isValidBiometric,
  saveDraft,
  setBiometric,
  setCaution,
  setExperience,
  toggleGoal,
  toggleLimitation,
} from '../index';
import type { Biometrics, OnboardingDraft } from '../index';

/** Draft with every required field valid; individual tests clear fields from it. */
function readyDraft(): OnboardingDraft {
  return {
    ...createDefaultDraft(),
    goals: ['strength'],
    experience: 'intermediate',
    biometrics: { age: 28, heightCm: 182, weightKg: 84.5 },
  };
}

describe('entities/onboarding — createDefaultDraft', () => {
  it('returns the required defaults', () => {
    const draft = createDefaultDraft();
    expect(draft).toEqual({
      goals: [],
      experience: null,
      biometrics: { age: null, heightCm: null, weightKg: null },
      lifestyle: { sleep: '7-8h', dailyActivity: 'moderate', stress: 'low' },
      limitations: [],
      caution: '',
    });
  });
});

describe('entities/onboarding — toggles', () => {
  it('toggleGoal adds then removes, preserving order, without mutating the input', () => {
    const draft = createDefaultDraft();
    const added = toggleGoal(toggleGoal(draft, 'hypertrophy'), 'fat-loss');
    expect(added.goals).toEqual(['hypertrophy', 'fat-loss']);
    expect(draft.goals).toEqual([]);
    const removed = toggleGoal(added, 'hypertrophy');
    expect(removed.goals).toEqual(['fat-loss']);
  });

  it('toggleLimitation adds then removes, preserving order', () => {
    const draft = createDefaultDraft();
    const added = toggleLimitation(
      toggleLimitation(toggleLimitation(draft, 'knee'), 'wrist'),
      'custom',
    );
    expect(added.limitations).toEqual(['knee', 'wrist', 'custom']);
    expect(toggleLimitation(added, 'wrist').limitations).toEqual(['knee', 'custom']);
    expect(draft.limitations).toEqual([]);
  });
});

describe('entities/onboarding — isValidBiometric boundaries', () => {
  it('rejects values outside each inclusive range', () => {
    expect(isValidBiometric('age', 12)).toBe(false);
    expect(isValidBiometric('age', 13)).toBe(true);
    expect(isValidBiometric('age', 100)).toBe(true);
    expect(isValidBiometric('age', 101)).toBe(false);

    expect(isValidBiometric('heightCm', 119)).toBe(false);
    expect(isValidBiometric('heightCm', 120)).toBe(true);
    expect(isValidBiometric('heightCm', 230)).toBe(true);
    expect(isValidBiometric('heightCm', 231)).toBe(false);

    expect(isValidBiometric('weightKg', 34)).toBe(false);
    expect(isValidBiometric('weightKg', 35)).toBe(true);
    expect(isValidBiometric('weightKg', 300)).toBe(true);
    expect(isValidBiometric('weightKg', 301)).toBe(false);
  });

  it('rejects null, NaN and Infinity everywhere', () => {
    for (const key of ['age', 'heightCm', 'weightKg'] as const) {
      expect(isValidBiometric(key, null)).toBe(false);
      expect(isValidBiometric(key, Number.NaN)).toBe(false);
      expect(isValidBiometric(key, Number.POSITIVE_INFINITY)).toBe(false);
      expect(isValidBiometric(key, Number.NEGATIVE_INFINITY)).toBe(false);
    }
  });

  it('requires integers for age and height, allows one-decimal weight', () => {
    expect(isValidBiometric('age', 28.5)).toBe(false);
    expect(isValidBiometric('heightCm', 182.5)).toBe(false);
    expect(isValidBiometric('weightKg', 84.5)).toBe(true);
  });
});

describe('entities/onboarding — getValidationIssues', () => {
  it('reports one goal, one experience and three biometric issues on the default draft', () => {
    const issues = getValidationIssues(createDefaultDraft());
    const fields = issues.map((issue) => issue.field);
    expect(fields).toEqual(['goals', 'experience', 'age', 'heightCm', 'weightKg']);
  });

  it('reports nothing for a valid draft', () => {
    expect(getValidationIssues(readyDraft())).toEqual([]);
  });

  it('reports an over-limit caution at 281 chars but accepts 280', () => {
    const long = { ...readyDraft(), caution: 'x'.repeat(281) };
    expect(getValidationIssues(long).map((issue) => issue.field)).toEqual(['caution']);
    const exact = { ...readyDraft(), caution: 'x'.repeat(MAX_CAUTION_LENGTH) };
    expect(getValidationIssues(exact)).toEqual([]);
  });
});

describe('entities/onboarding — isReady', () => {
  it('is false on the default draft', () => {
    expect(isReady(createDefaultDraft())).toBe(false);
  });

  it('is true for goals + experience + all three valid biometrics', () => {
    expect(isReady(readyDraft())).toBe(true);
  });

  it('flips back to false when any required field is cleared in turn', () => {
    const cases: ((draft: OnboardingDraft) => OnboardingDraft)[] = [
      (d) => ({ ...d, goals: [] }),
      (d) => ({ ...d, experience: null }),
      (d) => ({ ...d, biometrics: { ...d.biometrics, age: null } }),
      (d) => ({ ...d, biometrics: { ...d.biometrics, heightCm: null } }),
      (d) => ({ ...d, biometrics: { ...d.biometrics, weightKg: null } }),
    ];
    for (const clear of cases) {
      expect(isReady(clear(readyDraft()))).toBe(false);
    }
  });

  it('ignores an over-limit caution (281-char caution stays ready)', () => {
    expect(
      isReady({ ...readyDraft(), caution: 'x'.repeat(281) }),
    ).toBe(true);
  });
});

describe('entities/onboarding — setCaution', () => {
  it('clamps an over-long string to MAX_CAUTION_LENGTH', () => {
    const clamped = setCaution(createDefaultDraft(), 'x'.repeat(400));
    expect(clamped.caution.length).toBe(MAX_CAUTION_LENGTH);
    expect(setCaution(createDefaultDraft(), 'ok').caution).toBe('ok');
  });
});

describe('entities/onboarding — setBiometric', () => {
  it('maps values per key and clears to null', () => {
    let draft = createDefaultDraft();
    draft = setBiometric(draft, 'age', 30);
    draft = setBiometric(draft, 'heightCm', 180);
    draft = setBiometric(draft, 'weightKg', 82.5);
    expect(draft.biometrics).toEqual({ age: 30, heightCm: 180, weightKg: 82.5 });
    draft = setBiometric(draft, 'age', null);
    const cleared: Biometrics = { heightCm: 180, weightKg: 82.5, age: null };
    expect(draft.biometrics).toEqual(cleared);
  });
});

describe('entities/onboarding — store', () => {
  beforeEach(() => {
    clearStoredDraft();
  });

  it('round-trips a draft and clears back to null', () => {
    expect(getStoredDraft()).toBeNull();
    const draft = readyDraft();
    saveDraft(draft);
    expect(getStoredDraft()).toEqual(draft);
    clearStoredDraft();
    expect(getStoredDraft()).toBeNull();
  });
});
