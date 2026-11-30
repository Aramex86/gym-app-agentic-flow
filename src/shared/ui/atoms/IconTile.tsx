/* src/shared/ui/atoms/IconTile.tsx — FSAA shared/ui layer.
   Square rounded icon container used inside hardware cards. Static, dumb. */

import type { ReactElement } from 'react';
import { Icon } from './Icon';
import type { IconName } from './Icon';

export interface IconTileProps {
  name: IconName;
  /** Glyph size in px; the tile box is fixed by CSS. */
  size?: number;
}

/** Decorative icon container — never interactive, never carries live text. */
export function IconTile(props: IconTileProps): ReactElement {
  const { name, size = 22 } = props;
  return (
    <span className="ui-icon-tile">
      <Icon name={name} size={size} />
    </span>
  );
}
