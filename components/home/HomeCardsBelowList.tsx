import { useTranslation } from 'react-i18next';

import Box from '@/components/Box';
import Text from '@/components/Text';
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
  const { t } = useTranslation(undefined, { keyPrefix: 'home.health' });

  if (!wellness && !weight) return null;

  return (
    <Box gap="md">
      <Text variant="h2">{t('title')}</Text>
      {wellness && <WellnessCard state={wellness} />}
      {weight && <WeightCard state={weight} onEnterWeight={onEnterWeight} />}
    </Box>
  );
}
