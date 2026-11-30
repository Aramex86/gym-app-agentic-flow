/* src/shared/ui/__tests__/icon.test.tsx — FSAA shared/ui layer tests.
   Spec: review P2.2 — `Icon` must emit the `.ui-icon` class primitives.css
   styles, merged with (not replacing) the caller's className. Rendered via
   react-dom/server (no jsdom needed; plan assumption 10, no new deps). */

import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Icon } from '../atoms/Icon';

describe('Icon (review P2.2)', () => {
  it('always emits the ui-icon class primitives.css targets', () => {
    const html = renderToStaticMarkup(<Icon name="bolt" />);
    expect(html).toContain('class="ui-icon"');
  });

  it('appends the caller className after ui-icon', () => {
    const html = renderToStaticMarkup(
      <Icon name="bolt" className="extra-glyph" />,
    );
    expect(html).toContain('class="ui-icon extra-glyph"');
  });
});
