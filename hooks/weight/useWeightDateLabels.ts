import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import type { WeightDateLabels } from '@/lib/weight';

export function useWeightDateLabels(): WeightDateLabels {
  const { t } = useTranslation();

  return useMemo(
    () => ({
      today: t('weight.today'),
      yesterday: t('weight.yesterday'),
      monthsShort: t('note.monthsShort', { returnObjects: true }),
    }),
    [t],
  );
}
