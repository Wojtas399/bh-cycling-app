import { useTranslation } from 'react-i18next';

import Box from '@/components/Box';
import Button from '@/components/Button';
import Text from '@/components/Text';
import {
  type WithheldActivity,
  withheldActivityText,
} from '@/lib/withheldActivity';
import { useRouter } from 'expo-router';

export default function ActivityUnavailable({
  activity,
  onShowHelp,
}: {
  activity: WithheldActivity;
  onShowHelp: (activity: WithheldActivity) => void;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const { title, facts } = withheldActivityText(activity, {
    title: source => t(`common.withheldActivity.title.${source}`),
    noData: t('common.withheldActivity.noData'),
  });

  return (
    <Box padding="lg" alignItems="center" gap="base">
      <Text variant="h3" textAlign="center">
        {title}
      </Text>
      <Text variant="body-l-regular" color="textSecondary" textAlign="center">
        {facts}
      </Text>
      <Button
        variant="primary"
        placement="content"
        onPress={() => onShowHelp(activity)}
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
