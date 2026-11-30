/* src/shared/ui/atoms/Chip.tsx — FSAA shared/ui layer.
   Selectable label chip (joint options; "Custom" passes a leading icon).
   Styling: `ui-chip-*` classes in primitives.css. */

import type { ReactElement } from 'react';
import { Icon } from './Icon';
import type { IconName } from './Icon';

export interface ChipProps {
  label: string;
  selected: boolean;
  /** Optional leading glyph (e.g. 'plus' for the Custom chip). */
  icon?: IconName;
  onToggle: () => void;
}

/** Toggle chip for multi-select filters; single-select groups use SegmentedControl instead. */
export function Chip(props: ChipProps): ReactElement {
  const { label, selected, icon, onToggle } = props;
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onToggle}
      className={['ui-chip', selected ? 'ui-chip-selected' : '']
        .filter(Boolean)
        .join(' ')}
    >
      {icon ? <Icon name={icon} size={14} /> : null}
      {label}
    </button>
  );
}
