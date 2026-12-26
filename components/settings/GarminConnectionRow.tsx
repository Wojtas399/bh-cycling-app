import { useTranslation } from 'react-i18next';
import { ActivityIndicator, TouchableOpacity } from 'react-native';

import Text from '@/components/Text';
import GarminHowItWorksSheet from '@/components/settings/GarminHowItWorksSheet';
import SettingsRow from '@/components/settings/SettingsRow';
import { useAppTheme } from '@/constants/theme';
import { useGarminConnection } from '@/hooks/useGarminConnection';
import { useGarminDisconnect } from '@/hooks/useGarminDisconnect';
import { useGarminFeatureSwitch } from '@/hooks/useGarminFeatureSwitch';
import { useGarminHowItWorksSheet } from '@/hooks/useGarminHowItWorksSheet';
import { useNoteDateLabels } from '@/hooks/useNoteDateLabels';
import { useToday } from '@/hooks/useToday';
import {
  type GarminRow,
  type IntervalsConnectionStatus,
  canConnectGarmin,
  garminRow,
} from '@/lib/garminConnection';
import { formatDayMonth } from '@/lib/noteDates';
import { useRouter } from 'expo-router';

export interface GarminConnectionRowProps {
  intervals: IntervalsConnectionStatus;
  onConnectIntervals: () => void;
}

export default function GarminConnectionRow({
  intervals,
  onConnectIntervals,
}: GarminConnectionRowProps) {
  const { t } = useTranslation(undefined, { keyPrefix: 'garmin' });
  const row = garminRow(
    useGarminConnection(),
    intervals,
    useGarminFeatureSwitch(),
  );
  const sheet = useGarminHowItWorksSheet(onConnectIntervals);
  const subtitle = useRowSubtitle(row);

  if (row.kind === 'hidden') return null;

  return (
    <>
      <SettingsRow
        icon="watch-outline"
        iconColor="accent"
        label={t('title')}
        subtitle={subtitle}
        {...(row.kind === 'needsIntervals' && {
          trailing: 'chevron',
          onPress: sheet.open,
        })}
        {...(canConnectGarmin(row) && {
          trailing: <ConnectButton reconnect={row.kind === 'endedInGarmin'} />,
        })}
        {...(row.kind === 'connected' && { trailing: <DisconnectButton /> })}
      />
      <GarminHowItWorksSheet sheet={sheet} />
    </>
  );
}

function ConnectButton({ reconnect }: { reconnect: boolean }) {
  const { t } = useTranslation(undefined, { keyPrefix: 'garmin' });
  const router = useRouter();

  return (
    <TouchableOpacity
      onPress={() => router.push('/garmin-connect')}
      hitSlop={8}
    >
      <Text variant="body-s-medium" color="accent">
        {reconnect ? t('reconnectButton') : t('connectButton')}
      </Text>
    </TouchableOpacity>
  );
}

function DisconnectButton() {
  const { t } = useTranslation(undefined, { keyPrefix: 'garmin' });
  const theme = useAppTheme();
  const { handleDisconnect, disconnecting } = useGarminDisconnect();

  return (
    <TouchableOpacity
      testID="garmin-disconnect"
      onPress={handleDisconnect}
      disabled={disconnecting}
      hitSlop={8}
    >
      {disconnecting ? (
        <ActivityIndicator color={theme.colors.textPrimary} />
      ) : (
        <Text variant="body-s-medium" color="danger">
          {t('disconnectButton')}
        </Text>
      )}
    </TouchableOpacity>
  );
}

function useRowSubtitle(row: GarminRow): string | undefined {
  const { t } = useTranslation(undefined, { keyPrefix: 'garmin' });
  const today = useToday();
  const { monthsShort } = useNoteDateLabels();

  switch (row.kind) {
    case 'hidden':
      return undefined;
    case 'needsIntervals':
      return t('needsIntervals');
    case 'notConnected':
      return t('notConnected');
    case 'connected': {
      const connected = t('connectedOn', {
        date: formatDayMonth(row.connectedOn, today, monthsShort),
      });

      return row.partialPermissions
        ? `${connected}\n${t('partialPermissions')}`
        : connected;
    }
    case 'endedInGarmin':
      return t('endedInGarmin');
  }
}
