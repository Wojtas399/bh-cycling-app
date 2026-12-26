import type { IntervalsRead } from '@/hooks/useIntervalsRead';
import type { UseQueryResult } from '@tanstack/react-query';

export function fakeIntervalsRead<TData>({
  data,
  isError = false,
}: {
  data?: TData;
  isError?: boolean;
}): IntervalsRead<TData> {
  const query = { data, isError } as unknown as UseQueryResult<TData>;

  return {
    availability: 'available',
    query,
    refetch: jest.fn(),
    healthDataConsentPrompt: null,
  };
}
