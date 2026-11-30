/* src/shared/ui/atoms/StatusPill.tsx — FSAA shared/ui layer.
   Single implementation for every small uppercase status label on the
   onboarding screen ("2 Selected", "3 Synced", "LIVE SETS", "PASSIVE",
   "MANUAL", "1 Flagged", "Recommended", "Ready to build"...) so the map's
   ad-hoc-span antipattern cannot happen. Styling: `ui-pill-*` classes. */

import type { ReactElement, ReactNode } from 'react';

export type StatusPillTone = 'volt' | 'secondary' | 'tertiary' | 'neutral';
export type StatusPillVariant = 'solid' | 'plain';

export interface StatusPillProps {
  children: ReactNode;
  tone?: StatusPillTone;
  /** 'solid' = filled background; 'plain' = translucent fill of the same tone. */
  variant?: StatusPillVariant;
  /** Optional leading status dot (e.g. "3 Synced"). */
  dot?: boolean;
}

/** Status label — non-interactive by design; never attach click handlers here. */
export function StatusPill(props: StatusPillProps): ReactElement {
  const { children, tone = 'neutral', variant = 'plain', dot = false } = props;
  return (
    <span
      className={['ui-pill', `ui-pill-${tone}`, `ui-pill-${variant}`]
        .join(' ')}
    >
      {dot ? <span className="ui-pill-dot" aria-hidden /> : null}
      {children}
    </span>
  );
}
