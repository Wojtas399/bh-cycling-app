import { useGarminActivities } from '@/hooks/useGarminActivities';
import { useIntervalsRead } from '@/hooks/useIntervalsRead';
import {
  type ActivityOnDay,
  buildActivityDetails,
} from '@/lib/activityDetails';
import { activityDetailsQueryOptions } from '@/lib/intervalsQueries';

export function useActivityDetails(activity: ActivityOnDay | null) {
  const garminActivities = useGarminActivities(
    activity ? { oldest: activity.day, newest: activity.day } : null,
  );

  return useIntervalsRead({
    queryOptions: activityDetailsQueryOptions,
    args: withHeartRate => [activity, withHeartRate],
    readsActivityHeartRate: true,
    select: buildActivityDetails,
    selectArgs: [garminActivities],
  });
}
