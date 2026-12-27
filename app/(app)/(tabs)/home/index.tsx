import { useTranslation } from 'react-i18next';
import { ActivityIndicator, RefreshControl, ScrollView } from 'react-native';

import Box from '@/components/Box';
import CalendarItemTile from '@/components/CalendarItemTile';
import GlassHeader from '@/components/GlassHeader';
import IntervalsConnectPrompt from '@/components/IntervalsConnectPrompt';
import NoteCard from '@/components/NoteCard';
import Text from '@/components/Text';
import WithheldActivitySheet from '@/components/activity/WithheldActivitySheet';
import HomeCardsAboveList from '@/components/home/HomeCardsAboveList';
import HomeCardsBelowList from '@/components/home/HomeCardsBelowList';
import RaceDetailSheet from '@/components/race/RaceDetailSheet';
import WeightEntrySheet from '@/components/weight/WeightEntrySheet';
import { useAppTheme } from '@/constants/theme';
import { useOpenActivityDetails } from '@/hooks/activity/useOpenActivityDetails';
import { type UpcomingList, useHomeView } from '@/hooks/home/useHomeView';
import { useOpenNoteDetails } from '@/hooks/note/useOpenNoteDetails';
import { useGlassHeader } from '@/hooks/useGlassHeader';
import { useIntervalsRefresh } from '@/hooks/useIntervalsRefresh';
import { useRaceSheet } from '@/hooks/useRaceSheet';
import { useWithheldActivitySheet } from '@/hooks/useWithheldActivitySheet';
import { useWeightEntry } from '@/hooks/weight/useWeightEntry';
import { useOpenWorkoutDetails } from '@/hooks/workout/useOpenWorkoutDetails';
import { upcomingItemKey } from '@/lib/upcomingWorkouts';

export default function HomeScreen() {
  const { t } = useTranslation(undefined, {
    keyPrefix: 'home.upcomingWorkouts',
  });
  const { t: tTabs } = useTranslation(undefined, { keyPrefix: 'tabs' });
  const theme = useAppTheme();
  const header = useGlassHeader('tab');
  const { refreshing, refresh } = useIntervalsRefresh();
  const openWorkout = useOpenWorkoutDetails();
  const openActivity = useOpenActivityDetails();
  const openNote = useOpenNoteDetails();
  const raceSheet = useRaceSheet();
  const withheldSheet = useWithheldActivitySheet();
  const weightEntry = useWeightEntry();
  const { availability, view } = useHomeView(weightEntry.open);

  function upcomingList(list: UpcomingList) {
    if (list.status === 'loading') {
      return (
        <Box marginTop="md" testID="upcoming-workouts-loading">
          <ActivityIndicator color={theme.colors.textPrimary} />
        </Box>
      );
    }

    if (list.items.length === 0) {
      return (
        <Text variant="body-l-regular" color="textSecondary" marginTop="md">
          {t('empty')}
        </Text>
      );
    }

    return list.items.map(item => (
      <Box key={upcomingItemKey(item)} marginTop="md">
        {item.kind === 'note' ? (
          <NoteCard
            note={item.note}
            when={t(item.dayLabel)}
            onPress={() => openNote(item.note.id)}
          />
        ) : (
          <CalendarItemTile
            item={item}
            dayLabel={t(item.dayLabel)}
            onWorkoutPress={workout => openWorkout(workout.id)}
            onActivityPress={activity =>
              openActivity({ id: activity.id, day: activity.date })
            }
            onWithheldActivityPress={withheldSheet.open}
            onRacePress={raceSheet.open}
          />
        )}
      </Box>
    ));
  }

  function body() {
    if (availability === 'unavailable') return <IntervalsConnectPrompt />;

    if (view.status === 'listFailed') return null;

    return (
      <Box gap="xl">
        <HomeCardsAboveList
          consentPrompt={view.consentPrompt}
          fitness={view.fitness}
          nextRace={view.nextRace}
          onRacePress={raceSheet.open}
        />

        <Box>
          <Text variant="h2">{t('title')}</Text>
          {upcomingList(view.list)}
        </Box>

        <HomeCardsBelowList
          wellness={view.wellness}
          weight={view.weight}
          onEnterWeight={view.onEnterWeight}
        />
      </Box>
    );
  }

  return (
    <Box flex={1} backgroundColor="bgPrimary">
      <ScrollView
        {...header.scrollViewProps}
        contentContainerStyle={{
          paddingHorizontal: theme.spacing.md,
          paddingTop: header.scrollInsetTop + theme.spacing.md,
          paddingBottom: theme.spacing.xl,
        }}
        refreshControl={
          availability === 'available' ? (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={refresh}
              tintColor={theme.colors.textSecondary}
              progressViewOffset={header.scrollInsetTop}
            />
          ) : undefined
        }
      >
        {body()}
      </ScrollView>

      <GlassHeader onLayout={header.onLayout}>
        <Box paddingHorizontal="md" paddingTop="sm" paddingBottom="md">
          <Text variant="h2">{tTabs('home')}</Text>
        </Box>
      </GlassHeader>

      <RaceDetailSheet sheet={raceSheet} />
      <WithheldActivitySheet sheet={withheldSheet} />
      <WeightEntrySheet entry={weightEntry} />
    </Box>
  );
}
