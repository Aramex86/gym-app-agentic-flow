/* src/features/onboarding/ui/HardwareCard.tsx — FSAA features layer (onboarding UI).
   One telemetry pipeline card, read-only by construction: icon tile, title,
   status pill, method line, metrics and description. No inputs/handlers. */

import type { ReactElement } from 'react';
import { IconTile } from '@shared/ui/atoms/IconTile';
import { StatusPill } from '@shared/ui/atoms/StatusPill';
import type { HardwareCardData } from '../config/onboardingOptions';

export interface HardwareCardProps {
  card: HardwareCardData;
}

/** Display card for a telemetry device; it must never affect the draft (task law). */
export function HardwareCard(props: HardwareCardProps): ReactElement {
  const { card } = props;
  return (
    <article className="onb-hw-card">
      <IconTile name={card.icon} />
      <div className="onb-hw-body">
        <div className="onb-hw-top">
          <span className="onb-hw-title">{card.title}</span>
          <StatusPill tone={card.statusTone}>{card.statusLabel}</StatusPill>
        </div>
        <span className="onb-hw-method">{card.method}</span>
        {card.metrics.length > 0 ? (
          <span className="onb-hw-metrics">{card.metrics.join(' · ')}</span>
        ) : null}
        <p className="onb-hw-description">{card.description}</p>
      </div>
    </article>
  );
}
