/* src/features/onboarding/ui/HardwarePipelineSection.tsx — FSAA features layer (onboarding UI).
   Section 04: heading + "N Synced" meta + config-driven read-only card list. */

import type { ReactElement } from 'react';
import { SectionHeading } from '@shared/ui/molecules/SectionHeading';
import { StatusPill } from '@shared/ui/atoms/StatusPill';
import { HARDWARE_CARDS } from '../config/onboardingOptions';
import { HardwareCard } from './HardwareCard';
import type { HardwareCardData } from '../config/onboardingOptions';

export interface HardwarePipelineSectionProps {
  /** Defaults to HARDWARE_CARDS; overridable for storybook-style previews/tests. */
  cards?: ReadonlyArray<HardwareCardData>;
}

/** Static telemetry section; cards come from config, never draft state. */
export function HardwarePipelineSection(
  props: HardwarePipelineSectionProps = {},
): ReactElement {
  const cards = props.cards ?? HARDWARE_CARDS;
  return (
    <section className="onb-section">
      <SectionHeading
        index="04"
        label="Telemetry Hardware Pipeline"
        meta={
          <StatusPill tone="secondary" dot>
            {cards.length} Synced
          </StatusPill>
        }
      />
      <div className="onb-hw-list">
        {cards.map((card) => (
          <HardwareCard key={card.id} card={card} />
        ))}
      </div>
    </section>
  );
}
