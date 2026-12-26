import Box from '@/components/Box';
import WeightCard from '@/components/home/WeightCard';
import WellnessCard from '@/components/home/WellnessCard';
import type { ShownTodayCardsState } from '@/hooks/home/useTodayCards';
import type { ShownWeightCardState } from '@/hooks/home/useWeightCard';

export default function HomeCardsBelowList({
  wellness,
  weight,
  onEnterWeight,
}: {
  wellness: ShownTodayCardsState | null;
  weight: ShownWeightCardState | null;
  onEnterWeight: (() => void) | null;
}) {
  if (!wellness && !weight) return null;

  return (
    <Box gap="md">
      {wellness && <WellnessCard state={wellness} />}
      {weight && <WeightCard state={weight} onEnterWeight={onEnterWeight} />}
    </Box>
  );
}
