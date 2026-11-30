/* src/pages/OnboardingPage.tsx — FSAA pages layer.
   Thin route for /onboarding: delegates rendering to the feature and wires
   the draft hand-off (store in the entity, navigate to /plan). No feature
   internals are imported — only the public API. */

import { useNavigate } from 'react-router-dom';
import {
  OnboardingScreen,
  saveOnboardingDraft,
} from '@features/onboarding';

/* Thin page composition: import -> render. */
export function OnboardingPage() {
  const navigate = useNavigate();
  return (
    <OnboardingScreen
      onBack={() => navigate('/')}
      onGenerated={(draft) => {
        saveOnboardingDraft(draft);
        navigate('/plan');
      }}
    />
  );
}
