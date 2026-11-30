/* src/shared/ui/molecules/SegmentedControl.tsx — FSAA shared/ui layer.
   Label row (label + right meta) over a single-select segment track.
   Column count adapts to the option count; no per-row branching. */

import type { ReactElement } from 'react';

export interface SegmentedControlProps<T extends string> {
  label: string;
  /** Right-aligned interpretation meta (e.g. 'Optimal'). */
  meta?: string;
  options: ReadonlyArray<{ id: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
}

/** Single-select row control (lifestyle profile); multi-select groups use Chip instead. */
export function SegmentedControl<T extends string>(
  props: SegmentedControlProps<T>,
): ReactElement {
  const { label, meta, options, value, onChange } = props;
  return (
    <div className="ui-seg">
      <div className="ui-seg-head">
        <span className="ui-seg-label">{label}</span>
        {meta ? <span className="ui-seg-meta">{meta}</span> : null}
      </div>
      <div className="ui-seg-track" role="radiogroup" aria-label={label}>
        {options.map((option) => {
          const selected = option.id === value;
          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(option.id)}
              className={selected ? 'ui-seg-option ui-seg-option-selected' : 'ui-seg-option'}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
