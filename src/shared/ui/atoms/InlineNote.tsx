/* src/shared/ui/atoms/InlineNote.tsx — FSAA shared/ui layer.
   Icon + one-line helper text (biometrics rationale). Static. */

import type { ReactElement, ReactNode } from 'react';
import { Icon } from './Icon';
import type { IconName } from './Icon';

export interface InlineNoteProps {
  icon?: IconName;
  children: ReactNode;
}

/** Helper note between form sections; not an error channel (errors go on the input). */
export function InlineNote(props: InlineNoteProps): ReactElement {
  const { icon, children } = props;
  return (
    <p className="ui-inline-note">
      {icon ? <Icon name={icon} size={16} /> : null}
      <span>{children}</span>
    </p>
  );
}
