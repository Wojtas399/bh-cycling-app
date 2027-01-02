import { garminConnectAppIconQueryOptions } from '@/lib/garminConnectAppIcon';
import { useQuery } from '@tanstack/react-query';

export function useGarminConnectAppIcon(): string | undefined {
  return useQuery(garminConnectAppIconQueryOptions).data;
}
