/* src/features/onboarding/__tests__/onboarding-config.test.ts — FSAA features layer tests.
   Spec: plan S6 config checks — option coverage per entity union, hardware
   card shape, lifestyle rows and defaults. */

import { describe, expect, it } from 'vitest';
import type {
  DailyActivity,
  ExperienceTier,
  OrthopedicLimitation,
  SleepBand,
  StressLevel,
  TrainingGoal,
} from '@entities/onboarding';
import {
  EXPERIENCE_OPTIONS,
  GOAL_OPTIONS,
  HARDWARE_CARDS,
  LIMITATION_OPTIONS,
  LIFESTYLE_ROWS,
} from '../config/onboardingOptions';

/** Record keyed by the full union — TS makes any missing member a type error. */
const ALL_GOALS: Record<TrainingGoal, true> = {
  strength: true,
  hypertrophy: true,
  endurance: true,
  'fat-loss': true,
  mobility: true,
};
const ALL_TIERS: Record<ExperienceTier, true> = {
  novice: true,
  intermediate: true,
  advanced: true,
};
const ALL_LIMITATIONS: Record<OrthopedicLimitation, true> = {
  knee: true,
  'lower-back': true,
  shoulder: true,
  wrist: true,
  custom: true,
};

function idsOf(record: Record<string, true>): string[] {
  return Object.keys(record);
}

describe('features/onboarding/config — GOAL_OPTIONS', () => {
  it('covers every TrainingGoal exactly once', () => {
    const ids = GOAL_OPTIONS.map((option) => option.id);
    expect([...ids].sort()).toEqual([...idsOf(ALL_GOALS)].sort());
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('features/onboarding/config — EXPERIENCE_OPTIONS', () => {
  it('covers every ExperienceTier exactly once and marks exactly one recommended', () => {
    const ids = EXPERIENCE_OPTIONS.map((option) => option.id);
    expect([...ids].sort()).toEqual([...idsOf(ALL_TIERS)].sort());
    expect(new Set(ids).size).toBe(ids.length);
    expect(EXPERIENCE_OPTIONS.filter((option) => option.recommended)).toHaveLength(1);
  });
});

describe('features/onboarding/config — LIMITATION_OPTIONS', () => {
  it('covers every OrthopedicLimitation exactly once', () => {
    const ids = LIMITATION_OPTIONS.map((option) => option.id);
    expect([...ids].sort()).toEqual([...idsOf(ALL_LIMITATIONS)].sort());
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('features/onboarding/config — HARDWARE_CARDS', () => {
  it('has exactly 3 cards with non-empty method and metrics', () => {
    expect(HARDWARE_CARDS).toHaveLength(3);
    for (const card of HARDWARE_CARDS) {
      expect(card.method.trim()).not.toBe('');
      expect(card.metrics.length).toBeGreaterThan(0);
      expect(card.metrics.every((metric) => metric.trim() !== '')).toBe(true);
    }
  });
});

describe('features/onboarding/config — LIFESTYLE_ROWS', () => {
  it('has the sleep / dailyActivity / stress rows with each default covered', () => {
    expect(LIFESTYLE_ROWS.map((row) => row.id)).toEqual([
      'sleep',
      'dailyActivity',
      'stress',
    ]);
    const sleepRow = LIFESTYLE_ROWS.find((row) => row.id === 'sleep');
    const activityRow = LIFESTYLE_ROWS.find((row) => row.id === 'dailyActivity');
    const stressRow = LIFESTYLE_ROWS.find((row) => row.id === 'stress');
    expect(
      sleepRow?.options.some((option) => option.id === ('7-8h' satisfies SleepBand)),
    ).toBe(true);
    expect(
      activityRow?.options.some(
        (option) => option.id === ('moderate' satisfies DailyActivity),
      ),
    ).toBe(true);
    expect(
      stressRow?.options.some((option) => option.id === ('low' satisfies StressLevel)),
    ).toBe(true);
  });
});
