import { reportError } from './errorReporting';
import { handleIntervalsAuthError } from './handleIntervalsAuthError';
import { ignoreFailure } from './ignoreFailure';
import { IntervalsAuthError, isForbiddenError } from './intervalsApi';
import { isExpectedError } from './isExpectedError';
import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';

const KEPT_FOR_THE_SESSION_UNTIL_REFRESHED = {
  staleTime: Infinity,
  gcTime: Infinity,
  refetchOnWindowFocus: false,
  refetchOnReconnect: false,
} as const;

export function createQueryClient(): QueryClient {
  function routeIntervalsAuthError(error: unknown): void {
    if (error instanceof IntervalsAuthError) {
      ignoreFailure(() => handleIntervalsAuthError(client));
    }
  }

  const client: QueryClient = new QueryClient({
    queryCache: new QueryCache({
      onError: error => {
        routeIntervalsAuthError(error);

        if (!isExpectedError(error)) reportError(error);
      },
    }),
    mutationCache: new MutationCache({
      onError: error => {
        routeIntervalsAuthError(error);

        if (!isExpectedError(error) && !isForbiddenError(error)) {
          reportError(error);
        }
      },
    }),
    defaultOptions: {
      queries: {
        ...KEPT_FOR_THE_SESSION_UNTIL_REFRESHED,
        retry: false,
      },
      mutations: {
        retry: false,
      },
    },
  });

  return client;
}

export const queryClient = createQueryClient();
