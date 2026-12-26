import { useTranslation } from 'react-i18next';
import { Linking, Pressable } from 'react-native';

import BottomSheet from '@/components/BottomSheet';
import Box from '@/components/Box';
import Button from '@/components/Button';
import NumberedStep from '@/components/NumberedStep';
import Text from '@/components/Text';
import { useAppTheme } from '@/constants/theme';
import { useGarminConnection } from '@/hooks/useGarminConnection';
import { useGarminFeatureSwitch } from '@/hooks/useGarminFeatureSwitch';
import { useIntervalsConnection } from '@/hooks/useIntervalsConnection';
import type { WithheldActivitySheetController } from '@/hooks/useWithheldActivitySheet';
import { garminRow } from '@/lib/garminConnection';
import {
  type WithheldActivityHelp,
  type WithheldActivityRef,
  withheldActivityHelp,
} from '@/lib/withheldActivity';
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';

export interface WithheldActivitySheetProps {
  sheet: WithheldActivitySheetController;
}

export default function WithheldActivitySheet({
  sheet,
}: WithheldActivitySheetProps) {
  const { t } = useTranslation(undefined, {
    keyPrefix: 'common.withheldActivity',
  });
  const { activity } = sheet;

  return (
    <BottomSheet
      visible={sheet.visible}
      onClose={sheet.close}
      onDismissed={sheet.onDismissed}
      title={activity ? t(`title.${activity.source}`) : undefined}
      testID="withheld-activity-sheet"
    >
      {activity && (
        <Box gap="base" paddingBottom="lg">
          <Text variant="body-l-regular" color="textSecondary">
            {t('sheet.why')}
          </Text>
          <HelpItems
            activity={activity}
            onConnectGarmin={sheet.connectGarmin}
          />
        </Box>
      )}
    </BottomSheet>
  );
}

function HelpItems({
  activity,
  onConnectGarmin,
}: {
  activity: WithheldActivityRef;
  onConnectGarmin: () => void;
}) {
  const garmin = garminRow(
    useGarminConnection(),
    useIntervalsConnection(),
    useGarminFeatureSwitch(),
  );

  return withheldActivityHelp(activity, garmin).map(help => (
    <HelpItem key={help.kind} help={help} onConnectGarmin={onConnectGarmin} />
  ));
}

function HelpItem({
  help,
  onConnectGarmin,
}: {
  help: WithheldActivityHelp;
  onConnectGarmin: () => void;
}) {
  switch (help.kind) {
    case 'viewOnStrava':
      return <StravaLink url={help.url} />;
    case 'uploadOriginalFile':
      return <UploadSteps intervalsUrl={help.intervalsUrl} />;
    case 'connectGarmin':
      return <ConnectGarmin onConnect={onConnectGarmin} />;
  }
}

function ConnectGarmin({ onConnect }: { onConnect: () => void }) {
  const { t } = useTranslation(undefined, {
    keyPrefix: 'common.withheldActivity.sheet',
  });

  return (
    <Box gap="md">
      <Text variant="body-l-regular" color="textSecondary">
        {t('connectGarminWhy')}
      </Text>
      <Button variant="secondary" placement="content" onPress={onConnect}>
        <Text variant="body-l-semibold">{t('connectGarmin')}</Text>
      </Button>
    </Box>
  );
}

function StravaLink({ url }: { url: string }) {
  const { t } = useTranslation(undefined, {
    keyPrefix: 'common.withheldActivity.sheet',
  });
  const theme = useAppTheme();

  return (
    <Pressable
      onPress={() => Linking.openURL(url)}
      accessibilityRole="link"
      style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
    >
      <Box
        flexDirection="row"
        alignItems="center"
        justifyContent="space-between"
        paddingVertical="md"
        borderTopWidth={1}
        borderBottomWidth={1}
        borderColor="borderDefault"
      >
        <Text variant="body-s-medium">{t('openOnStrava')}</Text>
        <Ionicons
          name="open-outline"
          size={18}
          color={theme.colors.textTertiary}
        />
      </Box>
    </Pressable>
  );
}

function UploadSteps({ intervalsUrl }: { intervalsUrl: string }) {
  const { t } = useTranslation(undefined, {
    keyPrefix: 'common.withheldActivity.sheet',
  });

  return (
    <Box gap="md">
      <Text variant="body-l-semibold">{t('stepsTitle')}</Text>
      <NumberedStep number={1}>{t('downloadStep')}</NumberedStep>
      <NumberedStep number={2}>{t('uploadStep')}</NumberedStep>
      <Button
        variant="secondary"
        placement="content"
        onPress={() => WebBrowser.openBrowserAsync(intervalsUrl)}
      >
        <Text variant="body-l-semibold">{t('openIntervals')}</Text>
      </Button>
    </Box>
  );
}
