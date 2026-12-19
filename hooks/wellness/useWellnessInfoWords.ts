import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import type { WellnessInfoWords } from '@/lib/wellnessInfo';

export function useWellnessInfoWords(): WellnessInfoWords {
  const { t } = useTranslation();

  return useMemo(
    () => ({
      explanations: {
        readiness: t('wellnessDetails.info.explanations.readiness'),
        sleep: t('wellnessDetails.info.explanations.sleep'),
        sleepScore: t('wellnessDetails.info.explanations.sleepScore'),
        hrv: t('wellnessDetails.info.explanations.hrv'),
        restingHr: t('wellnessDetails.info.explanations.restingHr'),
      },
      hrvKindShown: kind => t('wellnessDetails.info.hrvKindShown', { kind }),
    }),
    [t],
  );
}
