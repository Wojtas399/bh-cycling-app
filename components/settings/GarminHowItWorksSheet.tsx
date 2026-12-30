import { useTranslation } from 'react-i18next';

import BottomSheet from '@/components/BottomSheet';
import Box from '@/components/Box';
import Button from '@/components/Button';
import NumberedStep from '@/components/NumberedStep';
import Text from '@/components/Text';
import type { GarminHowItWorksSheetController } from '@/hooks/useGarminHowItWorksSheet';

export default function GarminHowItWorksSheet({
  sheet,
}: {
  sheet: GarminHowItWorksSheetController;
}) {
  const { t } = useTranslation(undefined, { keyPrefix: 'garmin.howItWorks' });

  return (
    <BottomSheet
      visible={sheet.visible}
      onClose={sheet.close}
      onDismissed={sheet.onDismissed}
      title={t('title')}
      testID="garmin-how-it-works-sheet"
    >
      <Box gap="md" paddingBottom="lg">
        <NumberedStep number={1}>{t('intervalsFirst')}</NumberedStep>
        <NumberedStep number={2}>{t('thenGarmin')}</NumberedStep>
        <NumberedStep number={3}>{t('fromNowOn')}</NumberedStep>
        <Button
          variant="secondary"
          placement="content"
          onPress={sheet.connectIntervals}
        >
          <Text variant="body-l-semibold" textAlign="center">
            {t('connectIntervals')}
          </Text>
        </Button>
      </Box>
    </BottomSheet>
  );
}
