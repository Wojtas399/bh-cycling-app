import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import { functions } from '@/lib/firebase';
import { markCacheClearDueIfGarminSeen } from '@/lib/garminCacheClear';
import { removeGarminQueries } from '@/lib/garminQueries';
import { toast } from '@/lib/toast';
import { useMutation, useQueryClient } from '@tanstack/react-query';

export interface GarminDisconnect {
  handleDisconnect: () => void;
  disconnecting: boolean;
}

async function disconnectGarmin(): Promise<void> {
  await functions().httpsCallable('disconnectGarmin')();
}

export function useGarminDisconnect(): GarminDisconnect {
  const { t } = useTranslation(undefined, { keyPrefix: 'garmin.disconnect' });
  const queryClient = useQueryClient();
  const disconnect = useMutation({
    mutationFn: disconnectGarmin,
    onSuccess: () => {
      markCacheClearDueIfGarminSeen();

      return removeGarminQueries(queryClient);
    },
    onError: () => toast.error(t('failed')),
  });

  function handleDisconnect() {
    Alert.alert(t('title'), t('body'), [
      { text: t('cancel'), style: 'cancel' },
      { text: t('confirm'), style: 'destructive', onPress: confirm },
    ]);
  }

  function confirm() {
    if (disconnect.isPending) return;

    disconnect.mutate();
  }

  return { handleDisconnect, disconnecting: disconnect.isPending };
}
