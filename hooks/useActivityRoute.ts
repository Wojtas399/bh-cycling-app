import { useGarminRoute } from './useGarminRoute';
import { useIntervalsRead } from './useIntervalsRead';
import { routeQueryOptions } from '@/lib/intervalsQueries';
import type { RouteSummary } from '@/lib/route';

export type RouteSource = Pick<RouteSummary, 'activityId' | 'garminRoutePath'>;

export function useActivityRoute(source: RouteSource | null) {
  const garminRoutePath = source?.garminRoutePath ?? null;
  const intervals = useIntervalsRead({
    queryOptions: routeQueryOptions,
    args: [garminRoutePath === null ? (source?.activityId ?? null) : null],
  });
  const garmin = useGarminRoute(garminRoutePath);

  return garminRoutePath === null
    ? { query: intervals.query, refetch: intervals.refetch }
    : garmin;
}
