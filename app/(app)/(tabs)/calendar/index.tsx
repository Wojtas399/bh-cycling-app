import { type ReactNode, useState } from 'react';

import Box from '@/components/Box';
import GlassHeader from '@/components/GlassHeader';
import WithheldActivitySheet from '@/components/activity/WithheldActivitySheet';
import CalendarBody, {
  type CalendarBodyState,
} from '@/components/calendar/CalendarBody';
import CalendarDaySheet from '@/components/calendar/CalendarDaySheet';
import CalendarHeader from '@/components/calendar/CalendarHeader';
import CalendarMonthGrid from '@/components/calendar/CalendarMonthGrid';
import CalendarRangeArrival from '@/components/calendar/CalendarRangeArrival';
import CalendarWeekAgenda from '@/components/calendar/CalendarWeekAgenda';
import {
  type CalendarTitle,
  useCalendarLabels,
} from '@/components/calendar/useCalendarLabels';
import RaceDetailSheet from '@/components/race/RaceDetailSheet';
import { useOpenActivityDetails } from '@/hooks/activity/useOpenActivityDetails';
import { useArrivalDirection } from '@/hooks/calendar/useArrivalDirection';
import { useCalendarRaceSheet } from '@/hooks/calendar/useCalendarRaceSheet';
import type { CalendarRangeView } from '@/hooks/calendar/useCalendarRange';
import { useDaySheet } from '@/hooks/calendar/useDaySheet';
import { useMonthlyCalendar } from '@/hooks/calendar/useMonthlyCalendar';
import { useWeeklyCalendar } from '@/hooks/calendar/useWeeklyCalendar';
import { useOpenNoteDetails } from '@/hooks/note/useOpenNoteDetails';
import { useGlassHeader } from '@/hooks/useGlassHeader';
import { useIntervalsRefresh } from '@/hooks/useIntervalsRefresh';
import { useToday } from '@/hooks/useToday';
import { useWithheldActivitySheet } from '@/hooks/useWithheldActivitySheet';
import { useOpenWorkoutDetails } from '@/hooks/workout/useOpenWorkoutDetails';
import { getWeekDays } from '@/lib/calendarGrid';
import type { CalendarItemsByDate } from '@/lib/calendarItems';
import { calendarRefreshStatus } from '@/lib/calendarRefreshStatus';
import { type CalendarView, otherViewStartDate } from '@/lib/calendarView';
import type { CalendarPressTarget } from '@/lib/calendarViewModels';
import type { Note } from '@/lib/notes';

interface CalendarPlace {
  view: CalendarView;
  startDate?: Date;
  previousView?: CalendarView;
}

export default function CalendarScreen() {
  const [place, setPlace] = useState<CalendarPlace>({ view: 'monthly' });
  const today = useToday();

  function switchViewKeepingPlace(view: CalendarView, visibleRangeStart: Date) {
    if (view === place.view) return;

    setPlace({
      view,
      startDate: otherViewStartDate(place.view, visibleRangeStart, today),
      previousView: place.view,
    });
  }

  return place.view === 'monthly' ? (
    <MonthlyCalendar
      startDate={place.startDate}
      previousView={place.previousView}
      onViewChange={switchViewKeepingPlace}
    />
  ) : (
    <WeeklyCalendar
      startDate={place.startDate}
      previousView={place.previousView}
      onViewChange={switchViewKeepingPlace}
    />
  );
}

interface ViewProps {
  startDate?: Date;
  previousView?: CalendarView;
  onViewChange: (view: CalendarView, visibleRangeStart: Date) => void;
}

function MonthlyCalendar({ startDate, previousView, onViewChange }: ViewProps) {
  const labels = useCalendarLabels();
  const { month, goToPreviousMonth, goToNextMonth, ...range } =
    useMonthlyCalendar(startDate);
  const direction = useArrivalDirection(month);

  return (
    <CalendarLayout
      view="monthly"
      previousView={previousView}
      fillWithoutScrollOrPadding
      onViewChange={view => onViewChange(view, month)}
      title={labels.month(month)}
      range={range}
      onPrevious={goToPreviousMonth}
      onNext={goToNextMonth}
    >
      {({ itemsByDate, notes, onPress }) => (
        <CalendarRangeArrival rangeStart={month} direction={direction} fill>
          <CalendarMonthGrid
            month={month}
            itemsByDate={itemsByDate}
            notes={notes}
            onPress={onPress}
          />
        </CalendarRangeArrival>
      )}
    </CalendarLayout>
  );
}

function WeeklyCalendar({ startDate, previousView, onViewChange }: ViewProps) {
  const labels = useCalendarLabels();
  const { week, goToPreviousWeek, goToNextWeek, ...range } =
    useWeeklyCalendar(startDate);
  const direction = useArrivalDirection(week);

  return (
    <CalendarLayout
      view="weekly"
      previousView={previousView}
      onViewChange={view => onViewChange(view, week)}
      title={labels.week(getWeekDays(week))}
      range={range}
      onPrevious={goToPreviousWeek}
      onNext={goToNextWeek}
    >
      {({ itemsByDate, notes, onPress }) => (
        <CalendarRangeArrival rangeStart={week} direction={direction}>
          <CalendarWeekAgenda
            week={week}
            itemsByDate={itemsByDate}
            notes={notes}
            onPress={onPress}
          />
        </CalendarRangeArrival>
      )}
    </CalendarLayout>
  );
}

interface CalendarLayoutProps {
  view: CalendarView;
  previousView?: CalendarView;
  fillWithoutScrollOrPadding?: boolean;
  onViewChange: (view: CalendarView) => void;
  title: CalendarTitle;
  range: CalendarRangeView;
  onPrevious: () => void;
  onNext: () => void;
  children: (view: LoadedViewProps) => ReactNode;
}

interface LoadedViewProps {
  itemsByDate: CalendarItemsByDate;
  notes: Note[];
  onPress: (target: CalendarPressTarget) => void;
}

function CalendarLayout({
  view,
  previousView,
  fillWithoutScrollOrPadding,
  onViewChange,
  title,
  range: { availability, query, goToToday, showsToday },
  onPrevious,
  onNext,
  children,
}: CalendarLayoutProps) {
  const header = useGlassHeader('calendarTab');
  const { refreshing, refresh } = useIntervalsRefresh();
  const sheet = useDaySheet(query.data);
  const raceSheet = useCalendarRaceSheet(sheet.closeThen);
  const withheldSheet = useWithheldActivitySheet();
  const openWorkout = useOpenWorkoutDetails();
  const openActivity = useOpenActivityDetails();
  const openNote = useOpenNoteDetails();

  function openTarget(target: CalendarPressTarget) {
    switch (target.kind) {
      case 'workout':
        return openWorkout(target.workout.id);
      case 'activity':
        return openActivity({
          id: target.activity.id,
          day: target.activity.date,
        });
      case 'withheldActivity':
        return withheldSheet.open(target.activity);
      case 'race':
        return raceSheet.open(target.race);
      case 'note':
        return openNote(target.note.id);
      case 'day':
        return sheet.open(target.day);
    }
  }

  if (availability === 'unavailable') {
    return <Box flex={1} backgroundColor="bgPrimary" />;
  }

  return (
    <Box flex={1} backgroundColor="bgPrimary">
      <CalendarBody
        state={bodyStatePreferringDataOverError(query)}
        fillWithoutScrollOrPadding={fillWithoutScrollOrPadding}
        header={header}
      >
        {({ itemsByDate, notes }) =>
          children({
            itemsByDate,
            notes,
            onPress: openTarget,
          })
        }
      </CalendarBody>

      <GlassHeader onLayout={header.onLayout}>
        <Box paddingTop="sm">
          <CalendarHeader
            view={view}
            previousView={previousView}
            onViewChange={onViewChange}
            title={title}
            onPrevious={onPrevious}
            onNext={onNext}
            showTodayPill={!showsToday}
            onToday={goToToday}
            onRefresh={refresh}
            refreshStatus={calendarRefreshStatus(query, refreshing)}
          />
        </Box>
      </GlassHeader>

      <CalendarDaySheet
        visible={sheet.visible}
        day={sheet.day}
        items={sheet.items}
        notes={sheet.notes}
        isEmpty={sheet.isEmpty}
        onClose={sheet.close}
        onDismissed={sheet.onDismissed}
        onWorkoutPress={workout =>
          sheet.closeThen(() => openWorkout(workout.id))
        }
        onActivityPress={activity =>
          sheet.closeThen(() =>
            openActivity({ id: activity.id, day: activity.date }),
          )
        }
        onWithheldActivityPress={activity =>
          sheet.closeThen(() => withheldSheet.open(activity))
        }
        onRacePress={raceSheet.openFromDaySheet}
        onNotePress={note => sheet.closeThen(() => openNote(note.id))}
      />

      <RaceDetailSheet sheet={raceSheet} />
      <WithheldActivitySheet sheet={withheldSheet} />
    </Box>
  );
}

function bodyStatePreferringDataOverError(
  query: CalendarRangeView['query'],
): CalendarBodyState {
  if (query.data) {
    return { status: 'ready', data: query.data };
  }

  return query.isError ? { status: 'error' } : { status: 'loading' };
}
