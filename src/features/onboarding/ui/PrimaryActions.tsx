/* src/features/onboarding/ui/PrimaryActions.tsx — FSAA features layer (onboarding UI).
   Readiness bar + primary CTA + engine-version caption. Message/status copy
   is selected here from READINESS_COPY so sections stay dumb. */

import type { ReactElement } from 'react';
import { Button } from '@shared/ui/atoms/Button';
import { Icon } from '@shared/ui/atoms/Icon';
import { READINESS_COPY } from '../config/onboardingOptions';
import { ReadinessBar } from './ReadinessBar';

export interface PrimaryActionsProps {
  ready: boolean;
  onGenerate: () => void;
  caption?: string;
}

/** Bottom action block; the CTA's disabled state is driven by `ready` (gates goals + experience + biometrics). */
export function PrimaryActions(props: PrimaryActionsProps): ReactElement {
  const { ready, onGenerate, caption = READINESS_COPY.engineCaption } = props;
  return (
    <div className="onb-actions">
      <ReadinessBar
        ready={ready}
        message={ready ? READINESS_COPY.readyMessage : READINESS_COPY.notReadyMessage}
        statusLabel={ready ? READINESS_COPY.readyStatus : READINESS_COPY.notReadyStatus}
      />
      <Button
        variant="primary"
        onClick={onGenerate}
        disabled={!ready}
      >
        Generate my plan
        <Icon name="bolt" size={22} />
      </Button>
      <p className="onb-actions-caption">{caption}</p>
    </div>
  );
}
