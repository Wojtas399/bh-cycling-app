import { useTranslation } from 'react-i18next';

import MessageWithAction from '@/components/MessageWithAction';
import { useGarminFeatureSwitch } from '@/hooks/useGarminFeatureSwitch';
import { useRouter } from 'expo-router';

export default function IntervalsConnectPrompt() {
  const { t } = useTranslation(undefined, {
    keyPrefix: 'intervals.connectPrompt',
  });
  const router = useRouter();
  const garminSwitch = useGarminFeatureSwitch();

  return (
    <MessageWithAction
      message={t('message')}
      note={garminSwitch.enabled ? t('garminHint') : undefined}
      actionLabel={t('action')}
      onAction={() => router.push('/(app)/(tabs)/settings')}
    />
  );
}
