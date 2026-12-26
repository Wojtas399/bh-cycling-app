import { useGarminActivities } from '@/hooks/useGarminActivities';
import { useIntervalsRead } from '@/hooks/useIntervalsRead';
import { useToday } from '@/hooks/useToday';
import { padByPairingWindow } from '@/lib/calendarItems';
import {
  selectWorkoutDetails,
  workoutDayQueryOptions,
  workoutDetailsQueryOptions,
} from '@/lib/intervalsQueries';
import { workoutDay } from '@/lib/workoutDetails';

export function useWorkoutDetails(eventId: number) {
  const today = useToday();
  const day = useIntervalsRead({
    queryOptions: workoutDayQueryOptions,
    args: withHeartRate => [eventId, withHeartRate],
    readsActivityHeartRate: true,
    select: workoutDay,
    selectArgs: [eventId],
  }).query.data;
  const garminActivities = useGarminActivities(
    day ? padByPairingWindow({ oldest: day, newest: day }) : null,
  );

  return useIntervalsRead({
    queryOptions: workoutDetailsQueryOptions,
    args: withHeartRate => [eventId, withHeartRate],
    readsActivityHeartRate: true,
    select: selectWorkoutDetails,
    selectArgs: [eventId, today, garminActivities],
  });
}
