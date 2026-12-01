/* src/features/onboarding/ui/OnboardingHeader.tsx — FSAA features layer (onboarding UI).
   Screen header: optional back control, "STEP 1 OF 3" eyebrow, title, avatar dot.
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
  /** Back control destination; omitted (and the button not rendered) when
     there is nowhere to go back to — e.g. a fresh visit with no stored draft. */
  onBack?: () => void;
}

/** Header for the onboarding steps; renders no back arrow without a destination. */
export function OnboardingHeader(props: OnboardingHeaderProps): ReactElement {
  const {
    step = 1,
    totalSteps = 3,
    title = 'Physical Telemetry',
    onBack,
  } = props;
  return (
    <header className="onb-header">
      {onBack ? (
        <Button variant="icon" onClick={onBack} ariaLabel="Back to plan">
          <Icon name="arrow-left" size={24} />
        </Button>
      ) : null}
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
