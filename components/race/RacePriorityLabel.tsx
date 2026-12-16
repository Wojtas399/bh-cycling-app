import { useTranslation } from 'react-i18next';

import Box from '@/components/Box';
import Text from '@/components/Text';
import RaceMedal from '@/components/race/RaceMedal';
import { racePriorityNameKey } from '@/lib/racePriorityStyle';
import type { RacePriority } from '@/lib/races';

export default function RacePriorityLabel({
  priority,
}: {
  priority: RacePriority;
}) {
  const { t } = useTranslation();

  return (
    <Box flexDirection="row" alignItems="center">
      <Box marginRight="xs">
        <RaceMedal priority={priority} size={14} />
      </Box>
      <Text variant="body-s-regular" color="textSecondary">
        {t(racePriorityNameKey(priority))}
      </Text>
    </Box>
  );
}
