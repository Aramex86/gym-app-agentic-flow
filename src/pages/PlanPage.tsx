/* src/pages/PlanPage.tsx — FSAA pages layer.
   Thin route for /plan: reads the stored onboarding draft (in-memory) and
   renders the feature summary, or an empty state with a link back to
   onboarding. No fake workout data. */

import { Link } from 'react-router-dom';
import {
  OnboardingDraftSummary,
  getOnboardingDraft,
} from '@features/onboarding';

/* Thin page composition: import -> render. */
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
