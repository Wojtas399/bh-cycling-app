import { useIntervalsRead } from '@/hooks/useIntervalsRead';
import {
  type ActivityOnDay,
  buildActivityDetails,
} from '@/lib/activityDetails';
import { activityDetailsQueryOptions } from '@/lib/intervalsQueries';

export function useActivityDetails(activity: ActivityOnDay | null) {
  return useIntervalsRead({
    queryOptions: activityDetailsQueryOptions,
    args: withHeartRate => [activity, withHeartRate],
    readsActivityHeartRate: true,
    select: buildActivityDetails,
    selectArgs: [],
  });
}
