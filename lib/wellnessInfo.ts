import type { HrvKind, WellnessSectionKey } from './wellnessDetails';

export type WellnessInfoSubject =
  | { key: Exclude<WellnessSectionKey, 'hrv'> }
  | { key: 'hrv'; kind: HrvKind | null };

export interface WellnessInfoWords {
  explanations: Record<WellnessSectionKey, string>;
  hrvKindShown: (kind: string) => string;
}

export function wellnessInfoText(
  subject: WellnessInfoSubject,
  words: WellnessInfoWords,
): string {
  return words.explanations[subject.key];
}
