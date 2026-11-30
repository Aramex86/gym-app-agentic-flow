/* src/features/onboarding/index.ts — FSAA features layer public API.
   Pages may import ONLY this file (plus @shared). Re-exports the screen,
   the /plan summary and the entity store under feature-owned names so pages
   do not reach into @entities directly. */

export { OnboardingScreen } from './ui/OnboardingScreen';
export type { OnboardingScreenProps } from './ui/OnboardingScreen';
export { OnboardingDraftSummary } from './ui/DraftSummary';
export {
  saveDraft as saveOnboardingDraft,
  getStoredDraft as getOnboardingDraft,
} from '@entities/onboarding';
