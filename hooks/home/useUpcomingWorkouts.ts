import { useGarminActivities } from '@/hooks/useGarminActivities';
import { useIntervalsRead } from '@/hooks/useIntervalsRead';
import { useToday } from '@/hooks/useToday';
import { upcomingQueryOptions } from '@/lib/intervalsQueries';
import { getUpcomingItems, upcomingRange } from '@/lib/upcomingWorkouts';

export function useUpcomingWorkouts() {
  const today = useToday();
  const garminActivities = useGarminActivities(upcomingRange(today));

  return useIntervalsRead({
    queryOptions: upcomingQueryOptions,
    args: [today],
    select: getUpcomingItems,
    selectArgs: [today, garminActivities],
  });
}
