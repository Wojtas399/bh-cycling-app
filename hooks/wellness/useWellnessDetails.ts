import { useState } from 'react';

import { useGarminWellness } from '@/hooks/useGarminWellness';
import { type IntervalsRead, useIntervalsRead } from '@/hooks/useIntervalsRead';
import { type Preferences, usePreferences } from '@/hooks/usePreferences';
import { useStableSelect } from '@/hooks/useStableSelect';
import { useToday } from '@/hooks/useToday';
import { type FitnessRange, fitnessRangeWindow } from '@/lib/fitness';
import {
  type GarminWellnessDay,
  fillWellnessDays,
  takesAnyValueFromGarmin,
} from '@/lib/garminWellness';
import type { HealthDataConsentPrompt } from '@/lib/healthDataConsent';
import { wellnessDetailsQueryOptions } from '@/lib/intervalsQueries';
import type { LocalDateString } from '@/lib/localDate';
import {
  WELLNESS_DETAILS_OPENING_RANGE,
  type WellnessDay,
  type WellnessHold,
  type WellnessSection,
  wellnessHeld,
  wellnessSections,
} from '@/lib/wellnessDetails';

export type WellnessDetailsState =
  | { status: 'loading' }
  | { status: 'notConnected' }
  | { status: 'off' }
  | { status: 'needsScope'; prompt: HealthDataConsentPrompt }
  | { status: 'error' }
  | { status: 'empty' }
  | { status: 'ready'; sections: WellnessSection[] };

export type WellnessChartAreaState = Exclude<
  WellnessDetailsState,
  { status: 'notConnected' | 'off' }
>;

export function useWellnessDetails() {
  const today = useToday();
  const preferences = usePreferences();
  const [range, setRange] = useState<FitnessRange>(
    WELLNESS_DETAILS_OPENING_RANGE,
  );
  const [hold, setHold] = useState<WellnessHold | null>(null);
  const read = useIntervalsRead({
    queryOptions: wellnessDetailsQueryOptions,
    args: [today, preferences.wellnessEnabled],
    readsHealthData: true,
  });
  const garminWellness = useGarminWellness(
    preferences.wellnessEnabled ? fitnessRangeWindow(today, range) : null,
  );
  const sections = useStableSelect(
    sectionsInRange,
    read.query.data,
    garminWellness,
    range,
    today,
  );

  const state = toDetailsState(preferences, read, sections);

  return {
    state,
    showsGarminWellness:
      state.status === 'ready' &&
      takesAnyValueFromGarmin(read.query.data ?? [], garminWellness),
    chartArea:
      state.status === 'notConnected' || state.status === 'off' ? null : state,
    range,
    setRange(next: FitnessRange) {
      setRange(next);
      setHold(null);
    },
    held:
      state.status === 'ready' && hold !== null
        ? wellnessHeld(state.sections, hold, range, today)
        : null,
    hold: setHold,
    refetch: read.refetch,
  };
}

function sectionsInRange(
  year: WellnessDay[] | undefined,
  garminWellness: readonly GarminWellnessDay[],
  range: FitnessRange,
  today: LocalDateString,
): WellnessSection[] | undefined {
  return (
    year &&
    wellnessSections(fillWellnessDays(year, garminWellness), range, today)
  );
}

function toDetailsState(
  { loading, wellnessEnabled }: Preferences,
  {
    availability,
    healthDataConsentPrompt,
    query: { isError },
  }: IntervalsRead<WellnessDay[]>,
  sections: WellnessSection[] | undefined,
): WellnessDetailsState {
  if (availability === 'unavailable') return { status: 'notConnected' };

  if (!wellnessEnabled) {
    return loading ? { status: 'loading' } : { status: 'off' };
  }

  if (healthDataConsentPrompt) {
    return { status: 'needsScope', prompt: healthDataConsentPrompt };
  }

  if (sections?.every(({ days }) => days.length === 0)) {
    return { status: 'empty' };
  }

  if (sections !== undefined) return { status: 'ready', sections };

  return isError ? { status: 'error' } : { status: 'loading' };
}
