/* src/shared/ui/molecules/StatTile.tsx — FSAA shared/ui layer.
   Compact metric tile: caps label, large value + unit + optional verified
   glyph. Editable when `onChange` is supplied (renders a number input);
   read-only otherwise. The atom only maps string→number|null — validation
   belongs to the parent. */

import type { ChangeEvent, ReactElement } from 'react';
import { Icon } from '@shared/ui/atoms/Icon';

export interface StatTileProps {
  id?: string;
  label: string;
  /** `null` = empty baseline. */
  value: number | null;
  unit: string;
  /** Small check glyph in the corner (design 'verified' mark). */
  verified?: boolean;
  /** Absent => read-only display tile; present => number input. */
  onChange?: (value: number | null) => void;
  min?: number;
  max?: number;
  step?: number;
  inputMode?: 'numeric' | 'decimal';
  /** Error line under the input (parent-validated). */
  error?: string;
}

/** Metric tile wired to state is still dumb: it never stores ranges or messages itself. */
export function StatTile(props: StatTileProps): ReactElement {
  const {
    id,
    label,
    value,
    unit,
    verified = false,
    onChange,
    min,
    max,
    step,
    inputMode,
    error,
  } = props;

  if (!onChange) {
    return <StaticStatTile {...props} />;
  }

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const raw = event.target.value;
    // WHY: empty input must clear the field to null (not NaN) so the parent's
    // validation sees "missing", not "broken".
    onChange(raw === '' ? null : Number(raw));
  };

  return (
    <div
      className={['ui-stat', error ? 'ui-stat-error' : '']
        .filter(Boolean)
        .join(' ')}
    >
      <label className="ui-stat-label" htmlFor={id}>
        {label}
      </label>
      <div className="ui-stat-value">
        <input
          id={id}
          type="number"
          value={value === null ? '' : String(value)}
          placeholder="—"
          min={min}
          max={max}
          step={step}
          inputMode={inputMode}
          onChange={handleChange}
          aria-invalid={error ? true : undefined}
          className="ui-stat-input"
        />
        <span className="ui-stat-unit">{unit}</span>
      </div>
      {verified && !error ? (
        <Icon name="check" size={14} className="ui-stat-verified" />
      ) : null}
      {error ? <span className="ui-stat-error-message">{error}</span> : null}
    </div>
  );
}

/** Read-only display variant (design's static tiles; no props change). */
function StaticStatTile(props: StatTileProps): ReactElement {
  const { label, value, unit, verified } = props;
  return (
    <div className="ui-stat">
      <span className="ui-stat-label">{label}</span>
      <div className="ui-stat-value">
        <span className="ui-stat-number">
          {value === null ? '—' : String(value)}
        </span>
        <span className="ui-stat-unit">{unit}</span>
      </div>
      {verified ? (
        <Icon name="check" size={14} className="ui-stat-verified" />
      ) : null}
    </div>
  );
}
