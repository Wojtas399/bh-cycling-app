import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import type { RelativeDayLabels } from '@/lib/relativeDay';

export function useRelativeDayLabels(): RelativeDayLabels {
  const { t } = useTranslation();

  return useMemo(
    () => ({
      today: t('relativeDay.today'),
      yesterday: t('relativeDay.yesterday'),
      monthsShort: t('note.monthsShort', { returnObjects: true }),
    }),
    [t],
  );
}
