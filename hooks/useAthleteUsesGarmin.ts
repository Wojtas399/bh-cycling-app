import { useIntervalsRead } from '@/hooks/useIntervalsRead';
import { useToday } from '@/hooks/useToday';
import { usesGarminQueryOptions } from '@/lib/intervalsQueries';

export function useAthleteUsesGarmin(): { usesGarmin: boolean } {
  const today = useToday();
  const { query } = useIntervalsRead({
    queryOptions: usesGarminQueryOptions,
    args: [today],
  });

  return { usesGarmin: query.data === true };
}
