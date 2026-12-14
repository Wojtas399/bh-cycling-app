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

export interface TodayCardsView {
  fitnessAndWellness: ShownTodayCardsState | null;
  weight: ShownWeightCardState | null;
  consentPrompt: HealthDataConsentPrompt | null;
  canEnterWeight: boolean;
}

export function useTodayCardsView(): { view: TodayCardsView } {
  const { state: today } = useTodayCards();
  const { state: weight, canEnterWeight } = useWeightCard();
  const shown = toShownCards(today, weight);

  return {
    view: { ...shown, canEnterWeight: shown.weight !== null && canEnterWeight },
  };
}

function toShownCards(
  today: TodayCardsState,
  weight: WeightCardState,
): Omit<TodayCardsView, 'canEnterWeight'> {
  if (today.status === 'needsScope') {
    return {
      fitnessAndWellness: null,
      weight: null,
      consentPrompt: today.prompt,
    };
  }

  const fitnessAndWellness = today.status === 'hidden' ? null : today;

  switch (weight.status) {
    case 'hidden':
      return { fitnessAndWellness, weight: null, consentPrompt: null };
    case 'needsScope':
      return { fitnessAndWellness, weight: null, consentPrompt: weight.prompt };
    default:
      return { fitnessAndWellness, weight, consentPrompt: null };
  }
}
