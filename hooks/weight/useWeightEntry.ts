import { useRef, useState } from 'react';
import { useFormState, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Alert, Keyboard } from 'react-native';

import {
  type WeightEntryInput,
  type WeightEntryValues,
  weightEntrySchema,
} from './weightEntrySchema';
import { type FormBinding, noServerErrorOnAnyField } from '@/hooks/formBinding';
import { useAppForm } from '@/hooks/useAppForm';
import { useHealthDataConsent } from '@/hooks/useHealthDataConsent';
import { useIntervalsAuth } from '@/hooks/useIntervalsAuth';
import { useIntervalsAvailability } from '@/hooks/useIntervalsAvailability';
import { useIntervalsRead } from '@/hooks/useIntervalsRead';
import { usePreferences } from '@/hooks/usePreferences';
import { useRelativeDayLabels } from '@/hooks/useRelativeDayLabels';
import { useToday } from '@/hooks/useToday';
import {
  IntervalsAuthError,
  type Kilograms,
  isForbiddenError,
  updateWellnessWeight,
} from '@/lib/intervalsApi';
import { intervalsKeys, weightQueryOptions } from '@/lib/intervalsQueries';
import { afterKeyboardHides } from '@/lib/keyboard';
import {
  type LocalDateString,
  addDays,
  fromLocalDateString,
  toLocalDateString,
} from '@/lib/localDate';
import { formatDayMonth } from '@/lib/noteDates';
import { formatRelativeDay } from '@/lib/relativeDay';
import { toast } from '@/lib/toast';
import {
  changesStoredWeight,
  formatWeight,
  measurementOn,
  weightEntryPlaceholder,
  weightEntryPrefill,
  weightReadWindow,
} from '@/lib/weight';
import { useMutation, useQueryClient } from '@tanstack/react-query';

const FOLLOW_THE_DAY_KEEPING_WHAT_WAS_TYPED = {
  keepDirtyValues: true,
  keepErrors: true,
  keepIsSubmitted: true,
  keepSubmitCount: true,
} as const;

const START_AFRESH = {
  keepDirtyValues: false,
  keepErrors: false,
  keepIsSubmitted: false,
  keepSubmitCount: false,
} as const;

interface WeightWrite {
  date: LocalDateString;
  kilograms: Kilograms | null;
}

export type WeightEntry = ReturnType<typeof useWeightEntry>;

export function useWeightEntry() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { availability, credentials } = useIntervalsAvailability();
  const { canWriteWeight } = useHealthDataConsent();
  const { handleConnect, connecting } = useIntervalsAuth();
  const today = useToday();
  const dateLabels = useRelativeDayLabels();
  const { weightEnabled } = usePreferences();
  const read = useIntervalsRead({
    queryOptions: weightQueryOptions,
    args: [today, weightEnabled],
    readsHealthData: true,
  });
  const measurements = read.query.data;
  const [visible, setVisible] = useState(false);
  const [day, setDay] = useState(today);
  const afterDismiss = useRef<(() => void) | null>(null);

  const stored = measurementOn(measurements, day);
  const replaced = stored && {
    date: stored.date,
    shown: {
      weight: formatWeight(stored.kilograms),
      date: formatDayMonth(stored.date, today, dateLabels.monthsShort),
    },
  };
  const { control, setFocus, handleSubmit, reset } = useAppForm(
    weightEntrySchema,
    {
      values: { weight: weightEntryPrefill(measurements, day) },
      resetOptions: FOLLOW_THE_DAY_KEEPING_WHAT_WAS_TYPED,
    },
  );

  const writing = useMutation({
    meta: { handlesForbidden: true },
    mutationFn: async ({ date, kilograms }: WeightWrite) => {
      if (!credentials) throw new IntervalsAuthError();

      await updateWellnessWeight(
        credentials.accessToken,
        credentials.athleteId,
        date,
        kilograms,
      );

      return credentials.athleteId;
    },
    onSuccess: (athleteId, { kilograms }) => {
      const confirm = () =>
        toast.success(
          t(kilograms === null ? 'weight.entry.deleted' : 'weight.entry.saved'),
        );

      void queryClient.invalidateQueries({
        queryKey: intervalsKeys.weights(athleteId),
      });

      if (visible) {
        closeThen(confirm);
      } else {
        confirm();
      }
    },
  });
  const busy = writing.isPending;
  const writesDeletion = writing.variables?.kilograms === null;
  const deleting = busy && writesDeletion;
  const access = writeAccess(
    availability === 'unavailable' ||
      writing.error instanceof IntervalsAuthError,
    canWriteWeight && !isForbiddenError(writing.error),
  );
  const granted = access === 'granted';

  const weight = useWatch({ control, name: 'weight' });
  const { errors } = useFormState({ control, name: 'weight' });

  const form: FormBinding<WeightEntryInput, WeightEntryValues> = {
    control,
    setFocus,
    busy,
    onFieldChange: () => writing.reset(),
    serverError: noServerErrorOnAnyField,
  };

  const canPickEarlierDay = !busy && day > weightReadWindow(today).oldest;
  const canPickLaterDay = !busy && day < today;
  const canSave =
    granted &&
    !busy &&
    !errors.weight &&
    changesStoredWeight(weight, stored?.kilograms ?? null);
  const canDelete = granted && replaced !== null;

  function open() {
    afterDismiss.current = null;
    writing.reset();
    reset({ weight: weightEntryPrefill(measurements, today) }, START_AFRESH);
    setDay(today);
    setVisible(true);
  }

  function close() {
    setVisible(false);
  }

  function closeThen(action: () => void) {
    afterDismiss.current = action;
    setVisible(false);
  }

  function onDismissed() {
    const action = afterDismiss.current;

    afterDismiss.current = null;
    action?.();
  }

  async function submit() {
    Keyboard.dismiss();

    if (busy || !granted) return;

    await handleSubmit(({ weight: kilograms }) =>
      writing.mutate({ date: day, kilograms }),
    )();
  }

  function confirmDelete() {
    if (!canDelete || busy) return;

    const { date, shown } = replaced;

    afterKeyboardHides(() =>
      Alert.alert(t('weight.entry.deleteConfirm.title', shown), undefined, [
        { text: t('weight.entry.deleteConfirm.cancel'), style: 'cancel' },
        {
          text: t('weight.entry.deleteConfirm.confirm'),
          style: 'destructive',
          onPress: () => writing.mutate({ date, kilograms: null }),
        },
      ]),
    );
  }

  function writeFailure(): string {
    if (!writing.error || !granted) return '';

    return t(
      writesDeletion ? 'weight.entry.deleteFailed' : 'weight.entry.saveFailed',
    );
  }

  function authorizeAgain() {
    writing.reset();
    handleConnect();
  }

  function pickDay(picked: LocalDateString) {
    reset(
      { weight: weightEntryPrefill(measurements, picked) },
      FOLLOW_THE_DAY_KEEPING_WHAT_WAS_TYPED,
    );
    setDay(picked);
  }

  function pickEarlierDay() {
    if (canPickEarlierDay) pickDay(dayAfter(day, -1));
  }

  function pickLaterDay() {
    if (canPickLaterDay) pickDay(dayAfter(day, 1));
  }

  return {
    visible,
    open,
    close,
    onDismissed,
    form,
    day,
    dayLabel: formatRelativeDay(day, today, dateLabels),
    canPickEarlierDay,
    canPickLaterDay,
    pickEarlierDay,
    pickLaterDay,
    placeholder: stored ? null : weightEntryPlaceholder(measurements, today),
    replaces: replaced && t('weight.entry.replaces', replaced.shown),
    canSave,
    canDelete,
    busy,
    saving: busy && !deleting,
    deleting,
    submit,
    confirmDelete,
    formError: writeFailure(),
    access,
    authorizeAgain,
    authorizing: connecting,
  };
}

type WeightWriteAccess = 'granted' | 'needsWriteAccess' | 'needsReconnect';

function writeAccess(
  needsReconnect: boolean,
  grantsWrite: boolean,
): WeightWriteAccess {
  if (needsReconnect) return 'needsReconnect';

  return grantsWrite ? 'granted' : 'needsWriteAccess';
}

function dayAfter(day: LocalDateString, days: number): LocalDateString {
  return toLocalDateString(addDays(fromLocalDateString(day), days));
}
