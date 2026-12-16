import { useState } from 'react';

import { type IntervalsRead, useIntervalsRead } from '@/hooks/useIntervalsRead';
import { type Preferences, usePreferences } from '@/hooks/usePreferences';
import { useStableSelect } from '@/hooks/useStableSelect';
import { useToday } from '@/hooks/useToday';
import type { FitnessRange } from '@/lib/fitness';
import type { HealthDataConsentPrompt } from '@/lib/healthDataConsent';
import type { Kilograms } from '@/lib/intervalsApi';
import { weightQueryOptions } from '@/lib/intervalsQueries';
import type { LocalDateString } from '@/lib/localDate';
import {
  RECENT_WEIGHT_RANGE,
  type WeightMeasurement,
  averageWeight,
  weightsInRange,
} from '@/lib/weight';

export type WeightChartState =
  | { status: 'loading' }
  | { status: 'notConnected' }
  | { status: 'off' }
  | { status: 'needsScope'; prompt: HealthDataConsentPrompt }
  | { status: 'error' }
  | { status: 'empty' }
  | {
      status: 'ready';
      measurements: WeightMeasurement[];
      average: Kilograms | null;
    };

export function useWeightChart(enterWeight: () => void) {
  const today = useToday();
  const preferences = usePreferences();
  const [range, setRange] = useState<FitnessRange>(RECENT_WEIGHT_RANGE);
  const read = useIntervalsRead({
    queryOptions: weightQueryOptions,
    args: [today, preferences.weightEnabled],
    readsHealthData: true,
  });
  const shown = useStableSelect(
    measurementsInRange,
    read.query.data,
    range,
    today,
  );

  const state = toChartState(preferences, read, shown);

  return {
    state,
    showsChartArea: state.status !== 'notConnected' && state.status !== 'off',
    onEnterWeight: offersWeightEntry(state, read.query.isEnabled)
      ? enterWeight
      : null,
    range,
    setRange,
    refetch: read.refetch,
  };
}

function offersWeightEntry(
  { status }: WeightChartState,
  readsWeight: boolean,
): boolean {
  switch (status) {
    case 'ready':
    case 'empty':
    case 'error':
      return true;
    case 'loading':
      return readsWeight;
    case 'notConnected':
    case 'off':
    case 'needsScope':
      return false;
  }
}

function measurementsInRange(
  year: WeightMeasurement[] | undefined,
  range: FitnessRange,
  today: LocalDateString,
): WeightMeasurement[] | undefined {
  return year && weightsInRange(year, range, today);
}

function toChartState(
  { loading, weightEnabled }: Preferences,
  {
    availability,
    healthDataConsentPrompt,
    query: { isError },
  }: IntervalsRead<WeightMeasurement[]>,
  shown: WeightMeasurement[] | undefined,
): WeightChartState {
  if (availability === 'unavailable') return { status: 'notConnected' };

  if (!weightEnabled) {
    return loading ? { status: 'loading' } : { status: 'off' };
  }

  if (healthDataConsentPrompt) {
    return { status: 'needsScope', prompt: healthDataConsentPrompt };
  }

  if (shown?.length === 0) return { status: 'empty' };

  if (shown !== undefined) {
    return {
      status: 'ready',
      measurements: shown,
      average: averageWeight(shown),
    };
  }

  return isError ? { status: 'error' } : { status: 'loading' };
}
