import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import BottomSheet from '@/components/BottomSheet';
import Text from '@/components/Text';
import type { WellnessInfoSheetController } from '@/hooks/wellness/useWellnessInfoSheet';
import { type WellnessInfoWords, wellnessInfoText } from '@/lib/wellnessInfo';

export default function WellnessInfoSheet({
  sheet,
}: {
  sheet: WellnessInfoSheetController;
}) {
  const { t } = useTranslation(undefined, { keyPrefix: 'wellnessDetails' });
  const words = useMemo<WellnessInfoWords>(
    () => ({
      explanations: {
        readiness: t('info.explanations.readiness'),
        sleep: t('info.explanations.sleep'),
        sleepScore: t('info.explanations.sleepScore'),
        hrv: t('info.explanations.hrv'),
        restingHr: t('info.explanations.restingHr'),
      },
      hrvKindShown: kind => t('info.hrvKindShown', { kind }),
    }),
    [t],
  );
  const { subject } = sheet;

  return (
    <BottomSheet
      visible={sheet.visible}
      onClose={sheet.close}
      title={subject ? t(`sections.${subject.key}`) : undefined}
      testID="wellness-info-sheet"
    >
      {subject && (
        <Text variant="body-l-regular" color="textSecondary" paddingBottom="sm">
          {wellnessInfoText(subject, words)}
        </Text>
      )}
    </BottomSheet>
  );
}
