/* src/shared/ui/atoms/Button.tsx — FSAA shared/ui layer.
   Dumb pressable control: full-width volt CTA (primary) or square icon
   button (header back arrow). Styling in primitives.css (`ui-btn-*`). */

import type { ReactElement, ReactNode } from 'react';

export interface ButtonProps {
  children: ReactNode;
  /** 'primary' = full-width volt CTA; 'icon' = square 44px icon button. */
  variant?: 'primary' | 'icon';
  type?: 'button' | 'submit';
  onClick?: () => void;
  disabled?: boolean;
  /** Shows a spinner and sets aria-busy (plan-generation affordance). */
  loading?: boolean;
  /** Required when the button has no text content (e.g. the icon variant). */
  ariaLabel?: string;
  className?: string;
}

/**
 * Button primitive; colour/typography come from design tokens via CSS.
 * Not for navigation — pages use router Links; this is action-only.
 */
export function Button(props: ButtonProps): ReactElement {
  const {
    children,
    variant = 'primary',
    type = 'button',
    onClick,
    disabled = false,
    loading = false,
    ariaLabel,
    className,
  } = props;
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      aria-busy={loading ? true : undefined}
      aria-label={ariaLabel}
      className={['ui-btn', `ui-btn-${variant}`, className]
        .filter(Boolean)
        .join(' ')}
    >
      {loading ? <span className="ui-btn-spinner" aria-hidden /> : null}
      {children}
    </button>
  );
}
