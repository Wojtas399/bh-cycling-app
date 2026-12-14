import { useTranslation } from 'react-i18next';
import { Pressable } from 'react-native';

import Box from '@/components/Box';
import SheenSurface from '@/components/SheenSurface';
import Text from '@/components/Text';
import RaceMedal from '@/components/race/RaceMedal';
import type { NextRace } from '@/hooks/home/useNextRace';
import { useNoteDateLabels } from '@/hooks/useNoteDateLabels';
import { useRacePriorityStyle } from '@/hooks/useRacePriorityStyle';
import { nextRaceMeta } from '@/lib/raceLabels';
import { racePriorityNameKey } from '@/lib/racePriorityStyle';
import type { Race } from '@/lib/races';
import { sportLabel } from '@/lib/sportIcon';

export default function NextRaceCard({
  next: { race, countdown },
  onPress,
}: {
  next: NextRace;
  onPress: (race: Race) => void;
}) {
  const { t } = useTranslation();
  const dateLabels = useNoteDateLabels();
  const { color, borderColor } = useRacePriorityStyle(race.priority);
  const priorityName = t(racePriorityNameKey(race.priority));
  const meta = nextRaceMeta(race, {
    priorityName,
    sport: t(sportLabel(race.sport)),
    dateLabels,
  });
  const inDays = typeof countdown === 'number';
  const label = t('home.nextRace.accessibilityLabel', {
    priorityName,
    name: race.name,
    when: inDays
      ? t('home.nextRace.when.days', { days: countdown })
      : t(`home.nextRace.when.${countdown}`),
  });

  return (
    <Pressable
      onPress={() => onPress(race)}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
      testID="next-race-card"
    >
      <SheenSurface
        padding="base"
        flexDirection="row"
        alignItems="center"
        borderColor={borderColor}
      >
        <Box
          alignItems="center"
          justifyContent="center"
          marginRight="base"
          style={{ minWidth: 64 }}
        >
          <Text
            variant={inDays ? 'display' : 'h3'}
            color={color}
            style={{ fontVariant: ['tabular-nums'] }}
          >
            {inDays ? countdown : t(`home.nextRace.${countdown}`)}
          </Text>
          {inDays && (
            <Text variant="body-xs-medium" color="textSecondary">
              {t('home.nextRace.days')}
            </Text>
          )}
        </Box>

        <Box flex={1}>
          <Text
            variant="body-xs-medium"
            color="textSecondary"
            style={{ letterSpacing: 0.5, textTransform: 'uppercase' }}
          >
            {t('home.nextRace.eyebrow')}
          </Text>
          <Text variant="body-l-semibold" numberOfLines={2} marginTop="xs">
            {race.name}
          </Text>
          <Box flexDirection="row" alignItems="center" marginTop="xs">
            <Box marginRight="xs">
              <RaceMedal priority={race.priority} size={12} />
            </Box>
            <Text
              variant="body-s-regular"
              color="textSecondary"
              numberOfLines={1}
              style={{ flexShrink: 1 }}
            >
              {meta}
            </Text>
          </Box>
        </Box>
      </SheenSurface>
    </Pressable>
  );
}
