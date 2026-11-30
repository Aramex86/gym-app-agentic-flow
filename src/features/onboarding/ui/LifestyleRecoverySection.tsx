/* src/features/onboarding/ui/LifestyleRecoverySection.tsx — FSAA features layer (onboarding UI).
   Section 05: three config-driven SegmentedControls (sleep / activity / stress). */

import type { ReactElement } from 'react';
import { SectionHeading } from '@shared/ui/molecules/SectionHeading';
import { SegmentedControl } from '@shared/ui/molecules/SegmentedControl';
import { LIFESTYLE_ROWS } from '../config/onboardingOptions';
import type { Lifestyle } from '@entities/onboarding';

export interface LifestyleRecoverySectionProps {
  value: Lifestyle;
  onChange: <K extends keyof Lifestyle>(key: K, value: Lifestyle[K]) => void;
}

/**
 * WHY: each row narrows its own option-id union before calling onChange — a
 * single generic `onChange(row.id, v)` would widen v back to `string` under
 * these discriminated tuples.
 */
export function LifestyleRecoverySection(
  props: LifestyleRecoverySectionProps,
): ReactElement {
  const { value, onChange } = props;
  return (
    <section className="onb-section">
      <SectionHeading index="05" label="Lifestyle & Recovery Profile" />
      <div className="onb-lifestyle-rows">
        {LIFESTYLE_ROWS.map((row) => {
          if (row.id === 'sleep') {
            return (
              <SegmentedControl
                key={row.id}
                label={row.label}
                meta={row.meta}
                options={row.options}
                value={value.sleep}
                onChange={(next) => onChange('sleep', next)}
              />
            );
          }
          if (row.id === 'dailyActivity') {
            return (
              <SegmentedControl
                key={row.id}
                label={row.label}
                meta={row.meta}
                options={row.options}
                value={value.dailyActivity}
                onChange={(next) => onChange('dailyActivity', next)}
              />
            );
          }
          return (
            <SegmentedControl
              key={row.id}
              label={row.label}
              meta={row.meta}
              options={row.options}
              value={value.stress}
              onChange={(next) => onChange('stress', next)}
            />
          );
        })}
      </div>
    </section>
  );
}
