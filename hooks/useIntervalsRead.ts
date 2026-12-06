import {
  type HealthDataConsentView,
  useHealthDataConsent,
} from './useHealthDataConsent';
import {
  type IntervalsAvailability,
  useIntervalsAvailability,
} from './useIntervalsAvailability';
import { useRefetchQuery } from './useRefetchQuery';
import { useStableSelect } from './useStableSelect';
import { bindSelectArgs } from '@/lib/bindSelectArgs';
import type { HealthDataConsentPrompt } from '@/lib/healthDataConsent';
import { isForbiddenError } from '@/lib/intervalsApi';
import type { IntervalsCredentials } from '@/lib/intervalsQueries';
import {
  type DefaultError,
  type QueryKey,
  type UseQueryOptions,
  type UseQueryResult,
  useQuery,
} from '@tanstack/react-query';

type QueryOptionsFactory<
  Args extends unknown[],
  TQueryFnData,
  TData,
  TQueryKey extends QueryKey,
> = (
  credentials: IntervalsCredentials | null,
  ...args: Args
) => UseQueryOptions<TQueryFnData, DefaultError, TData, TQueryKey>;

type SelectingQueryOptionsFactory<
  Args extends unknown[],
  TQueryFnData,
  TData,
  TQueryKey extends QueryKey,
> = QueryOptionsFactory<
  [...Args, select: (stored: TQueryFnData) => TData],
  TQueryFnData,
  TData,
  TQueryKey
>;

type StoredSelect<TQueryFnData, TData, SelectArgs extends unknown[]> = (
  stored: TQueryFnData,
  ...selectArgs: SelectArgs
) => TData;

type ReadArgs<Args extends unknown[]> =
  | { args: Args; readsActivityHeartRate?: never }
  | {
      args: (withHeartRate: boolean) => [...Args];
      readsActivityHeartRate: true;
    };

type UnselectedRead<
  Args extends unknown[],
  TQueryFnData,
  TData,
  TQueryKey extends QueryKey,
> = ReadArgs<Args> & {
  queryOptions: QueryOptionsFactory<Args, TQueryFnData, TData, TQueryKey>;
  readsHealthData?: true;
};

type SelectedRead<
  Args extends unknown[],
  TQueryFnData,
  TData,
  TQueryKey extends QueryKey,
  SelectArgs extends unknown[],
> = ReadArgs<Args> & {
  queryOptions: SelectingQueryOptionsFactory<
    Args,
    TQueryFnData,
    TData,
    TQueryKey
  >;
  select: StoredSelect<TQueryFnData, TData, SelectArgs>;
  selectArgs: SelectArgs;
  readsHealthData?: true;
};

export interface IntervalsRead<TData> {
  availability: IntervalsAvailability;
  query: UseQueryResult<TData>;
  refetch: () => Promise<void>;
  healthDataConsentPrompt: HealthDataConsentPrompt | null;
}

type SelectBinding<
  Args extends unknown[],
  TQueryFnData,
  TData,
  TQueryKey extends QueryKey,
  SelectArgs extends unknown[],
> =
  | [
      kind: 'unselected',
      queryOptions: QueryOptionsFactory<Args, TQueryFnData, TData, TQueryKey>,
    ]
  | [
      kind: 'selected',
      queryOptions: SelectingQueryOptionsFactory<
        Args,
        TQueryFnData,
        TData,
        TQueryKey
      >,
      select: StoredSelect<TQueryFnData, TData, SelectArgs>,
      ...selectArgs: SelectArgs,
    ];

function selectBindingOf<
  Args extends unknown[],
  TQueryFnData,
  TData,
  TQueryKey extends QueryKey,
  SelectArgs extends unknown[],
>(
  read:
    | UnselectedRead<Args, TQueryFnData, TData, TQueryKey>
    | SelectedRead<Args, TQueryFnData, TData, TQueryKey, SelectArgs>,
): SelectBinding<Args, TQueryFnData, TData, TQueryKey, SelectArgs> {
  return 'select' in read
    ? ['selected', read.queryOptions, read.select, ...read.selectArgs]
    : ['unselected', read.queryOptions];
}

function argsOf<Args extends unknown[]>(
  read: ReadArgs<Args>,
  consent: HealthDataConsentView,
): Args {
  return read.readsActivityHeartRate
    ? read.args(consent.hasCurrentRecord)
    : read.args;
}

function awaitsHealthDataConsent(
  read: { readsHealthData?: true; readsActivityHeartRate?: true },
  consent: HealthDataConsentView,
): boolean {
  if (read.readsHealthData && (consent.loading || consent.state !== 'given')) {
    return true;
  }

  return read.readsActivityHeartRate === true && consent.loading;
}

function consentPromptFor(
  consent: HealthDataConsentView,
  error: unknown,
): HealthDataConsentPrompt | null {
  if (consent.loading) return null;

  if (consent.state !== 'given') return consent.state;

  return isForbiddenError(error) ? 'needsReauthorization' : null;
}

function bindSelectToQueryOptions<
  Args extends unknown[],
  TQueryFnData,
  TData,
  TQueryKey extends QueryKey,
  SelectArgs extends unknown[],
>(
  ...binding: SelectBinding<Args, TQueryFnData, TData, TQueryKey, SelectArgs>
): QueryOptionsFactory<Args, TQueryFnData, TData, TQueryKey> {
  if (binding[0] === 'unselected') return binding[1];

  const [, queryOptions, select, ...selectArgs] = binding;
  const selectStored = bindSelectArgs(select, ...selectArgs);

  return (credentials, ...args) =>
    queryOptions(credentials, ...args, selectStored);
}

export function useIntervalsRead<
  Args extends unknown[],
  TQueryFnData,
  TData,
  TQueryKey extends QueryKey,
>(
  read: UnselectedRead<Args, TQueryFnData, TData, TQueryKey>,
): IntervalsRead<TData>;
export function useIntervalsRead<
  Args extends unknown[],
  TQueryFnData,
  TData,
  TQueryKey extends QueryKey,
  SelectArgs extends unknown[],
>(
  read: SelectedRead<Args, TQueryFnData, TData, TQueryKey, SelectArgs>,
): IntervalsRead<TData>;
export function useIntervalsRead<
  Args extends unknown[],
  TQueryFnData,
  TData,
  TQueryKey extends QueryKey,
  SelectArgs extends unknown[],
>(
  read:
    | UnselectedRead<Args, TQueryFnData, TData, TQueryKey>
    | SelectedRead<Args, TQueryFnData, TData, TQueryKey, SelectArgs>,
): IntervalsRead<TData> {
  const { availability, credentials } = useIntervalsAvailability();
  const consent = useHealthDataConsent();
  const queryOptionsWithStableSelect = useStableSelect(
    bindSelectToQueryOptions,
    ...selectBindingOf(read),
  );
  const options = queryOptionsWithStableSelect(
    awaitsHealthDataConsent(read, consent) ? null : credentials,
    ...argsOf(read, consent),
  );
  const query = useQuery(options);
  const refetch = useRefetchQuery(options.queryKey);

  return {
    availability,
    query,
    refetch,
    healthDataConsentPrompt: read.readsHealthData
      ? consentPromptFor(consent, query.error)
      : null,
  };
}
