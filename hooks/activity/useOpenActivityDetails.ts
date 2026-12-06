import { useCallback } from 'react';

import type { ActivityOnDay } from '@/lib/activityDetails';
import { useRouter } from 'expo-router';

export function useOpenActivityDetails(): (activity: ActivityOnDay) => void {
  const router = useRouter();

  return useCallback(
    ({ id, day }: ActivityOnDay) =>
      router.push({
        pathname: '/activity/[id]',
        params: { id, day },
      }),
    [router],
  );
}
