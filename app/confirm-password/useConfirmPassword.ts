import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import { resetOtherSubmissions } from '@/hooks/formSubmissions';
import { auth, functions } from '@/lib/firebase';
import { getErrorCode } from '@/lib/getErrorCode';
import { ignoreFailure } from '@/lib/ignoreFailure';
import { signOutAndClear } from '@/lib/signOutAndClear';
import { toast } from '@/lib/toast';
import { useMutation } from '@tanstack/react-query';

const SIGN_IN_TOO_OLD_TO_DELETE_CODES = [
  'failed-precondition',
  'functions/failed-precondition',
];

async function keepPassword(): Promise<void> {
  await functions().httpsCallable('confirmPassword')();
  await auth().currentUser?.getIdToken(true);
}

async function deleteAccountWithForeignPassword(): Promise<
  'deleted' | 'signInAgainFirst'
> {
  try {
    await functions().httpsCallable('deleteAccount')();

    return 'deleted';
  } catch (e) {
    if (SIGN_IN_TOO_OLD_TO_DELETE_CODES.includes(getErrorCode(e))) {
      return 'signInAgainFirst';
    }

    throw e;
  }
}

export function useConfirmPassword() {
  const { t } = useTranslation(undefined, { keyPrefix: 'confirmPassword' });

  const keep = useMutation({ mutationFn: keepPassword });

  const startOver = useMutation({
    mutationFn: deleteAccountWithForeignPassword,
    onSuccess: async outcome => {
      if (outcome === 'deleted') toast.success(t('startedOver'));
      else toast.warning(t('signInAgainFirst'));

      await signOutAndClear();
    },
  });

  const submissions = [keep, startOver];
  const busy = keep.isPending || startOver.isPending;

  function handleMine() {
    if (busy) return;

    resetOtherSubmissions(keep, submissions);
    keep.mutate();
  }

  function handleNotMine() {
    if (busy) return;

    Alert.alert(t('confirmTitle'), t('confirmBody'), [
      { text: t('cancelButton'), style: 'cancel' },
      {
        text: t('confirmButton'),
        style: 'destructive',
        onPress: () => {
          resetOtherSubmissions(startOver, submissions);
          startOver.mutate();
        },
      },
    ]);
  }

  function handleSignOut() {
    if (busy) return;

    return ignoreFailure(signOutAndClear);
  }

  return {
    email: auth().currentUser?.email ?? '',
    busy,
    error: keep.error || startOver.error ? t('error') : '',
    handleMine,
    handleNotMine,
    handleSignOut,
  };
}
