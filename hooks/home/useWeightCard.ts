import { type IntervalsRead, useIntervalsRead } from '@/hooks/useIntervalsRead';
import { usePreferences } from '@/hooks/usePreferences';
import { useToday } from '@/hooks/useToday';
import type { HealthDataConsentPrompt } from '@/lib/healthDataConsent';
import { weightQueryOptions } from '@/lib/intervalsQueries';
import type { LocalDateString } from '@/lib/localDate';
import { type WeightMeasurement, latestWeight } from '@/lib/weight';

export type WeightCardState =
  | { status: 'loading' }
  | { status: 'hidden' }
  | { status: 'needsScope'; prompt: HealthDataConsentPrompt }
  | { status: 'ready'; latest: WeightMeasurement };

export function useWeightCard() {
  const today = useToday();
  const { weightEnabled } = usePreferences();
  const read = useIntervalsRead({
    queryOptions: weightQueryOptions,
    args: [today, weightEnabled],
    readsHealthData: true,
  });

  return { state: toCardState(weightEnabled, read, today) };
}

function toCardState(
  weightEnabled: boolean,
  {
    availability,
    healthDataConsentPrompt,
    query: { data },
  }: IntervalsRead<WeightMeasurement[]>,
  today: LocalDateString,
): WeightCardState {
  if (!weightEnabled || availability === 'unavailable') {
    return { status: 'hidden' };
  }

  if (healthDataConsentPrompt) {
    return { status: 'needsScope', prompt: healthDataConsentPrompt };
  }

  const latest = data && latestWeight(data, today);

  return latest ? { status: 'ready', latest } : { status: 'loading' };
}
