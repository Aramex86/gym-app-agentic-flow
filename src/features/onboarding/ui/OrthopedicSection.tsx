/* src/features/onboarding/ui/OrthopedicSection.tsx — FSAA features layer (onboarding UI).
   Section 06: joint chips (multi-select) + free-text caution field. */

import type { ReactElement } from 'react';
import { SectionHeading } from '@shared/ui/molecules/SectionHeading';
import { StatusPill } from '@shared/ui/atoms/StatusPill';
import { Chip } from '@shared/ui/atoms/Chip';
import { LIMITATION_OPTIONS } from '../config/onboardingOptions';
import { ConstraintField } from './ConstraintField';
import type { OrthopedicLimitation } from '@entities/onboarding';

export interface OrthopedicSectionProps {
  selected: OrthopedicLimitation[];
  onToggle: (limitation: OrthopedicLimitation) => void;
  caution: string;
  onCautionChange: (text: string) => void;
}

/** Optional section; the flagged meta only appears once something is flagged (design). */
export function OrthopedicSection(
  props: OrthopedicSectionProps,
): ReactElement {
  const { selected, onToggle, caution, onCautionChange } = props;
  return (
    <section className="onb-section">
      <SectionHeading
        index="06"
        label="Orthopedic Limitations (Optional)"
        meta={
          selected.length > 0 ? (
            <StatusPill>{selected.length} Flagged</StatusPill>
          ) : undefined
        }
      />
      <div className="onb-chip-row">
        {LIMITATION_OPTIONS.map((option) => (
          <Chip
            key={option.id}
            label={option.label}
            selected={selected.includes(option.id)}
            icon={option.id === 'custom' ? 'plus' : undefined}
            onToggle={() => onToggle(option.id)}
          />
        ))}
      </div>
      <ConstraintField
        value={caution}
        onChange={onCautionChange}
        footerLabel="Protection engine active"
      />
    </section>
  );
}
