import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useForgotPassword } from './useForgotPassword';
import Box from '@/components/Box';
import Button from '@/components/Button';
import FormTextField from '@/components/FormTextField';
import SheenSurface from '@/components/SheenSurface';
import Tappable from '@/components/Tappable';
import Text from '@/components/Text';
import { KEYBOARD_DISMISS_BY_SCROLL } from '@/constants/keyboard';
import { useAppTheme } from '@/constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

const ROOM_FOR_BACK_ARROW = 56;

export default function ForgotPasswordScreen() {
  const { t } = useTranslation();
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const {
    form,
    formError,
    busy,
    submit,
    resend,
    backToSignIn,
    success,
    sentEmail,
    cooldown,
  } = useForgotPassword();

  function renderResendLabel() {
    const base = t('forgotPassword.success.resendButton');

    return cooldown > 0 ? `${base} (${cooldown}s)` : base;
  }

  function renderSuccessContent() {
    return (
      <>
        <Ionicons
          name="checkmark-circle-outline"
          size={64}
          color={theme.colors.success}
        />

        <SheenSurface
          width="100%"
          marginTop="xl"
          padding="lg"
          alignItems="center"
        >
          <Text variant="h2" textAlign="center">
            {t('forgotPassword.success.title')}
          </Text>

          <Box marginTop="sm">
            <Text
              variant="body-s-regular"
              color="textSecondary"
              textAlign="center"
            >
              {t('forgotPassword.success.subtitle', { email: sentEmail ?? '' })}
            </Text>
          </Box>

          <Box width="100%" marginTop="xl">
            <Button
              variant="secondary"
              placement="content"
              onPress={resend}
              disabled={busy || cooldown > 0}
            >
              {busy ? (
                <ActivityIndicator color={theme.colors.textPrimary} />
              ) : (
                <Text
                  variant="body-s-medium"
                  color="textPrimary"
                  style={{ fontVariant: ['tabular-nums'] }}
                >
                  {renderResendLabel()}
                </Text>
              )}
            </Button>

            {formError ? (
              <Box width="100%" marginTop="sm">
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
        </SheenSurface>

        <Box marginTop="xl">
          <Tappable onPress={backToSignIn} hitSlop={12}>
            <Text
              variant="body-s-regular"
              color="textSecondary"
              textAlign="center"
            >
              {t('forgotPassword.success.backToSignIn')}
            </Text>
          </Tappable>
        </Box>
      </>
    );
  }

  function renderFormContent() {
    return (
      <>
        <SheenSurface width="100%" padding="lg" alignItems="center">
          <Text variant="h2" textAlign="center">
            {t('forgotPassword.title')}
          </Text>

          <Box marginTop="sm">
            <Text
              variant="body-s-regular"
              color="textSecondary"
              textAlign="center"
            >
              {t('forgotPassword.subtitle')}
            </Text>
          </Box>

          <Box width="100%" marginTop="xl">
            <FormTextField
              form={form}
              name="email"
              label={t('forgotPassword.email')}
              placeholder="you@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              textContentType="emailAddress"
              autoComplete="email"
              returnKeyType="done"
              onSubmitEditing={submit}
            />
          </Box>

          <Box width="100%" marginTop="xl">
            <Button
              variant="primary"
              placement="content"
              onPress={submit}
              disabled={busy}
            >
              {busy ? (
                <ActivityIndicator color={theme.colors.textInverse} />
              ) : (
                <Text variant="body-l-semibold" color="textInverse">
                  {t('forgotPassword.sendButton')}
                </Text>
              )}
            </Button>

            {formError ? (
              <Box width="100%" marginTop="sm">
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
        </SheenSurface>

        <Box marginTop="xl">
          <Tappable onPress={backToSignIn} hitSlop={12}>
            <Text
              variant="body-s-regular"
              color="textSecondary"
              textAlign="center"
            >
              {t('forgotPassword.rememberPassword')}
            </Text>
          </Tappable>
        </Box>
      </>
    );
  }

  return (
    <Box flex={1} backgroundColor="bgPrimary">
      <Tappable
        style={{
          position: 'absolute',
          top: insets.top + 16,
          left: 16,
          zIndex: 10,
        }}
        onPress={() => router.back()}
        hitSlop={10}
        accessibilityLabel={t('common.back')}
      >
        <Ionicons
          name="arrow-back"
          size={24}
          color={theme.colors.textPrimary}
        />
      </Tappable>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            paddingTop: insets.top + ROOM_FOR_BACK_ARROW,
            paddingBottom: insets.bottom + 16,
          }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={KEYBOARD_DISMISS_BY_SCROLL}
        >
          <Box
            flex={1}
            alignItems="center"
            justifyContent="center"
            paddingHorizontal="lg"
          >
            {success ? renderSuccessContent() : renderFormContent()}
          </Box>
        </ScrollView>
      </KeyboardAvoidingView>
    </Box>
  );
}
