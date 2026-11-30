/* src/features/onboarding/ui/ExperienceSection.tsx — FSAA features layer (onboarding UI).
   Section 02: heading + stacked single-select experience rows. */

import type { ReactElement } from 'react';
import { SectionHeading } from '@shared/ui/molecules/SectionHeading';
import { SelectableCard } from '@shared/ui/molecules/SelectableCard';
import { StatusPill } from '@shared/ui/atoms/StatusPill';
import { EXPERIENCE_OPTIONS } from '../config/onboardingOptions';
import type { ExperienceTier } from '@entities/onboarding';

export interface ExperienceSectionProps {
  value: ExperienceTier | null;
  onChange: (tier: ExperienceTier) => void;
}

/** Single-select via a radiogroup of row cards; 'Recommended' is display copy from config. */
export function ExperienceSection(
  props: ExperienceSectionProps,
): ReactElement {
  const { value, onChange } = props;
  return (
    <section className="onb-section">
      <SectionHeading index="02" label="Training Experience" />
      <div className="onb-experience-rows" role="radiogroup" aria-label="Training experience">
        {EXPERIENCE_OPTIONS.map((option) => (
          <SelectableCard
            key={option.id}
            layout="row"
            title={option.title}
            description={option.description}
            selected={value === option.id}
            indicator="radio"
            accentRail
            badge={
              option.recommended ? (
                <StatusPill tone="volt">Recommended</StatusPill>
              ) : undefined
            }
            onSelect={() => onChange(option.id)}
          />
        ))}
      </div>
    </section>
  );
}
