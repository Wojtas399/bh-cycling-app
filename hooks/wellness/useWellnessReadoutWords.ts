import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import { useWeightDateLabels } from '@/hooks/weight/useWeightDateLabels';
import type { WellnessReadoutWords } from '@/lib/wellnessDetails';

export function useWellnessReadoutWords(): WellnessReadoutWords {
  const { t } = useTranslation();
  const dates = useWeightDateLabels();

  return useMemo(
    () => ({
      dates,
      spokenDuration: {
        hours: hours => t('wellnessDetails.spoken.hours', { hours }),
        minutes: minutes => t('wellnessDetails.spoken.minutes', { minutes }),
      },
      sectionTitles: {
        readiness: t('wellnessDetails.sections.readiness'),
        sleep: t('wellnessDetails.sections.sleep'),
        sleepScore: t('wellnessDetails.sections.sleepScore'),
        hrv: t('wellnessDetails.sections.hrv'),
        restingHr: t('wellnessDetails.sections.restingHr'),
      },
      noData: t('wellnessDetails.noData'),
      spokenLatest: latest => t('wellnessDetails.spoken.latest', latest),
      spokenAverage: average =>
        t('wellnessDetails.spoken.average', { average }),
    }),
    [dates, t],
  );
}
