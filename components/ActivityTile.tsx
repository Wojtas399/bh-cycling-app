import { useTranslation } from 'react-i18next';
import { Pressable } from 'react-native';

import Box from '@/components/Box';
import GarminDeviceLine from '@/components/GarminDeviceLine';
import SheenSurface from '@/components/SheenSurface';
import Text from '@/components/Text';
import { useAppTheme } from '@/constants/theme';
import { activityTileContent } from '@/lib/activityTile';
import type { UnplannedActivity } from '@/lib/calendarItems';
import { Ionicons } from '@expo/vector-icons';

export interface ActivityTileProps {
  activity: UnplannedActivity;
  dayLabel?: string;
  onPress?: () => void;
}

export default function ActivityTile({
  activity,
  dayLabel,
  onPress,
}: ActivityTileProps) {
  const { t } = useTranslation();
  const theme = useAppTheme();
  const { title, icon, garminDevice, facts } = activityTileContent(activity, {
    withheldActivity: {
      title: source => t(`common.withheldActivity.title.${source}`),
      noData: t('common.withheldActivity.noData'),
    },
    load: load => t('activityTile.load', { load }),
  });

  const card = (
    <SheenSurface padding="base" testID="activity-tile">
      <Box
        flexDirection="row"
        justifyContent="space-between"
        alignItems="center"
      >
        <Box marginRight="sm">
          <Ionicons
            name={icon}
            size={16}
            color={theme.colors.workoutDone}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          />
        </Box>
        <Text variant="body-l-semibold" numberOfLines={1} style={{ flex: 1 }}>
          {title}
        </Text>
        {dayLabel !== undefined && (
          <Text variant="body-s-regular" color="textSecondary" marginLeft="sm">
            {dayLabel}
          </Text>
        )}
      </Box>

      {garminDevice !== undefined && (
        <GarminDeviceLine device={garminDevice} marginTop="xs" />
      )}

      {facts !== undefined && (
        <Text variant="body-s-regular" color="textSecondary" marginTop="xs">
          {facts}
        </Text>
      )}
    </SheenSurface>
  );

  if (!onPress) return card;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
    >
      {card}
    </Pressable>
  );
}
