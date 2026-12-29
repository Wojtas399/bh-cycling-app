import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import { resetOtherSubmissions } from '@/hooks/formSubmissions';
import { auth, functions } from '@/lib/firebase';
import { getErrorCode } from '@/lib/getErrorCode';
import { ignoreFailure } from '@/lib/ignoreFailure';
import { signOutAndClear } from '@/lib/signOutAndClear';
import { toast } from '@/lib/toast';
import { useMutation } from '@tanstack/react-query';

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

export function useConfirmPassword() {
  const { t } = useTranslation(undefined, { keyPrefix: 'confirmPassword' });

  const keep = useMutation({ mutationFn: keepPassword });

  const remove = useMutation({
    mutationFn: removeForeignPassword,
    onSuccess: async outcome => {
      if (outcome === 'removed') toast.success(t('passwordRemoved'));
      else toast.warning(t('signInAgainFirst'));

      await signOutAndClear();
    },
  });

  const submissions = [keep, remove];
  const busy = keep.isPending || remove.isPending;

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
          resetOtherSubmissions(remove, submissions);
          remove.mutate();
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
    error: keep.error || remove.error ? t('error') : '',
    handleMine,
    handleNotMine,
    handleSignOut,
  };
}
