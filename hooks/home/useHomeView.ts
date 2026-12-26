import {
  type ShownTodayCardsState,
  type TodayCardsState,
  useTodayCards,
} from '@/hooks/home/useTodayCards';
import {
  type ShownWeightCardState,
  type WeightCardState,
  useWeightCard,
} from '@/hooks/home/useWeightCard';
import type { HealthDataConsentPrompt } from '@/lib/healthDataConsent';

export interface HomeView {
  fitness: ShownTodayCardsState | null;
  wellness: ShownTodayCardsState | null;
  weight: ShownWeightCardState | null;
  consentPrompt: HealthDataConsentPrompt | null;
  onEnterWeight: (() => void) | null;
}

export function useHomeView(enterWeight: () => void): {
  view: HomeView;
} {
  const { state: today, showsWellnessCard } = useTodayCards();
  const { state: weight, canEnterWeight } = useWeightCard();
  const shown = toShownCards(today, showsWellnessCard, weight);

  return {
    view: {
      ...shown,
      onEnterWeight:
        shown.weight !== null && canEnterWeight ? enterWeight : null,
    },
  };
}

function toShownCards(
  today: TodayCardsState,
  showsWellnessCard: boolean,
  weight: WeightCardState,
): Omit<HomeView, 'onEnterWeight'> {
  if (today.status === 'needsScope') {
    return {
      fitness: null,
      wellness: null,
      weight: null,
      consentPrompt: today.prompt,
    };
  }

  const fitness = today.status === 'hidden' ? null : today;
  const wellness = showsWellnessCard ? fitness : null;

  switch (weight.status) {
    case 'hidden':
      return { fitness, wellness, weight: null, consentPrompt: null };
    case 'needsScope':
      return { fitness, wellness, weight: null, consentPrompt: weight.prompt };
    default:
      return { fitness, wellness, weight, consentPrompt: null };
  }
}
