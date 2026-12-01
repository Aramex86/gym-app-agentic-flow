/* src/pages/OnboardingPage.tsx — FSAA pages layer.
   Thin route for /onboarding: delegates rendering to the feature and wires
   the draft hand-off (store in the entity, navigate to /plan). */

import { useNavigate } from 'react-router-dom';
import {
  OnboardingScreen,
  getOnboardingDraft,
  saveOnboardingDraft,
} from '@features/onboarding';

export function OnboardingPage() {
  const navigate = useNavigate();
  // WHY: the template home is gone; "back" only has a destination when the
  // user arrived here from /plan ("Edit baseline") and a draft exists.
  const onBack = getOnboardingDraft() ? () => navigate('/plan') : undefined;
  return (
    <OnboardingScreen
      onBack={onBack}
      onGenerated={(draft) => {
        saveOnboardingDraft(draft);
        navigate('/plan');
      }}
    />
  );
}
