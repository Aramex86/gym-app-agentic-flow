/* src/shared/ui/molecules/SectionHeading.tsx — FSAA shared/ui layer.
   One numbered caps heading ("01 / Primary Training Focus") with an optional
   right-aligned meta slot — replaces six bespoke heading blocks. */

import type { ReactElement, ReactNode } from 'react';

export interface SectionHeadingProps {
  /** Two-digit section number, e.g. '01'. */
  index: string;
  label: string;
  /** Right-aligned meta content, typically a StatusPill. */
  meta?: ReactNode;
}

/** Section heading for scenario forms; not a page title (pages own their h1). */
export function SectionHeading(props: SectionHeadingProps): ReactElement {
  const { index, label, meta } = props;
  return (
    <div className="ui-section-heading">
      <span className="ui-section-heading-label">
        {index} / {label}
      </span>
      {meta ? <span className="ui-section-heading-meta">{meta}</span> : null}
    </div>
  );
}
