/* src/features/onboarding/ui/ConstraintField.tsx — FSAA features layer (onboarding UI).
   "Joints / movements to protect" label + TextArea + live length counter +
   footer status line. The 280 cap itself lives in the entity constant. */

import type { ReactElement } from 'react';
import { TextArea } from '@shared/ui/atoms/TextArea';
import { StatusPill } from '@shared/ui/atoms/StatusPill';
import { MAX_CAUTION_LENGTH } from '@entities/onboarding';

export interface ConstraintFieldProps {
  value: string;
  onChange: (text: string) => void;
  /** Small caps footer line (e.g. 'Protection engine active'). */
  footerLabel: string;
}

/** Free-text caution field; the textarea mirrors the entity cap via maxLength. */
export function ConstraintField(props: ConstraintFieldProps): ReactElement {
  const { value, onChange, footerLabel } = props;
  return (
    <div className="onb-constraint">
      <label className="onb-constraint-label" htmlFor="onb-caution">
        Joints / movements to protect
      </label>
      <TextArea
        id="onb-caution"
        value={value}
        rows={2}
        maxLength={MAX_CAUTION_LENGTH}
        placeholder="e.g. Avoid deep knee flexion; no overhead pressing"
        ariaLabel="Joints / movements to protect"
        onChange={onChange}
      />
      <div className="onb-constraint-footer">
        <span className="onb-constraint-counter">
          {value.length}/{MAX_CAUTION_LENGTH}
        </span>
        {/* WHY: review P2.1 / plan S2 - every caps status label goes through
            the single StatusPill; volt matches this footer's primary colour. */}
        <StatusPill tone="volt" variant="plain">
          {footerLabel}
        </StatusPill>
      </div>
    </div>
  );
}
