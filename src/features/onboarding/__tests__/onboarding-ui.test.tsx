/* src/features/onboarding/__tests__/onboarding-ui.test.tsx — FSAA features layer tests.
   Spec: reviews P2.1/P2.3 — the constraint footer renders through the shared
   `StatusPill` (no bespoke `onb-constraint-status` span), and `ReadinessBar`
   carries no dead `onb-readiness-ready` modifier: ready/not-ready differ only
   in the pill tone. Rendered via react-dom/server (no jsdom; plan assumption
   10, no new deps). */

import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { MAX_CAUTION_LENGTH } from '@entities/onboarding';
import { ConstraintField } from '../ui/ConstraintField';
import { ReadinessBar } from '../ui/ReadinessBar';
import { OnboardingHeader } from '../ui/OnboardingHeader';

describe('ConstraintField footer (review P2.1)', () => {
  const renderField = (value: string) =>
    renderToStaticMarkup(
      <ConstraintField
        value={value}
        onChange={() => undefined}
        footerLabel="Protection engine active"
      />,
    );

  it('renders the footer label through StatusPill volt-plain classes', () => {
    const html = renderField('');
    expect(html).toContain('ui-pill');
    expect(html).toContain('ui-pill-volt');
    expect(html).toContain('ui-pill-plain');
    expect(html).toContain('Protection engine active');
  });

  it('no longer emits the bespoke onb-constraint-status span', () => {
    const html = renderField('Avoid deep knee flexion');
    expect(html).not.toContain('onb-constraint-status');
    expect(html).toContain(`${'Avoid deep knee flexion'.length}/${MAX_CAUTION_LENGTH}`);
  });
});

describe('ReadinessBar states (review P2.3)', () => {
  it('renders only the single onb-readiness class in the ready state', () => {
    const html = renderToStaticMarkup(
      <ReadinessBar ready message="All set" statusLabel="Ready to build" />,
    );
    expect(html).toContain('class="onb-readiness"');
    expect(html).not.toContain('onb-readiness-ready');
    expect(html).toContain('ui-pill-volt');
  });

  it('keeps the neutral pill tone when not ready', () => {
    const html = renderToStaticMarkup(
      <ReadinessBar
        ready={false}
        message="Incomplete"
        statusLabel="Incomplete"
      />,
    );
    expect(html).toContain('class="onb-readiness"');
    expect(html).not.toContain('ui-pill-volt');
  });
});

/* Removing the template home left the header back control without a default
   destination: no stored draft -> no arrow ("remove starting template" plan,
   S7/S8). No page/router tests: the repo has no jsdom and no router harness,
   and adding one would add dependencies. */
describe('OnboardingHeader back control', () => {
  it('renders no back button when onBack is omitted (fresh visit)', () => {
    const html = renderToStaticMarkup(<OnboardingHeader />);
    expect(html).not.toContain('ui-btn');
  });

  it('renders the back button labelled for the plan when onBack is given', () => {
    const html = renderToStaticMarkup(
      <OnboardingHeader onBack={() => undefined} />,
    );
    expect(html).toContain('ui-btn-icon');
    expect(html).toContain('aria-label="Back to plan"');
  });
});
