/* src/entities/onboarding/api.ts — FSAA entities layer.
   The task's "entity store". Data access lives here (never in feature UI):
   other layers go through @entities/onboarding. Swap for a real API without
   touching features. */

import type { OnboardingDraft } from './types';

// WHY: module-level memory IS the whole store — the task forbids a backend
// and any persistence across reloads. Client-side navigation keeps the
// module loaded (so /plan can read it); a reload drops it by requirement.
let storedDraft: OnboardingDraft | null = null;

/** Persist the draft for this session only. */
export function saveDraft(draft: OnboardingDraft): void {
  storedDraft = draft;
}

/** Read the stored draft, or `null` when nothing was stored this session. */
export function getStoredDraft(): OnboardingDraft | null {
  return storedDraft;
}

/** Drop the stored draft. Intended for test isolation, not for the UI. */
export function clearStoredDraft(): void {
  storedDraft = null;
}
