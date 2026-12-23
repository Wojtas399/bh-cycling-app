import type { HrvKind, WellnessSectionKey } from './wellnessDetails';

export type WellnessInfoSubject =
  | { key: Exclude<WellnessSectionKey, 'hrv'> }
  | { key: 'hrv'; kind: HrvKind | null };

export interface WellnessInfoWords {
  explanations: Record<WellnessSectionKey, string>;
  hrvKindShown: (kind: string) => string;
}

const HRV_KIND_NAMES: Record<HrvKind, string> = {
  rmssd: 'rMSSD',
  sdnn: 'SDNN',
};

export function wellnessInfoText(
  subject: WellnessInfoSubject,
  words: WellnessInfoWords,
): string {
  const explanation = words.explanations[subject.key];

  if (subject.key !== 'hrv' || subject.kind === null) return explanation;

  return `${explanation} ${words.hrvKindShown(HRV_KIND_NAMES[subject.kind])}`;
}
