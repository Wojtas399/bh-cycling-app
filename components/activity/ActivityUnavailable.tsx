import { useTranslation } from 'react-i18next';

import Box from '@/components/Box';
import Button from '@/components/Button';
import Text from '@/components/Text';
import type { WithheldActivityDetails } from '@/lib/activityDetails';
import type { SourceLabel } from '@/lib/withheldActivity';
import { useRouter } from 'expo-router';

export default function ActivityUnavailable({
  activity,
  onShowHelp,
}: {
  activity: WithheldActivityDetails;
  onShowHelp: (source: SourceLabel) => void;
}) {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <Box padding="lg" alignItems="center" gap="base">
      <Text variant="h3" textAlign="center">
        {t(`common.withheldActivity.title.${activity.source}`)}
      </Text>
      <Text variant="body-l-regular" color="textSecondary" textAlign="center">
        {[activity.startTime, t('common.withheldActivity.noData')].join(' · ')}
      </Text>
      <Button
        variant="primary"
        placement="content"
        onPress={() => onShowHelp(activity.source)}
      >
        <Text variant="body-l-semibold" color="textInverse">
          {t('common.withheldActivity.showHelp')}
        </Text>
      </Button>
      <Button
        variant="secondary"
        placement="content"
        onPress={() => router.back()}
      >
        <Text variant="body-l-semibold">{t('common.goBack')}</Text>
      </Button>
    </Box>
  );
}
