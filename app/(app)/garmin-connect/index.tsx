import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { type GarminConnectFlow, useGarminConnect } from './useGarminConnect';
import Box from '@/components/Box';
import Button from '@/components/Button';
import GarminConnectAppIcon from '@/components/GarminConnectAppIcon';
import MessageWithAction from '@/components/MessageWithAction';
import ScreenHeader from '@/components/ScreenHeader';
import Text from '@/components/Text';
import { PRIVACY_POLICY_URL } from '@/constants/legal';
import { type AppTheme, useAppTheme } from '@/constants/theme';
import { useGlassHeader } from '@/hooks/useGlassHeader';
import type { GarminConnectOutcome } from '@/lib/garminAuthSession';
import { Stack, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';

type FailedOutcome = Exclude<GarminConnectOutcome, 'connected'>;

const FAILED_OUTCOME_COLOR: Record<FailedOutcome, keyof AppTheme['colors']> = {
  denied: 'textSecondary',
  capReached: 'warning',
  error: 'danger',
};

export default function GarminConnectScreen() {
  const { t } = useTranslation(undefined, { keyPrefix: 'garmin' });
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const header = useGlassHeader('pushed');
  const router = useRouter();
  const flow = useGarminConnect();

  return (
    <Box flex={1} backgroundColor="bgPrimary">
      <Stack.Screen options={{ gestureEnabled: !flow.busy }} />
      <ScrollView
        {...header.scrollViewProps}
        contentContainerStyle={{
          padding: theme.spacing.lg,
          paddingTop: header.scrollInsetTop + theme.spacing.lg,
          paddingBottom: insets.bottom + theme.spacing.lg,
        }}
      >
        {flow.outcome === 'connected' ? (
          <MessageWithAction
            title={t('connect.outcome.connectedTitle')}
            message={t('connect.outcome.connected')}
            actionLabel={t('connect.outcome.done')}
            onAction={() => router.back()}
          />
        ) : (
          <PreConnect flow={flow} />
        )}
      </ScrollView>

      <ScreenHeader
        title={t('title')}
        titleIcon={<GarminConnectAppIcon />}
        backDisabled={flow.busy}
        onLayout={header.onLayout}
      />
    </Box>
  );
}

function PreConnect({ flow }: { flow: GarminConnectFlow }) {
  const { t } = useTranslation(undefined, { keyPrefix: 'garmin.connect' });
  const theme = useAppTheme();
  const { outcome } = flow;
  const proceedLabel = flow.needsConsent ? t('giveConsent') : t('goToGarmin');

  return (
    <Box gap="xl">
      <Box gap="sm">
        <Text variant="body-l-semibold">{t('fromNowOn.title')}</Text>
        <Text variant="body-s-regular" color="textSecondary">
          {t('fromNowOn.onlyNew')}
        </Text>
        <Text variant="body-s-regular" color="textSecondary">
          {t('fromNowOn.olderActivities')}
        </Text>
        <Text variant="body-s-regular" color="textSecondary">
          {t('fromNowOn.emptyHistory')}
        </Text>
      </Box>

      <Box gap="md">
        <Text variant="body-l-semibold">{t('stored.title')}</Text>
        <StoredFact label={t('stored.whatLabel')} fact={t('stored.what')} />
        <StoredFact label={t('stored.whereLabel')} fact={t('stored.where')} />
        <StoredFact
          label={t('stored.howLongLabel')}
          fact={t('stored.howLong')}
        />
        <StoredFact label={t('stored.removeLabel')} fact={t('stored.remove')} />
        <Pressable
          onPress={() => WebBrowser.openBrowserAsync(PRIVACY_POLICY_URL)}
          accessibilityRole="link"
          hitSlop={8}
          style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
        >
          <Text variant="body-s-medium" color="accent">
            {t('privacyPolicy')}
          </Text>
        </Pressable>
      </Box>

      <Box gap="sm">
        {flow.needsConsent && (
          <Text variant="body-s-regular" color="textSecondary">
            {t('consentFirst')}
          </Text>
        )}
        <Button
          variant="primary"
          placement="content"
          onPress={flow.proceed}
          disabled={flow.busy || flow.loading}
          accessibilityLabel={proceedLabel}
        >
          <Text
            variant="body-l-semibold"
            color="textInverse"
            textAlign="center"
            opacity={flow.busy ? 0 : 1}
          >
            {proceedLabel}
          </Text>
          {flow.busy && (
            <ActivityIndicator
              color={theme.colors.textInverse}
              style={StyleSheet.absoluteFill}
            />
          )}
        </Button>
        {outcome !== null && outcome !== 'connected' && (
          <Text
            variant="body-s-regular"
            color={FAILED_OUTCOME_COLOR[outcome]}
            textAlign="center"
          >
            {t(`outcome.${outcome}`)}
          </Text>
        )}
      </Box>
    </Box>
  );
}

function StoredFact({ label, fact }: { label: string; fact: string }) {
  return (
    <Box gap="xs">
      <Text variant="body-xs-medium" color="textTertiary">
        {label}
      </Text>
      <Text variant="body-s-regular">{fact}</Text>
    </Box>
  );
}
