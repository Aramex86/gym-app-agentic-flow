/* src/shared/ui/atoms/Icon.tsx — FSAA shared/ui layer.
   Dependency-free inline-SVG glyph renderer (the repo has no icon package;
   see the design map's knowledge gaps). Domain-free: knows icon NAMES only. */

import type { ReactElement } from 'react';

/** Icon names the current screens use. Add a new name only when two or more slices need it (shared-graduation rule). */
export type IconName =
  | 'arrow-left'
  | 'check'
  | 'radio'
  | 'plus'
  | 'bolt'
  | 'dumbbell'
  | 'activity'
  | 'flame'
  | 'mobility'
  | 'heart'
  | 'watch'
  | 'phone'
  | 'shield'
  | 'info'
  | 'spark';

/** Stroke geometry per name on a 24×24 grid; filled glyphs opt out of stroke. */
const GLYPHS: Record<IconName, ReactElement> = {
  'arrow-left': (
    <>
      <path d="M19 12H5" />
      <path d="M12 19l-7-7 7-7" />
    </>
  ),
  check: <path d="M20 6L9 17l-5-5" />,
  radio: (
    <>
      <circle cx="12" cy="12" r="7" />
      <circle cx="12" cy="12" r="2" fill="currentColor" stroke="none" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  bolt: (
    <path
      d="M13 2L3 14h7l-1 8 10-12h-7l1-8z"
      fill="currentColor"
      stroke="none"
    />
  ),
  dumbbell: (
    <path d="M6.5 6.5v11M17.5 6.5v11M3 9v6M21 9v6M6.5 12h11" />
  ),
  activity: <path d="M3 12h4l3-8 4 16 3-8h4" />,
  flame: (
    <path
      d="M12 2s5 4.5 5 9.5a5 5 0 01-10 0c0-2 1-3.5 2-4.5 0 1.5 1 2.5 2 2.5-.5-2 0-5 1-7.5z"
      fill="currentColor"
      stroke="none"
    />
  ),
  mobility: (
    <>
      <circle cx="12" cy="5" r="2" fill="currentColor" stroke="none" />
      <path d="M12 8v6M12 14l-3 6M12 14l3 6M6 10l6-1.5L18 10" />
    </>
  ),
  heart: (
    <path
      d="M20.8 5.6a5.5 5.5 0 00-7.8 0L12 6.6l-1-1a5.5 5.5 0 10-7.8 7.8l1 1L12 21l7.8-6.6 1-1a5.5 5.5 0 000-7.8z"
      fill="currentColor"
      stroke="none"
    />
  ),
  watch: (
    <>
      <circle cx="12" cy="12" r="5" />
      <path d="M12 7V3M12 21v-4M9.5 3h5M9.5 21h5" />
    </>
  ),
  phone: (
    <>
      <rect x="7" y="2" width="10" height="20" rx="2" />
      <path d="M11 18h2" />
    </>
  ),
  shield: (
    <path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5l8-3z" />
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8h.01" />
      <path d="M12 12v5" />
    </>
  ),
  spark: (
    <path d="M12 2l2 6 6 2-6 2-2 6-2-6-6-2 6-2 2-6z" />
  ),
};

export interface IconProps {
  name: IconName;
  /** Rendered width/height in px. */
  size?: number;
  className?: string;
  /** Accessible name; omit for decorative glyphs (then the SVG is aria-hidden). */
  title?: string;
}

/**
 * Inline-SVG icon. Do NOT use for interactive surfaces by itself — it is a
 * glyph inside a control. Colour always comes from the parent's CSS
 * (`currentColor`), never a prop.
 */
export function Icon(props: IconProps): ReactElement {
  const { name, size = 20, className, title } = props;
  // WHY: primitives.css styles glyphs via .ui-icon — every Icon emits it
  // (first in the list) so the rule cannot dead-code; caller className
  // appended after so it can still override or extend.
  const classNameAttr = ['ui-icon', className].filter(Boolean).join(' ');
  return (
    <svg
      className={classNameAttr}
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      focusable="false"
    >
      {title ? <title>{title}</title> : null}
      {GLYPHS[name]}
    </svg>
  );
}
