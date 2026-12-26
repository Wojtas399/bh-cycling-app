import { useTranslation } from 'react-i18next';

import GarminHowItWorksSheet from '@/components/settings/GarminHowItWorksSheet';
import SettingsRow from '@/components/settings/SettingsRow';
import { useGarminConnection } from '@/hooks/useGarminConnection';
import { useGarminFeatureSwitch } from '@/hooks/useGarminFeatureSwitch';
import { useGarminHowItWorksSheet } from '@/hooks/useGarminHowItWorksSheet';
import { useNoteDateLabels } from '@/hooks/useNoteDateLabels';
import { useToday } from '@/hooks/useToday';
import {
  type GarminRow,
  type IntervalsConnectionStatus,
  garminRow,
} from '@/lib/garminConnection';
import { formatDayMonth } from '@/lib/noteDates';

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
      />
      <GarminHowItWorksSheet sheet={sheet} />
    </>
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
