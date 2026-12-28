import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useDeleteAccount } from './useDeleteAccount';
import Box from '@/components/Box';
import Button from '@/components/Button';
import FormTextField from '@/components/FormTextField';
import ScreenHeader from '@/components/ScreenHeader';
import Text from '@/components/Text';
import { KEYBOARD_DISMISS_BY_SCROLL } from '@/constants/keyboard';
import { useAppTheme } from '@/constants/theme';
import { useGlassHeader } from '@/hooks/useGlassHeader';
import { Ionicons } from '@expo/vector-icons';
import { Stack } from 'expo-router';

function DangerIconWithPlainLabel({
  icon,
  label,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
}) {
  const theme = useAppTheme();

  return (
    <>
      <Ionicons name={icon} size={20} color={theme.colors.danger} />
      <Text variant="body-l-semibold">{label}</Text>
    </>
  );
}

export default function DeleteAccountScreen() {
  const { t } = useTranslation(undefined, { keyPrefix: 'deleteAccount' });
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const header = useGlassHeader('pushed');

  const { form, formError, busy, requiresPassword, submit } =
    useDeleteAccount();

  return (
    <Box flex={1} backgroundColor="bgPrimary">
      <Stack.Screen options={{ gestureEnabled: !busy }} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView
          {...header.scrollViewProps}
          contentContainerStyle={{
            padding: theme.spacing.lg,
            paddingTop: header.scrollInsetTop + theme.spacing.lg,
            paddingBottom: insets.bottom + theme.spacing.lg,
          }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={KEYBOARD_DISMISS_BY_SCROLL}
        >
          <Text variant="h3">{t('warningTitle')}</Text>

          <Box marginTop="md" gap="sm">
            <Text variant="body-s-regular" color="textSecondary">
              {t('consequences.data')}
            </Text>
            <Text variant="body-s-regular" color="textSecondary">
              {t('consequences.intervals')}
            </Text>
            <Text variant="body-s-regular" color="textSecondary">
              {t('consequences.irreversible')}
            </Text>
          </Box>

          <Box marginTop="xl">
            {requiresPassword ? (
              <FormTextField
                form={form}
                name="password"
                label={t('password')}
                password
                textContentType="password"
                autoComplete="current-password"
                returnKeyType="done"
                onSubmitEditing={submit}
              />
            ) : (
              <Text variant="body-s-regular" color="textSecondary">
                {t('googleHint')}
              </Text>
            )}
          </Box>

          <Box marginTop="xl">
            <Button
              variant="secondary"
              placement="content"
              onPress={submit}
              disabled={busy}
            >
              {busy ? (
                <ActivityIndicator color={theme.colors.textPrimary} />
              ) : (
                <DangerIconWithPlainLabel
                  icon="trash-outline"
                  label={t('deleteButton')}
                />
              )}
            </Button>
            {formError ? (
              <Box marginTop="sm">
                <Text
                  variant="body-s-regular"
                  color="danger"
                  textAlign="center"
                >
                  {formError}
                </Text>
              </Box>
            ) : null}
          </Box>
        </ScrollView>
      </KeyboardAvoidingView>

      <ScreenHeader
        title={t('title')}
        backDisabled={busy}
        onLayout={header.onLayout}
      />
    </Box>
  );
}
