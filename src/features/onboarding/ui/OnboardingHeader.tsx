/* src/features/onboarding/ui/OnboardingHeader.tsx — FSAA features layer (onboarding UI).
   Screen header: back control, "STEP 1 OF 3" eyebrow, title, avatar dot.
   Onboarding-scenario composition, so it stays feature-local even though the
   other steps can reuse it. Styling: `onb-header-*` classes. */

import type { ReactElement } from 'react';
import { Button } from '@shared/ui/atoms/Button';
import { Icon } from '@shared/ui/atoms/Icon';

export interface OnboardingHeaderProps {
  /** Current step, 1-based. */
  step?: number;
  totalSteps?: number;
  title?: string;
  onBack: () => void;
}

/** Header for the onboarding steps; the app shell's TopBar stays above it. */
export function OnboardingHeader(props: OnboardingHeaderProps): ReactElement {
  const {
    step = 1,
    totalSteps = 3,
    title = 'Physical Telemetry',
    onBack,
  } = props;
  return (
    <header className="onb-header">
      <Button
        variant="icon"
        onClick={onBack}
        ariaLabel="Back to home"
      >
        <Icon name="arrow-left" size={24} />
      </Button>
      <div className="onb-header-titles">
        <span className="onb-header-eyebrow">
          Step {step} of {totalSteps}
        </span>
        <h1 className="onb-header-title">{title}</h1>
      </div>
      <span className="onb-header-avatar" aria-hidden>
        <Icon name="mobility" size={18} />
      </span>
    </header>
  );
}
