import { type IntervalsRead, useIntervalsRead } from '@/hooks/useIntervalsRead';
import { usePreferences } from '@/hooks/usePreferences';
import { useToday } from '@/hooks/useToday';
import { weightQueryOptions } from '@/lib/intervalsQueries';
import type { LocalDateString } from '@/lib/localDate';
import { type WeightMeasurement, latestWeight } from '@/lib/weight';

export type WeightCardState =
  | { status: 'loading' }
  | { status: 'hidden' }
  | { status: 'ready'; latest: WeightMeasurement };

export function useWeightCard() {
  const today = useToday();
  const { weightEnabled } = usePreferences();
  const read = useIntervalsRead({
    queryOptions: weightQueryOptions,
    args: [today, weightEnabled],
    readsHealthData: true,
  });

  return {
    state: weightEnabled ? toCardState(read, today) : { status: 'hidden' },
  };
}

function toCardState(
  { query: { data } }: IntervalsRead<WeightMeasurement[]>,
  today: LocalDateString,
): WeightCardState {
  const latest = data && latestWeight(data, today);

  return latest ? { status: 'ready', latest } : { status: 'loading' };
}
