/* src/features/onboarding/ui/ReadinessBar.tsx — FSAA features layer (onboarding UI).
   Shield glyph + readiness sentence + status pill. Two states from config:
   ready ('Ready to build', volt) / not-ready ('Incomplete', neutral). */

import type { ReactElement } from 'react';
import { Icon } from '@shared/ui/atoms/Icon';
import { StatusPill } from '@shared/ui/atoms/StatusPill';

export interface ReadinessBarProps {
  ready: boolean;
  message: string;
  statusLabel: string;
}

/** Readiness strip above the CTA; copy is fed by PrimaryActions from READINESS_COPY. */
export function ReadinessBar(props: ReadinessBarProps): ReactElement {
  const { ready, message, statusLabel } = props;
  return (
    // WHY: review P2.3 / readiness-bar.md - the bar has a single styling;
    // ready vs not-ready is shown only by the StatusPill tone below.
    <div className="onb-readiness">
      <span className="onb-readiness-lead">
        <Icon name="shield" size={18} />
        <span>{message}</span>
      </span>
      <StatusPill tone={ready ? 'volt' : 'neutral'}>{statusLabel}</StatusPill>
    </div>
  );
}
