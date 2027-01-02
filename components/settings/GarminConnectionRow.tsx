import { useTranslation } from 'react-i18next';
import { ActivityIndicator } from 'react-native';

import GarminConnectAppIcon from '@/components/GarminConnectAppIcon';
import Tappable from '@/components/Tappable';
import Text from '@/components/Text';
import GarminHowItWorksSheet from '@/components/settings/GarminHowItWorksSheet';
import SettingsRow from '@/components/settings/SettingsRow';
import { useAppTheme } from '@/constants/theme';
import { useGarminDisconnect } from '@/hooks/useGarminDisconnect';
import { useGarminHowItWorksSheet } from '@/hooks/useGarminHowItWorksSheet';
import { useNoteDateLabels } from '@/hooks/useNoteDateLabels';
import { useToday } from '@/hooks/useToday';
import {
  type ShownGarminRow,
  canConnectGarmin,
  garminRowSubtitle,
} from '@/lib/garminConnection';
import { useRouter } from 'expo-router';

export interface GarminConnectionRowProps {
  row: ShownGarminRow;
  onConnectIntervals: () => void;
}

export default function GarminConnectionRow({
  row,
  onConnectIntervals,
}: GarminConnectionRowProps) {
  const { t } = useTranslation(undefined, { keyPrefix: 'garmin' });
  const sheet = useGarminHowItWorksSheet(onConnectIntervals);
  const subtitle = useRowSubtitle(row);

  return (
    <>
      <SettingsRow
        appIcon={<GarminConnectAppIcon />}
        label={t('title')}
        subtitle={subtitle}
        {...(row.kind === 'needsIntervals' && {
          trailing: 'chevron',
          onPress: sheet.open,
        })}
        {...(canConnectGarmin(row) && {
          textAction: (
            <ConnectButton reconnect={row.kind === 'endedInGarmin'} />
          ),
        })}
        {...(row.kind === 'connected' && { textAction: <DisconnectButton /> })}
      />
      <GarminHowItWorksSheet sheet={sheet} />
    </>
  );
}

function ConnectButton({ reconnect }: { reconnect: boolean }) {
  const { t } = useTranslation(undefined, { keyPrefix: 'garmin' });
  const router = useRouter();
  const action = reconnect ? t('reconnectButton') : t('connectButton');

  return (
    <Tappable
      accessibilityLabel={`${action} ${t('title')}`}
      onPress={() => router.push('/garmin-connect')}
      hitSlop={12}
    >
      <Text variant="body-s-medium" color="accent">
        {action}
      </Text>
    </Tappable>
  );
}

function DisconnectButton() {
  const { t } = useTranslation(undefined, { keyPrefix: 'garmin' });
  const theme = useAppTheme();
  const { handleDisconnect, disconnecting } = useGarminDisconnect();

  return (
    <Tappable
      testID="garmin-disconnect"
      accessibilityLabel={`${t('disconnectButton')} ${t('title')}`}
      onPress={handleDisconnect}
      disabled={disconnecting}
      hitSlop={12}
    >
      {disconnecting ? (
        <ActivityIndicator color={theme.colors.textPrimary} />
      ) : (
        <Text variant="body-s-medium" color="danger">
          {t('disconnectButton')}
        </Text>
      )}
    </Tappable>
  );
}

function useRowSubtitle(row: ShownGarminRow): string | undefined {
  const { t } = useTranslation(undefined, { keyPrefix: 'garmin' });
  const today = useToday();
  const { monthsShort } = useNoteDateLabels();

  return garminRowSubtitle(
    row,
    {
      needsIntervals: t('needsIntervals'),
      notConnected: t('notConnected'),
      endedInGarmin: t('endedInGarmin'),
      partialPermissions: t('partialPermissions'),
      connectedOn: date => t('connectedOn', { date }),
    },
    today,
    monthsShort,
  );
}
