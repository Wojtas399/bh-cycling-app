import { useGarminActivitiesRead } from '@/hooks/useGarminActivities';
import { type IntervalsRead, useIntervalsRead } from '@/hooks/useIntervalsRead';
import {
  type ActivityDetails,
  type ActivityOnDay,
  buildActivityDetails,
} from '@/lib/activityDetails';
import { activityDetailsQueryOptions } from '@/lib/intervalsQueries';

export interface ActivityDetailsRead extends IntervalsRead<ActivityDetails> {
  garminSettled: boolean;
}

export function useActivityDetails(
  activity: ActivityOnDay | null,
): ActivityDetailsRead {
  const garmin = useGarminActivitiesRead(
    activity ? { oldest: activity.day, newest: activity.day } : null,
  );
  const read = useIntervalsRead({
    queryOptions: activityDetailsQueryOptions,
    args: withHeartRate => [activity, withHeartRate],
    readsActivityHeartRate: true,
    select: buildActivityDetails,
    selectArgs: [garmin.activities],
  });

  return { ...read, garminSettled: garmin.settled };
}
