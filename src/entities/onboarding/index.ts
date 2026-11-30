/* src/entities/onboarding — FSAA entities layer public API.
   Re-exports the draft model, constants, pure transformations and the
   in-memory store. Entities must re-export (not re-implement) so consumers
   stay decoupled from internal file layout. */

export {
  BIOMETRIC_RANGES,
  MAX_CAUTION_LENGTH,
} from './types';
export type {
  Biometrics,
  DailyActivity,
  ExperienceTier,
  Lifestyle,
  OnboardingDraft,
  OrthopedicLimitation,
  SleepBand,
  StressLevel,
  TrainingGoal,
  ValidationField,
  ValidationIssue,
} from './types';

export {
  createDefaultDraft,
  getValidationIssues,
  isReady,
  isValidBiometric,
  setBiometric,
  setCaution,
  setExperience,
  setLifestyle,
  toggleGoal,
  toggleLimitation,
} from './slice';

export { clearStoredDraft, getStoredDraft, saveDraft } from './api';
