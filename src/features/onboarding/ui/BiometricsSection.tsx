/* src/features/onboarding/ui/BiometricsSection.tsx — FSAA features layer (onboarding UI).
   Section 03: three editable StatTiles + inline rationale. Error text comes
   from the entity's validation issues (single source), not from the tiles. */

import type { ReactElement } from 'react';
import { SectionHeading } from '@shared/ui/molecules/SectionHeading';
import { StatTile } from '@shared/ui/molecules/StatTile';
import { InlineNote } from '@shared/ui/atoms/InlineNote';
import {
  BIOMETRIC_RANGES,
  getValidationIssues,
  isValidBiometric,
} from '@entities/onboarding';
import type { Biometrics, ValidationField } from '@entities/onboarding';

export interface BiometricsSectionProps {
  biometrics: Biometrics;
  onChange: (key: keyof Biometrics, value: number | null) => void;
}

/** Number inputs for age/height/weight; ranges live in BIOMETRIC_RANGES so the UI never owns them. */
export function BiometricsSection(
  props: BiometricsSectionProps,
): ReactElement {
  const { biometrics, onChange } = props;

  // Validation lives in the entity; here we only route issue text per tile.
  const issues = getValidationIssues({
    goals: ['strength'],
    experience: 'novice',
    biometrics,
    lifestyle: { sleep: '7-8h', dailyActivity: 'moderate', stress: 'low' },
    limitations: [],
    caution: '',
  });
  const errorFor = (field: ValidationField): string | undefined =>
    issues.find((issue) => issue.field === field)?.message;

  const tiles: {
    key: keyof Biometrics;
    id: string;
    label: string;
    unit: string;
    step: number;
    inputMode: 'numeric' | 'decimal';
  }[] = [
    {
      key: 'age',
      id: 'onb-age',
      label: 'Age',
      unit: 'yrs',
      step: 1,
      inputMode: 'numeric',
    },
    {
      key: 'heightCm',
      id: 'onb-height',
      label: 'Height',
      unit: 'cm',
      step: 1,
      inputMode: 'numeric',
    },
    {
      key: 'weightKg',
      id: 'onb-weight',
      label: 'Weight',
      unit: 'kg',
      step: 0.1,
      inputMode: 'decimal',
    },
  ];

  return (
    <section className="onb-section">
      <SectionHeading index="03" label="Biometrics Baseline" />
      <div className="onb-biometrics-grid">
        {tiles.map((tile) => (
          <StatTile
            key={tile.key}
            id={tile.id}
            label={tile.label}
            value={biometrics[tile.key]}
            unit={tile.unit}
            verified={isValidBiometric(tile.key, biometrics[tile.key])}
            onChange={(value) => onChange(tile.key, value)}
            min={BIOMETRIC_RANGES[tile.key].min}
            max={BIOMETRIC_RANGES[tile.key].max}
            step={tile.step}
            inputMode={tile.inputMode}
            error={errorFor(tile.key)}
          />
        ))}
      </div>
      <InlineNote icon="info">
        Required to accurately model your power-to-weight &amp; volume
        threshold.
      </InlineNote>
    </section>
  );
}
