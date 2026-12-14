import { useTranslation } from 'react-i18next';
import { Pressable } from 'react-native';

import Box from '@/components/Box';
import GarminDeviceLine from '@/components/GarminDeviceLine';
import SheenSurface from '@/components/SheenSurface';
import Text from '@/components/Text';
import WorkoutProfile from '@/components/WorkoutProfile';
import WorkoutStatusDot from '@/components/WorkoutStatusDot';
import { formatDuration } from '@/lib/formatDuration';
import { statusGlow } from '@/lib/statusGlow';
import type { WorkoutBlock } from '@/lib/workoutProfile';
import type { CalendarWorkout, WorkoutStatus } from '@/lib/workoutStatus';

export interface WorkoutTileProps {
  title: string;
  dayLabel?: string;
  status?: WorkoutStatus;
  garminDevice?: string;
  durationSeconds?: number;
  blocks?: WorkoutBlock[];
  completedWithWithheldActivity?: CalendarWorkout['completedWithWithheldActivity'];
  onPress?: () => void;
}

export default function WorkoutTile({
  title,
  dayLabel,
  status,
  garminDevice,
  durationSeconds,
  blocks = [],
  completedWithWithheldActivity = null,
  onPress,
}: WorkoutTileProps) {
  const { t } = useTranslation();
  const card = (
    <SheenSurface
      padding="base"
      glow={status === undefined ? null : statusGlow(status)}
    >
      <Box
        flexDirection="row"
        justifyContent="space-between"
        alignItems="center"
      >
        {status !== undefined && (
          <Box marginRight="sm">
            <WorkoutStatusDot status={status} size={8} />
          </Box>
        )}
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

      {durationSeconds !== undefined && (
        <Text
          variant="body-s-regular"
          color="textSecondary"
          marginTop="xs"
          testID="workout-tile-duration"
        >
          {formatDuration(durationSeconds)}
        </Text>
      )}

      {completedWithWithheldActivity && (
        <Text variant="body-s-regular" color="textSecondary" marginTop="xs">
          {t(
            `common.withheldActivity.title.${completedWithWithheldActivity.source}`,
          )}
        </Text>
      )}

      {blocks.length > 0 && (
        <Box marginTop="md">
          <WorkoutProfile blocks={blocks} />
        </Box>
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
