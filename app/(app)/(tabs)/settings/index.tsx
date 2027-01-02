import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Alert, ScrollView, Switch } from 'react-native';

import Box from '@/components/Box';
import GlassHeader from '@/components/GlassHeader';
import Tappable from '@/components/Tappable';
import Text from '@/components/Text';
import GarminConnectionRow from '@/components/settings/GarminConnectionRow';
import SettingsRow from '@/components/settings/SettingsRow';
import SettingsSection from '@/components/settings/SettingsSection';
import { PRIVACY_POLICY_URL, TERMS_OF_SERVICE_URL } from '@/constants/legal';
import { useAppTheme } from '@/constants/theme';
import { useGarminRow } from '@/hooks/useGarminRow';
import { useGlassHeader } from '@/hooks/useGlassHeader';
import { useIntervalsAuth } from '@/hooks/useIntervalsAuth';
import { useIntervalsConnection } from '@/hooks/useIntervalsConnection';
import { usePreferences } from '@/hooks/usePreferences';
import { formatRunningUpdate } from '@/lib/appUpdate';
import { formatAppVersion } from '@/lib/appVersion';
import { auth } from '@/lib/firebase';
import { type SignInMethod, getSignInMethods } from '@/lib/signInMethods';
import { signOutAndClear } from '@/lib/signOutAndClear';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import * as Updates from 'expo-updates';
import * as WebBrowser from 'expo-web-browser';

function getSignInMethodLabelKey(methods: SignInMethod[]) {
  if (methods.includes('email') && methods.includes('google')) {
    return 'emailAndGoogle';
  }

  if (methods.includes('email')) return 'email';

  if (methods.includes('google')) return 'google';

  return null;
}

export default function SettingsScreen() {
  const { t } = useTranslation(undefined, { keyPrefix: 'settings' });
  const { t: tIntervals } = useTranslation(undefined, {
    keyPrefix: 'intervals',
  });
  const { t: tNote } = useTranslation(undefined, { keyPrefix: 'note' });
  const theme = useAppTheme();
  const router = useRouter();
  const header = useGlassHeader('tab');
  const connection = useIntervalsConnection();
  const {
    handleConnect,
    handleDisconnect,
    handleHealthDataConsentSwitch,
    healthDataConsentGiven,
    connecting,
    disconnecting,
  } = useIntervalsAuth();
  const preferences = usePreferences();
  const garminRow = useGarminRow();

  const user = auth().currentUser;
  const signInMethods = getSignInMethods(user);
  const signInMethodLabelKey = getSignInMethodLabelKey(signInMethods);
  const appVersion = formatAppVersion(
    Constants.expoConfig?.version,
    Constants.expoConfig?.extra?.appEnv,
  );
  const runningUpdate = formatRunningUpdate(Updates, {
    monthsShort: tNote('monthsShort', { returnObjects: true }),
    update: (id, date) => t('about.update', { id, date }),
  });
  const busy = connecting || disconnecting;

  function handleLogOut() {
    Alert.alert(t('logout.confirmTitle'), t('logout.confirmBody'), [
      { text: t('logout.cancelButton'), style: 'cancel' },
      {
        text: t('logout.confirmButton'),
        style: 'destructive',
        onPress: signOutAndClear,
      },
    ]);
  }

  return (
    <Box flex={1} backgroundColor="bgPrimary">
      <ScrollView
        {...header.scrollViewProps}
        contentContainerStyle={{
          gap: theme.spacing.lg,
          paddingTop: header.scrollInsetTop + theme.spacing.md,
          paddingBottom: theme.spacing['2xl'],
        }}
      >
        <SettingsSection title={t('account.title')}>
          <SettingsRow
            icon="mail-outline"
            iconColor="accent"
            label={t('account.email')}
            value={user?.email ?? ''}
          />
          <SettingsRow
            icon="key-outline"
            iconColor="neutral"
            label={t('account.signInMethod')}
            value={
              signInMethodLabelKey
                ? t(`account.signInMethods.${signInMethodLabelKey}`)
                : ''
            }
          />
          {signInMethods.includes('email') ? (
            <SettingsRow
              icon="lock-closed-outline"
              iconColor="neutral"
              label={t('account.changePassword')}
              trailing="chevron"
              onPress={() => router.push('/change-password')}
            />
          ) : null}
          <SettingsRow
            icon="trash-outline"
            iconColor="danger"
            label={t('account.deleteAccount')}
            danger
            onPress={() => router.push('/delete-account')}
          />
        </SettingsSection>

        <SettingsSection title={t('integrations.title')}>
          <SettingsRow
            icon="link-outline"
            iconColor="success"
            label={tIntervals('title')}
            subtitle={
              connection.isConnected
                ? connection.athleteName
                  ? tIntervals('connectedAs', { name: connection.athleteName })
                  : tIntervals('connected')
                : undefined
            }
            textAction={
              <Tappable
                onPress={
                  connection.isConnected ? handleDisconnect : handleConnect
                }
                disabled={busy || connection.loading}
                hitSlop={12}
              >
                {busy ? (
                  <ActivityIndicator color={theme.colors.textPrimary} />
                ) : (
                  <Text
                    variant="body-s-medium"
                    color={connection.isConnected ? 'danger' : 'accent'}
                  >
                    {connection.isConnected
                      ? tIntervals('disconnectButton')
                      : tIntervals('connectButton')}
                  </Text>
                )}
              </Tappable>
            }
          />
          {connection.isConnected ? (
            <SettingsRow
              icon="heart-outline"
              iconColor="danger"
              label={tIntervals('healthDataConsentSwitch.label')}
              subtitle={tIntervals('healthDataConsentSwitch.description')}
              trailing={
                <Switch
                  accessibilityLabel={tIntervals(
                    'healthDataConsentSwitch.label',
                  )}
                  value={healthDataConsentGiven}
                  onValueChange={handleHealthDataConsentSwitch}
                  disabled={busy}
                  trackColor={{ true: theme.colors.success }}
                />
              }
            />
          ) : null}
          {garminRow.kind === 'hidden' ? null : (
            <GarminConnectionRow
              row={garminRow}
              onConnectIntervals={handleConnect}
            />
          )}
        </SettingsSection>

        <SettingsSection title={t('features.title')}>
          <SettingsRow
            icon="pulse-outline"
            iconColor="success"
            label={t('features.wellness.label')}
            subtitle={
              connection.isConnected
                ? t('features.wellness.description')
                : t('features.needsIntervals')
            }
            trailing={
              <Switch
                accessibilityLabel={t('features.wellness.label')}
                value={connection.isConnected && preferences.wellnessEnabled}
                onValueChange={preferences.setWellnessEnabled}
                disabled={preferences.loading || !connection.isConnected}
                trackColor={{ true: theme.colors.success }}
              />
            }
          />
          <SettingsRow
            icon="scale-outline"
            iconColor="accent"
            label={t('features.weight.label')}
            subtitle={
              connection.isConnected
                ? t('features.weight.description')
                : t('features.needsIntervals')
            }
            trailing={
              <Switch
                accessibilityLabel={t('features.weight.label')}
                value={connection.isConnected && preferences.weightEnabled}
                onValueChange={preferences.setWeightEnabled}
                disabled={preferences.loading || !connection.isConnected}
                trackColor={{ true: theme.colors.success }}
              />
            }
          />
        </SettingsSection>

        <SettingsSection title={t('about.title')}>
          <SettingsRow
            icon="information-circle-outline"
            iconColor="neutral"
            label={t('about.version')}
            subtitle={runningUpdate}
            value={appVersion}
          />
          <SettingsRow
            icon="document-text-outline"
            iconColor="neutral"
            label={t('about.privacyPolicy')}
            trailing="external"
            onPress={() => WebBrowser.openBrowserAsync(PRIVACY_POLICY_URL)}
          />
          <SettingsRow
            icon="document-text-outline"
            iconColor="neutral"
            label={t('about.termsOfService')}
            trailing="external"
            onPress={() => WebBrowser.openBrowserAsync(TERMS_OF_SERVICE_URL)}
          />
        </SettingsSection>

        <Box marginTop="xl">
          <SettingsSection>
            <SettingsRow
              icon="log-out-outline"
              iconColor="danger"
              label={t('logout.label')}
              danger
              onPress={handleLogOut}
            />
          </SettingsSection>
        </Box>
      </ScrollView>

      <GlassHeader onLayout={header.onLayout}>
        <Box paddingHorizontal="md" paddingTop="sm" paddingBottom="md">
          <Text variant="h2">{t('title')}</Text>
        </Box>
      </GlassHeader>
    </Box>
  );
}
