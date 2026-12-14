import { useTranslation } from 'react-i18next';

import BottomSheet from '@/components/BottomSheet';
import Text from '@/components/Text';
import type { WellnessInfoSheetController } from '@/hooks/wellness/useWellnessInfoSheet';
import { useWellnessInfoWords } from '@/hooks/wellness/useWellnessInfoWords';
import { wellnessInfoText } from '@/lib/wellnessInfo';

export default function WellnessInfoSheet({
  sheet,
}: {
  sheet: WellnessInfoSheetController;
}) {
  const { t } = useTranslation(undefined, { keyPrefix: 'wellnessDetails' });
  const words = useWellnessInfoWords();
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
