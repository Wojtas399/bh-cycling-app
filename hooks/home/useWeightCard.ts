import { type IntervalsRead, useIntervalsRead } from '@/hooks/useIntervalsRead';
import { usePreferences } from '@/hooks/usePreferences';
import { useToday } from '@/hooks/useToday';
import type { HealthDataConsentPrompt } from '@/lib/healthDataConsent';
import { weightQueryOptions } from '@/lib/intervalsQueries';
import type { LocalDateString } from '@/lib/localDate';
import {
  type WeightMeasurement,
  type WeightTrend,
  latestWeight,
  recentWeightTrend,
} from '@/lib/weight';

export type WeightCardState =
  | { status: 'loading' }
  | { status: 'hidden' }
  | { status: 'needsScope'; prompt: HealthDataConsentPrompt }
  | { status: 'empty' }
  | { status: 'ready'; latest: WeightMeasurement; trend: WeightTrend | null };

export type ShownWeightCardState = Extract<
  WeightCardState,
  { status: 'loading' | 'empty' | 'ready' }
>;

export function useWeightCard() {
  const today = useToday();
  const { weightEnabled } = usePreferences();
  const read = useIntervalsRead({
    queryOptions: weightQueryOptions,
    args: [today, weightEnabled],
    readsHealthData: true,
  });

  const state = toCardState(weightEnabled, read, today);

  return { state, canEnterWeight: offersWeightEntry(state) };
}

function offersWeightEntry({ status }: WeightCardState): boolean {
  switch (status) {
    case 'ready':
    case 'empty':
      return true;
    case 'loading':
    case 'hidden':
    case 'needsScope':
      return false;
  }
}

function toCardState(
  weightEnabled: boolean,
  {
    availability,
    healthDataConsentPrompt,
    query: { data, isError },
  }: IntervalsRead<WeightMeasurement[]>,
  today: LocalDateString,
): WeightCardState {
  if (!weightEnabled || availability === 'unavailable') {
    return { status: 'hidden' };
  }

  if (healthDataConsentPrompt) {
    return { status: 'needsScope', prompt: healthDataConsentPrompt };
  }

  if (data !== undefined) {
    const latest = latestWeight(data, today);

    return latest
      ? { status: 'ready', latest, trend: recentWeightTrend(data, today) }
      : { status: 'empty' };
  }

  return isError ? { status: 'hidden' } : { status: 'loading' };
}
