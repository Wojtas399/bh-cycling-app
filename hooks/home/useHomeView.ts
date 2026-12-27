import { HEALTH_DATA_CONSENT_VERSION } from '@/constants/legal';
import { type NextRace, useNextRace } from '@/hooks/home/useNextRace';
import {
  type ShownTodayCardsState,
  type TodayCardsState,
  useTodayCards,
} from '@/hooks/home/useTodayCards';
import { useUpcomingWorkouts } from '@/hooks/home/useUpcomingWorkouts';
import {
  type ShownWeightCardState,
  type WeightCardState,
  useWeightCard,
} from '@/hooks/home/useWeightCard';
import type { IntervalsAvailability } from '@/hooks/useIntervalsAvailability';
import { type Preferences, usePreferences } from '@/hooks/usePreferences';
import type { HealthDataConsentPrompt } from '@/lib/healthDataConsent';
import type { UpcomingItem } from '@/lib/upcomingWorkouts';

export interface ShownConsentPrompt {
  prompt: HealthDataConsentPrompt;
  onDecline: (() => void) | null;
}

export type UpcomingList =
  | { status: 'loading' }
  | { status: 'ready'; items: UpcomingItem[] };

export type HomeView =
  | { status: 'listFailed' }
  | {
      status: 'shown';
      consentPrompt: ShownConsentPrompt | null;
      fitness: ShownTodayCardsState | null;
      nextRace: NextRace | null;
      list: UpcomingList;
      wellness: ShownTodayCardsState | null;
      weight: ShownWeightCardState | null;
      onEnterWeight: (() => void) | null;
    };

interface HealthDataCards {
  prompt: HealthDataConsentPrompt | null;
  fitness: ShownTodayCardsState | null;
  wellness: ShownTodayCardsState | null;
  weight: ShownWeightCardState | null;
}

export function useHomeView(enterWeight: () => void): {
  availability: IntervalsAvailability;
  view: HomeView;
} {
  const { state: today, showsWellnessCard } = useTodayCards();
  const { state: weight, canEnterWeight } = useWeightCard();
  const { next, settled: nextRaceSettled } = useNextRace();
  const { availability, query: list } = useUpcomingWorkouts();
  const preferences = usePreferences();
  const { prompt, fitness, ...belowList } = toHealthDataCards(
    today,
    showsWellnessCard,
    weight,
  );

  const aboveList = {
    consentPrompt: prompt && toShownConsentPrompt(prompt, preferences),
    fitness,
    nextRace: next ?? null,
  };

  if (list.data === undefined && list.isError) {
    return { availability, view: { status: 'listFailed' } };
  }

  if (list.data === undefined || !nextRaceSettled) {
    return {
      availability,
      view: {
        status: 'shown',
        ...aboveList,
        list: { status: 'loading' },
        wellness: null,
        weight: null,
        onEnterWeight: null,
      },
    };
  }

  return {
    availability,
    view: {
      status: 'shown',
      ...aboveList,
      list: { status: 'ready', items: list.data },
      ...belowList,
      onEnterWeight:
        belowList.weight !== null && canEnterWeight ? enterWeight : null,
    },
  };
}

function toHealthDataCards(
  today: TodayCardsState,
  showsWellnessCard: boolean,
  weight: WeightCardState,
): HealthDataCards {
  if (today.status === 'needsScope') {
    return {
      prompt: today.prompt,
      fitness: null,
      wellness: null,
      weight: null,
    };
  }

  const fitness = today.status === 'hidden' ? null : today;
  const wellness = showsWellnessCard ? fitness : null;

  switch (weight.status) {
    case 'hidden':
      return { prompt: null, fitness, wellness, weight: null };
    case 'needsScope':
      return { prompt: weight.prompt, fitness, wellness, weight: null };
    default:
      return { prompt: null, fitness, wellness, weight };
  }
}

function toShownConsentPrompt(
  prompt: HealthDataConsentPrompt,
  {
    loading,
    declinedHealthDataConsentVersion,
    declineHealthDataConsent,
  }: Preferences,
): ShownConsentPrompt | null {
  if (prompt === 'needsReauthorization') {
    return { prompt, onDecline: null };
  }

  if (
    loading ||
    declinedHealthDataConsentVersion === HEALTH_DATA_CONSENT_VERSION
  ) {
    return null;
  }

  return { prompt, onDecline: declineHealthDataConsent };
}
