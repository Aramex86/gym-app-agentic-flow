/* src/features/onboarding/ui/OnboardingScreen.tsx — FSAA features layer (onboarding UI).
   The onboarding scenario: owns the draft state (scenario state), wires the
   entity's pure transformations, composes header + six sections + actions.
   All validation/CTA rules live in @entities/onboarding. */

import { useState } from 'react';
import type { ReactElement } from 'react';
import {
  createDefaultDraft,
  isReady,
  setBiometric,
  setCaution,
  setExperience,
  setLifestyle,
  toggleGoal,
  toggleLimitation,
} from '@entities/onboarding';
import type {
  Biometrics,
  ExperienceTier,
  Lifestyle,
  OnboardingDraft,
  OrthopedicLimitation,
  TrainingGoal,
} from '@entities/onboarding';
import { OnboardingHeader } from './OnboardingHeader';
import { TrainingFocusSection } from './TrainingFocusSection';
import { ExperienceSection } from './ExperienceSection';
import { BiometricsSection } from './BiometricsSection';
import { HardwarePipelineSection } from './HardwarePipelineSection';
import { LifestyleRecoverySection } from './LifestyleRecoverySection';
import { OrthopedicSection } from './OrthopedicSection';
import { PrimaryActions } from './PrimaryActions';
import './onboarding.css';

export interface OnboardingScreenProps {
  /** Called exactly once per valid submit with the complete draft. */
  onGenerated: (draft: OnboardingDraft) => void;
  /** Header back control; omitted when there is no destination (fresh visit). */
  onBack?: () => void;
}

/** Draft state is SCENARIO state — a component-local view of entity data; no context/store needed for a single-screen form. */
export function OnboardingScreen(props: OnboardingScreenProps): ReactElement {
  const { onGenerated, onBack } = props;
  const [draft, setDraft] = useState<OnboardingDraft>(createDefaultDraft);
  const ready = isReady(draft);

  const handleToggleGoal = (goal: TrainingGoal): void => {
    setDraft(toggleGoal(draft, goal));
  };
  const handleExperience = (tier: ExperienceTier): void => {
    setDraft(setExperience(draft, tier));
  };
  const handleBiometrics = (
    key: keyof Biometrics,
    value: number | null,
  ): void => {
    setDraft(setBiometric(draft, key, value));
  };
  const handleLifestyle = <K extends keyof Lifestyle>(
    key: K,
    value: Lifestyle[K],
  ): void => {
    setDraft(setLifestyle(draft, key, value));
  };
  const handleToggleLimitation = (
    limitation: OrthopedicLimitation,
  ): void => {
    setDraft(toggleLimitation(draft, limitation));
  };
  const handleCaution = (text: string): void => {
    setDraft(setCaution(draft, text));
  };

  // WHY: re-check at submit instead of trusting the disabled flag — the flag
  // is a UI affordance; validity at emit time is the entity's contract.
  const handleGenerate = (): void => {
    if (isReady(draft)) {
      onGenerated(draft);
    }
  };

  return (
    <article className="onb-screen">
      <OnboardingHeader step={1} totalSteps={3} onBack={onBack} />
      <p className="onb-intro">
        Configure your training baseline and hardware inputs for automated
        periodization.
      </p>
      <TrainingFocusSection
        selected={draft.goals}
        onToggle={handleToggleGoal}
      />
      <ExperienceSection value={draft.experience} onChange={handleExperience} />
      <BiometricsSection biometrics={draft.biometrics} onChange={handleBiometrics} />
      <HardwarePipelineSection />
      <LifestyleRecoverySection value={draft.lifestyle} onChange={handleLifestyle} />
      <OrthopedicSection
        selected={draft.limitations}
        onToggle={handleToggleLimitation}
        caution={draft.caution}
        onCautionChange={handleCaution}
      />
      <PrimaryActions ready={ready} onGenerate={handleGenerate} />
    </article>
  );
}
