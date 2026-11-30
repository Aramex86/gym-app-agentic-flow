/* src/shared/ui/molecules/SelectableCard.tsx — FSAA shared/ui layer.
   One selectable surface with two layouts: 'tile' (icon + label + circular
   check — training goals) and 'row' (title + description + radio, optional
   badge and accent rail — experience). One component, not five. */

import type { ReactElement } from 'react';
import { Icon } from '@shared/ui/atoms/Icon';
import type { IconName } from '@shared/ui/atoms/Icon';

export interface SelectableCardProps {
  /** 'tile' = horizontal goal tile; 'row' = stacked description row. */
  layout: 'tile' | 'row';
  title: string;
  /** Row layout only — the muted second line. */
  description?: string;
  /** Tile layout only — leading glyph. */
  icon?: IconName;
  selected: boolean;
  /** 'check' = tile check circle; 'radio' = row radio dot. */
  indicator: 'check' | 'radio';
  /** Small tag next to the row title (e.g. a 'Recommended' pill). */
  badge?: ReactElement;
  /** Row layout only — volt rail on the left edge when selected. */
  accentRail?: boolean;
  onSelect: () => void;
}

/**
 * Selection surface. Tile layout is a pressed-toggle (aria-pressed); row
 * layout declares role="radio" + aria-checked and the PARENT must wrap a
 * group of rows in role="radiogroup".
 */
export function SelectableCard(props: SelectableCardProps): ReactElement {
  const {
    layout,
    title,
    description,
    icon,
    selected,
    indicator,
    badge,
    accentRail = false,
    onSelect,
  } = props;

  if (layout === 'tile') {
    return (
      <button
        type="button"
        aria-pressed={selected}
        onClick={onSelect}
        className={['ui-card-tile', selected ? 'ui-card-tile-selected' : '']
          .filter(Boolean)
          .join(' ')}
      >
        <span className="ui-card-tile-lead">
          {icon ? <Icon name={icon} size={20} /> : null}
          <span>{title}</span>
        </span>
        <span
          className={[
            'ui-card-indicator',
            indicator === 'check' ? 'ui-card-indicator-check' : '',
            selected ? 'ui-card-indicator-on' : '',
          ]
            .filter(Boolean)
            .join(' ')}
        >
          {indicator === 'check' && selected ? (
            <Icon name="check" size={14} />
          ) : null}
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={[
        'ui-card-row',
        selected ? 'ui-card-row-selected' : '',
        accentRail ? 'ui-card-row-rail' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <span className="ui-card-row-body">
        <span className="ui-card-row-title">
          {title}
          {badge ? <span className="ui-card-row-badge">{badge}</span> : null}
        </span>
        {description ? (
          <span className="ui-card-row-description">{description}</span>
        ) : null}
      </span>
      <span
        className={[
          'ui-card-indicator',
          'ui-card-indicator-radio',
          selected ? 'ui-card-indicator-on' : '',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <span className="ui-card-indicator-dot" />
      </span>
    </button>
  );
}
