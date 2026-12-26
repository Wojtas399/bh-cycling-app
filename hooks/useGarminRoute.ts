import { useHealthDataConsent } from './useHealthDataConsent';
import { useRefetchQuery } from './useRefetchQuery';
import { auth } from '@/lib/firebase';
import { garminRouteQueryOptions } from '@/lib/garminFiles';
import { useQuery } from '@tanstack/react-query';

export function useGarminRoute(path: string | null) {
  const consent = useHealthDataConsent();
  const uid = auth().currentUser?.uid ?? null;
  const readsGarmin = !consent.loading && consent.hasCurrentRecord;
  const options = garminRouteQueryOptions(readsGarmin ? uid : null, path);
  const query = useQuery(options);
  const refetch = useRefetchQuery(options.queryKey);

  return { query, refetch };
}
