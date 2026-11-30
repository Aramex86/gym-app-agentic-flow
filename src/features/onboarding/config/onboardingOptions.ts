/* src/features/onboarding/config/onboardingOptions.ts — FSAA features layer (config).
   Plain display data for the onboarding scenario: option rows, hardware
   copy, readiness strings. No behaviour — the draft state and its rules live
   in @entities/onboarding; selecting/sending data lives here as data only. */

import type {
  DailyActivity,
  ExperienceTier,
  OrthopedicLimitation,
  SleepBand,
  StressLevel,
  TrainingGoal,
} from '@entities/onboarding';
import type { IconName } from '@shared/ui/atoms/Icon';
import type { StatusPillTone } from '@shared/ui/atoms/StatusPill';

/** One tile per TrainingGoal member — see the S6 test that enforces 1:1. */
export const GOAL_OPTIONS: ReadonlyArray<{
  id: TrainingGoal;
  label: string;
  icon: IconName;
}> = [
  { id: 'strength', label: 'Strength', icon: 'dumbbell' },
  { id: 'hypertrophy', label: 'Hypertrophy', icon: 'bolt' },
  { id: 'endurance', label: 'Endurance', icon: 'activity' },
  { id: 'fat-loss', label: 'Fat loss', icon: 'flame' },
  { id: 'mobility', label: 'Mobility & Core Health', icon: 'mobility' },
] as const;

/** One row per ExperienceTier member; exactly one may be `recommended` (S6 test). */
export const EXPERIENCE_OPTIONS: ReadonlyArray<{
  id: ExperienceTier;
  title: string;
  description: string;
  recommended: boolean;
}> = [
  {
    id: 'novice',
    title: 'Novice',
    description: '< 1 year of structured lifting',
    recommended: false,
  },
  {
    id: 'intermediate',
    title: 'Intermediate',
    description: '1–3 years disciplined barbell/machine loading',
    recommended: true,
  },
  {
    id: 'advanced',
    title: 'Advanced',
    description: '3+ years high-volume RPE autoregulation',
    recommended: false,
  },
] as const;

export interface HardwareCardData {
  id: string;
  icon: IconName;
  title: string;
  statusLabel: string; // 'Live sets' | 'Passive' | 'Manual'
  statusTone: StatusPillTone;
  method: string; // 'Bluetooth LE · Live during sets'
  metrics: string[]; // ['Heart rate', 'Recovery metrics']
  description: string;
}

/**
 * WHY: hardware is display-only in this task — no input ever mutates the
 * draft from it — so it is feature CONFIG, not draft state in the entity.
 */
export const HARDWARE_CARDS: ReadonlyArray<HardwareCardData> = [
  {
    id: 'heart-rate-strap',
    icon: 'heart',
    title: 'Heart-rate strap',
    statusLabel: 'Live sets',
    statusTone: 'secondary',
    method: 'Bluetooth LE · Live during sets',
    metrics: ['Heart rate', 'Recovery metrics'],
    description: 'Tracks heart rate and recovery metrics in real-time.',
  },
  {
    id: 'smart-watch',
    icon: 'watch',
    title: 'Smart watch',
    statusLabel: 'Passive',
    statusTone: 'tertiary',
    method: 'Health Sync · Post-session',
    metrics: ['Steps', 'Sleep quality', 'Resting HR'],
    description: 'Tracks daily steps, sleep quality, and resting HR.',
  },
  {
    id: 'phone-logger',
    icon: 'phone',
    title: 'Phone logger',
    statusLabel: 'Manual',
    statusTone: 'neutral',
    method: 'Manual Entry',
    metrics: ['Sets', 'Reps', 'RPE'],
    description: 'Tracks sets, reps, RPE, and load progression.',
  },
] as const;

/** One row per Lifestyle key — the S6 test pins ids and default coverage. */
export type LifestyleRow =
  | {
      id: 'sleep';
      label: string;
      meta: string;
      options: ReadonlyArray<{ id: SleepBand; label: string }>;
    }
  | {
      id: 'dailyActivity';
      label: string;
      meta: string;
      options: ReadonlyArray<{ id: DailyActivity; label: string }>;
    }
  | {
      id: 'stress';
      label: string;
      meta: string;
      options: ReadonlyArray<{ id: StressLevel; label: string }>;
    };

export const LIFESTYLE_ROWS: ReadonlyArray<LifestyleRow> = [
  {
    id: 'sleep',
    label: 'Average Nightly Sleep',
    meta: 'Optimal',
    options: [
      { id: 'under-6', label: '< 6 h' },
      { id: '6-7h', label: '6-7 h' },
      { id: '7-8h', label: '7-8 h' },
      { id: 'over-8', label: '8+ h' },
    ],
  },
  {
    id: 'dailyActivity',
    label: 'Non-Exercise Daily Activity',
    meta: '6k - 10k steps',
    options: [
      { id: 'sedentary', label: 'Sedentary' },
      { id: 'light', label: 'Light' },
      { id: 'moderate', label: 'Moderate' },
      { id: 'high', label: 'High' },
    ],
  },
  {
    id: 'stress',
    label: 'Allostatic Stress Load',
    meta: 'High Adaptation Capacity',
    options: [
      { id: 'low', label: 'Low' },
      { id: 'moderate', label: 'Moderate' },
      { id: 'high', label: 'High' },
    ],
  },
] as const;

/** One chip per OrthopedicLimitation member ('Custom' renders the 'plus' icon in the UI). */
export const LIMITATION_OPTIONS: ReadonlyArray<{
  id: OrthopedicLimitation;
  label: string;
}> = [
  { id: 'knee', label: 'Knee' },
  { id: 'lower-back', label: 'Lower back' },
  { id: 'shoulder', label: 'Shoulder' },
  { id: 'wrist', label: 'Wrist' },
  { id: 'custom', label: 'Custom' },
] as const;

/** Copy for the readiness strip / CTA area, keyed by readiness state. */
export const READINESS_COPY = {
  readyMessage: 'All critical inputs calibrated',
  notReadyMessage: 'Add a goal, an experience tier and valid biometrics',
  readyStatus: 'Ready to build',
  notReadyStatus: 'Incomplete',
  engineCaption: 'Periodization engine · v4.2 neural autoregulation',
} as const;
