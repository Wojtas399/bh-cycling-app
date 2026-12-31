import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import { auth, functions } from '@/lib/firebase';
import { getErrorCode } from '@/lib/getErrorCode';
import { ignoreFailure } from '@/lib/ignoreFailure';
import { signOutAndClear } from '@/lib/signOutAndClear';
import { toast } from '@/lib/toast';
import { useMutation } from '@tanstack/react-query';

const DOUBLE_TAP_MS = 700;
const WARNING_READ_MS = 1200;

const SESSION_ENDED_CODES = ['unauthenticated', 'functions/unauthenticated'];

async function keepPassword(): Promise<void> {
  await functions().httpsCallable('confirmPassword')();
  await auth().currentUser?.getIdToken(true);
}

async function removeForeignPassword(): Promise<
  'removed' | 'signInAgainFirst'
> {
  try {
    await functions().httpsCallable('removeForeignPassword')();

    return 'removed';
  } catch (e) {
    if (SESSION_ENDED_CODES.includes(getErrorCode(e))) {
      return 'signInAgainFirst';
    }

    throw e;
  }
}

function isWithin(durationMs: number, sinceMs: number): boolean {
  return Date.now() - sinceMs < durationMs;
}

interface Warning {
  title: string;
  body: string;
  cancel: string;
  confirm: string;
  onConfirm: () => void;
}

function warnUntilRead(warning: Warning) {
  const shownAt = Date.now();

  const onceRead = (act?: () => void) => () => {
    if (isWithin(WARNING_READ_MS, shownAt)) warnUntilRead(warning);
    else act?.();
  };

  Alert.alert(warning.title, warning.body, [
    { text: warning.cancel, style: 'cancel', onPress: onceRead() },
    {
      text: warning.confirm,
      style: 'destructive',
      onPress: onceRead(warning.onConfirm),
    },
  ]);
}

export function useConfirmPassword() {
  const { t } = useTranslation(undefined, { keyPrefix: 'confirmPassword' });

  const keepSentAt = useRef(0);

  const showError = () => toast.error(t('error'));

  const keep = useMutation({
    mutationFn: keepPassword,
    onError: showError,
  });

  const remove = useMutation({
    mutationFn: removeForeignPassword,
    onSuccess: async outcome => {
      if (outcome === 'removed') toast.success(t('passwordRemoved'));
      else toast.warning(t('signInAgainFirst'));

      await signOutAndClear();
    },
    onError: showError,
  });

  const busy = keep.isPending || remove.isPending;

  function handleMine() {
    if (busy || isWithin(DOUBLE_TAP_MS, keepSentAt.current)) return;

    keepSentAt.current = Date.now();
    keep.mutate();
  }

  function handleNotMine() {
    if (busy) return;

    warnUntilRead({
      title: t('confirmTitle'),
      body: t('confirmBody'),
      cancel: t('cancelButton'),
      confirm: t('confirmButton'),
      onConfirm: () => remove.mutate(),
    });
  }

  function handleSignOut() {
    if (busy) return;

    return ignoreFailure(signOutAndClear);
  }

  return {
    email: auth().currentUser?.email ?? '',
    busy,
    handleMine,
    handleNotMine,
    handleSignOut,
  };
}
