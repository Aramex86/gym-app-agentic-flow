/* src/features/onboarding/ui/TrainingFocusSection.tsx — FSAA features layer (onboarding UI).
   Section 01: heading + selected count + 2-column goal grid. Multi-select. */

import type { ReactElement } from 'react';
import { SectionHeading } from '@shared/ui/molecules/SectionHeading';
import { SelectableCard } from '@shared/ui/molecules/SelectableCard';
import { StatusPill } from '@shared/ui/atoms/StatusPill';
import { GOAL_OPTIONS } from '../config/onboardingOptions';
import type { TrainingGoal } from '@entities/onboarding';

export interface TrainingFocusSectionProps {
  selected: TrainingGoal[];
  onToggle: (goal: TrainingGoal) => void;
}

/** Goals grid; the last tile spans both columns when the count is odd (design's 5-goal layout). */
export function TrainingFocusSection(
  props: TrainingFocusSectionProps,
): ReactElement {
  const { selected, onToggle } = props;
  return (
    <section className="onb-section">
      <SectionHeading
        index="01"
        label="Primary Training Focus"
        meta={
          <StatusPill tone="secondary">
            {selected.length} Selected
          </StatusPill>
        }
      />
      <div className="onb-goal-grid">
        {GOAL_OPTIONS.map((goal) => (
          <SelectableCard
            key={goal.id}
            layout="tile"
            title={goal.label}
            icon={goal.icon}
            selected={selected.includes(goal.id)}
            indicator="check"
            onSelect={() => onToggle(goal.id)}
          />
        ))}
      </div>
    </section>
  );
}
