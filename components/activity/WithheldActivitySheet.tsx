import { useTranslation } from 'react-i18next';
import { Pressable } from 'react-native';

import BottomSheet from '@/components/BottomSheet';
import Box from '@/components/Box';
import Button from '@/components/Button';
import Text from '@/components/Text';
import { useAppTheme } from '@/constants/theme';
import type { WithheldActivitySheetController } from '@/hooks/useWithheldActivitySheet';
import {
  type WithheldActivityHelp,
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
      title={activity ? t(`title.${activity.source}`) : undefined}
      testID="withheld-activity-sheet"
    >
      {activity && (
        <Box gap="base" paddingBottom="lg">
          <Text variant="body-l-regular" color="textSecondary">
            {t('sheet.why')}
          </Text>
          {withheldActivityHelp(activity).map(help => (
            <HelpItem key={help.kind} help={help} />
          ))}
        </Box>
      )}
    </BottomSheet>
  );
}

function HelpItem({ help }: { help: WithheldActivityHelp }) {
  switch (help.kind) {
    case 'viewOnStrava':
      return <StravaLink url={help.url} />;
    case 'uploadOriginalFile':
      return <UploadSteps intervalsUrl={help.intervalsUrl} />;
  }
}

function StravaLink({ url }: { url: string }) {
  const { t } = useTranslation(undefined, {
    keyPrefix: 'common.withheldActivity.sheet',
  });
  const theme = useAppTheme();

  return (
    <Pressable
      onPress={() => WebBrowser.openBrowserAsync(url)}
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
      <Step number={1}>{t('downloadStep')}</Step>
      <Step number={2}>{t('uploadStep')}</Step>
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

function Step({ number, children }: { number: number; children: string }) {
  return (
    <Box flexDirection="row" gap="sm">
      <Text variant="body-l-semibold" color="textSecondary">
        {`${number}.`}
      </Text>
      <Text variant="body-l-regular" style={{ flex: 1 }}>
        {children}
      </Text>
    </Box>
  );
}
