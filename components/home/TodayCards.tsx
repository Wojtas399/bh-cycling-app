import Box from '@/components/Box';
import HealthDataConsentPrompt from '@/components/HealthDataConsentPrompt';
import FitnessCard from '@/components/home/FitnessCard';
import WeightCard from '@/components/home/WeightCard';
import WellnessCard from '@/components/home/WellnessCard';
import type { TodayCardsState } from '@/hooks/home/useTodayCards';
import type { WeightCardState } from '@/hooks/home/useWeightCard';

export default function TodayCards({
  state,
  weight,
}: {
  state: TodayCardsState;
  weight: WeightCardState;
}) {
  switch (state.status) {
    case 'hidden':
      return <WeightCard state={weight} />;
    case 'needsScope':
      return <HealthDataConsentPrompt prompt={state.prompt} />;
    default:
      return (
        <Box gap="md">
          <FitnessCard state={state} />
          <WellnessCard state={state} />
          <WeightCard state={weight} />
        </Box>
      );
  }
}
