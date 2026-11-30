/* src/features/onboarding/ui/DraftSummary.tsx — FSAA features layer (onboarding UI).
   Read-only summary of the stored draft for /plan. Labels are DERIVED from
   the feature config so option copy never drifts between the form and the
   summary; no entity logic runs here. */

import type { ReactElement } from 'react';
import { isValidBiometric } from '@entities/onboarding';
import type { OnboardingDraft } from '@entities/onboarding';
import {
  EXPERIENCE_OPTIONS,
  GOAL_OPTIONS,
  LIFESTYLE_ROWS,
  LIMITATION_OPTIONS,
} from '../config/onboardingOptions';
import './onboarding.css';

export interface OnboardingDraftSummaryProps {
  draft: OnboardingDraft;
}

function labelMap(options: ReadonlyArray<{ id: string; label: string }>): Record<string, string> {
  return Object.fromEntries(options.map((option) => [option.id, option.label]));
}

const GOAL_LABELS = labelMap(GOAL_OPTIONS);
const EXPERIENCE_LABELS = labelMap(
  EXPERIENCE_OPTIONS.map((option) => ({ id: option.id, label: option.title })),
);
const LIMITATION_LABELS = labelMap(LIMITATION_OPTIONS);

function lifestyleLabel(rowId: 'sleep' | 'dailyActivity' | 'stress', valueId: string): string {
  const row = LIFESTYLE_ROWS.find((candidate) => candidate.id === rowId);
  const match = row?.options.find((option) => option.id === valueId);
  return match?.label ?? valueId;
}

/** Empty/missing values render as 'None'; biometrics fall back to 'Not provided'. */
export function OnboardingDraftSummary(
  props: OnboardingDraftSummaryProps,
): ReactElement {
  const { draft } = props;

  const goalText =
    draft.goals.map((goal) => GOAL_LABELS[goal]).join(', ') || 'None';
  const experienceText =
    draft.experience === null
      ? 'None'
      : EXPERIENCE_LABELS[draft.experience] ?? draft.experience;

  const biometricText = (
    ['age', 'heightCm', 'weightKg'] as const
  )
    .map((key) => {
      const value = draft.biometrics[key];
      if (!isValidBiometric(key, value)) return null;
      const unit = key === 'age' ? 'yrs' : key === 'heightCm' ? 'cm' : 'kg';
      return `${String(value)} ${unit}`;
    })
    .filter(Boolean)
    .join(' · ') || 'Not provided';

  const lifestyleText = [
    lifestyleLabel('sleep', draft.lifestyle.sleep),
    lifestyleLabel('dailyActivity', draft.lifestyle.dailyActivity),
    lifestyleLabel('stress', draft.lifestyle.stress),
  ].join(' · ');

  const limitationText =
    draft.limitations
      .map((limitation) => LIMITATION_LABELS[limitation] ?? limitation)
      .join(', ') || 'None';

  const rows: { label: string; value: string }[] = [
    { label: 'Training focus', value: goalText },
    { label: 'Experience', value: experienceText },
    { label: 'Biometrics', value: biometricText },
    { label: 'Lifestyle', value: lifestyleText },
    { label: 'Limitations', value: limitationText },
    { label: 'Caution', value: draft.caution.trim() === '' ? 'None' : draft.caution },
  ];

  return (
    <dl className="onb-summary">
      {rows.map((row) => (
        <div key={row.label} className="onb-summary-row">
          <dt className="onb-summary-label">{row.label}</dt>
          <dd className="onb-summary-value">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}
