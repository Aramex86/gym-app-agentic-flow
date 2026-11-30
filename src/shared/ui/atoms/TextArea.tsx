/* src/shared/ui/atoms/TextArea.tsx — FSAA shared/ui layer.
   Styled multiline input with focus ring; the caller decides length policy
   (maxLength) and owns the value. Styling: `ui-textarea` classes. */

import type { ChangeEvent, ReactElement } from 'react';

export interface TextAreaProps {
  id?: string;
  value: string;
  placeholder?: string;
  rows?: number;
  maxLength?: number;
  disabled?: boolean;
  onChange: (value: string) => void;
  /** Accessible name when the visual label is not wired via htmlFor/id. */
  ariaLabel?: string;
}

/** Multiline text input; single-line input lives in StatTile (number) — do not reuse this for numbers. */
export function TextArea(props: TextAreaProps): ReactElement {
  const {
    id,
    value,
    placeholder,
    rows = 3,
    maxLength,
    disabled = false,
    onChange,
    ariaLabel,
  } = props;
  const handleChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    onChange(event.target.value);
  };
  return (
    <textarea
      id={id}
      value={value}
      placeholder={placeholder}
      rows={rows}
      maxLength={maxLength}
      disabled={disabled}
      onChange={handleChange}
      aria-label={ariaLabel}
      className="ui-textarea"
    />
  );
}
