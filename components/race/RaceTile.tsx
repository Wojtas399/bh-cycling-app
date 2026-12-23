import { useTranslation } from 'react-i18next';
import { Pressable } from 'react-native';

import Box from '@/components/Box';
import SheenSurface from '@/components/SheenSurface';
import Text from '@/components/Text';
import WorkoutStatusDot from '@/components/WorkoutStatusDot';
import RaceMedal from '@/components/race/RaceMedal';
import { useAppTheme } from '@/constants/theme';
import { useRacePriorityStyle } from '@/hooks/useRacePriorityStyle';
import type { RaceItem } from '@/lib/calendarItems';
import { raceItemMeta, raceTileLabel } from '@/lib/raceLabels';
import { racePriorityNameKey } from '@/lib/racePriorityStyle';
import { sportIcon, sportLabel } from '@/lib/sportIcon';
import { statusGlow } from '@/lib/statusGlow';
import { Ionicons } from '@expo/vector-icons';

export interface RaceTileProps {
  item: RaceItem;
  dayLabel?: string;
  onPress?: () => void;
}

export default function RaceTile({ item, dayLabel, onPress }: RaceTileProps) {
  const { t } = useTranslation();
  const theme = useAppTheme();
  const { race } = item;
  const { borderColor } = useRacePriorityStyle(race.priority);
  const priorityName = t(racePriorityNameKey(race.priority));
  const sport = t(sportLabel(race.sport));
  const completed = item.activity !== undefined;
  const label = raceTileLabel(item, {
    priorityName,
    sport,
    completed: t('race.completed'),
  });

  const tile = (
    <SheenSurface
      padding="base"
      borderColor={borderColor}
      glow={completed ? statusGlow('completed') : null}
    >
      <Box flexDirection="row" alignItems="center">
        <Box marginRight="xs">
          <RaceMedal priority={race.priority} size={14} />
        </Box>
        <Text
          variant="body-s-regular"
          color="textSecondary"
          numberOfLines={1}
          style={{ flex: 1 }}
        >
          {priorityName}
        </Text>
        {dayLabel !== undefined && (
          <Text variant="body-s-regular" color="textSecondary" marginLeft="sm">
            {dayLabel}
          </Text>
        )}
      </Box>
      <Box flexDirection="row" alignItems="center" marginTop="xs">
        {completed && (
          <Box marginRight="sm">
            <WorkoutStatusDot status="completed" size={8} />
          </Box>
        )}
        <Text variant="body-l-semibold" numberOfLines={1} style={{ flex: 1 }}>
          {race.name}
        </Text>
      </Box>
      <Box flexDirection="row" alignItems="center" marginTop="xs">
        <Box marginRight="xs">
          <Ionicons
            name={sportIcon(race.sport)}
            size={14}
            color={theme.colors.textSecondary}
          />
        </Box>
        <Text
          variant="body-s-regular"
          color="textSecondary"
          numberOfLines={1}
          style={{ flexShrink: 1 }}
        >
          {raceItemMeta(item, sport)}
        </Text>
      </Box>
    </SheenSurface>
  );

  if (!onPress) {
    return (
      <Box accessible accessibilityLabel={label} testID="race-tile">
        {tile}
      </Box>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
      testID="race-tile"
    >
      {tile}
    </Pressable>
  );
}
