import { useTranslation } from 'react-i18next';
import { Pressable } from 'react-native';

import Box from '@/components/Box';
import Text from '@/components/Text';
import WorkoutDetailsCard from '@/components/workout/WorkoutDetailsCard';
import { useAppTheme } from '@/constants/theme';
import {
  type WithheldActivity,
  withheldActivityText,
} from '@/lib/withheldActivity';
import { Ionicons } from '@expo/vector-icons';

export interface WorkoutWithheldActivityCardProps {
  activity: WithheldActivity;
  onShowHelp: () => void;
}

export default function WorkoutWithheldActivityCard({
  activity,
  onShowHelp,
}: WorkoutWithheldActivityCardProps) {
  const { t } = useTranslation(undefined, {
    keyPrefix: 'workoutDetails.withheldActivity',
  });
  const { t: tWithheld } = useTranslation(undefined, {
    keyPrefix: 'common.withheldActivity',
  });
  const theme = useAppTheme();
  const { title, facts } = withheldActivityText(activity, {
    title: source => tWithheld(`title.${source}`),
    noData: tWithheld('noData'),
  });

  return (
    <WorkoutDetailsCard title={t('title')}>
      <Pressable
        onPress={onShowHelp}
        accessibilityRole="button"
        style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
      >
        <Box flexDirection="row" alignItems="center" gap="sm">
          <Ionicons
            name="cloud-download-outline"
            size={18}
            color={theme.colors.textSecondary}
          />
          <Text variant="body-l-semibold">{title}</Text>
        </Box>
        <Text variant="body-s-regular" color="textSecondary" marginTop="xs">
          {facts}
        </Text>
        <Box
          flexDirection="row"
          alignItems="center"
          justifyContent="space-between"
          marginTop="md"
          paddingTop="md"
          borderTopWidth={1}
          borderColor="borderDefault"
        >
          <Text variant="body-s-medium">{tWithheld('showHelp')}</Text>
          <Ionicons
            name="chevron-forward"
            size={18}
            color={theme.colors.textTertiary}
          />
        </Box>
      </Pressable>
    </WorkoutDetailsCard>
  );
}
