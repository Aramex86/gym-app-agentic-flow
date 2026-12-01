import { Navigate, Route, Routes } from 'react-router-dom';
import { OnboardingPage } from './OnboardingPage';
import { PlanPage } from './PlanPage';

/* src/pages — FSAA pages layer (react-router).
   Route compositions stay thin; business logic stays in features.
   The app boots into onboarding; unknown routes fall back to it. */

export function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/onboarding" replace />} />
      <Route path="/onboarding" element={<OnboardingPage />} />
      <Route path="/plan" element={<PlanPage />} />
      <Route path="*" element={<Navigate to="/onboarding" replace />} />
    </Routes>
  );
}
