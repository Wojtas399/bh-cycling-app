import { reportError } from './errorReporting';
import { handleIntervalsAuthError } from './handleIntervalsAuthError';
import { ignoreFailure } from './ignoreFailure';
import { IntervalsAuthError, isForbiddenError } from './intervalsApi';
import { isExpectedError } from './isExpectedError';
import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';

declare module '@tanstack/react-query' {
  interface Register {
    mutationMeta: { handlesForbidden?: boolean };
  }
}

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
      onError: (error, _variables, _onMutateResult, mutation) => {
        routeIntervalsAuthError(error);

        const handledForbidden =
          mutation.meta?.handlesForbidden === true && isForbiddenError(error);

        if (!isExpectedError(error) && !handledForbidden) {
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
