import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSignUp } from './useSignUp';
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

export default function SignUpScreen() {
  const { t } = useTranslation();
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const {
    form,
    formError,
    busy,
    emailPending,
    googlePending,
    submit,
    signUpWithGoogle,
  } = useSignUp();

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
            <SheenSurface width="100%" padding="lg" alignItems="center">
              <Text variant="h2">{t('signUp.title')}</Text>

              <Box marginTop="sm">
                <Text
                  variant="body-s-regular"
                  color="textSecondary"
                  textAlign="center"
                >
                  {t('signUp.subtitle')}
                </Text>
              </Box>

              <Box width="100%" marginTop="xl">
                <FormTextField
                  form={form}
                  name="email"
                  next="password"
                  label={t('signUp.email')}
                  placeholder="you@example.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  textContentType="emailAddress"
                  autoComplete="email"
                />

                <Box marginTop="md">
                  <FormTextField
                    form={form}
                    name="password"
                    next="confirmPassword"
                    label={t('signUp.password')}
                    password
                    textContentType="newPassword"
                    autoComplete="new-password"
                  />
                </Box>

                <Box marginTop="md">
                  <FormTextField
                    form={form}
                    name="confirmPassword"
                    label={t('signUp.confirmPassword')}
                    password
                    textContentType="newPassword"
                    autoComplete="new-password"
                    returnKeyType="done"
                    onSubmitEditing={submit}
                  />
                </Box>
              </Box>

              <Box width="100%" marginTop="xl">
                <Button
                  variant="primary"
                  placement="content"
                  onPress={submit}
                  disabled={busy}
                >
                  {emailPending ? (
                    <ActivityIndicator color={theme.colors.textInverse} />
                  ) : (
                    <Text variant="body-l-semibold" color="textInverse">
                      {t('signUp.signUpButton')}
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

              <Box
                width="100%"
                flexDirection="row"
                alignItems="center"
                marginTop="xl"
              >
                <Box flex={1} height={1} backgroundColor="borderDefault" />
                <Box marginHorizontal="md">
                  <Text variant="body-xs-regular" color="textSecondary">
                    {t('signUp.or')}
                  </Text>
                </Box>
                <Box flex={1} height={1} backgroundColor="borderDefault" />
              </Box>

              <Box width="100%" marginTop="xl">
                <Button
                  variant="secondary"
                  placement="content"
                  onPress={signUpWithGoogle}
                  disabled={busy}
                >
                  {googlePending ? (
                    <ActivityIndicator color={theme.colors.textPrimary} />
                  ) : (
                    <>
                      <Ionicons
                        name="logo-google"
                        size={20}
                        color={theme.colors.textPrimary}
                      />
                      <Text variant="body-s-medium" color="textPrimary">
                        {t('signUp.signUpWithGoogle')}
                      </Text>
                    </>
                  )}
                </Button>
              </Box>
            </SheenSurface>

            <Box marginTop="xl">
              <Tappable
                onPress={() =>
                  router.canGoBack()
                    ? router.back()
                    : router.replace('/sign-in')
                }
                hitSlop={12}
                accessibilityRole="link"
              >
                <Text
                  variant="body-s-regular"
                  color="textSecondary"
                  textAlign="center"
                >
                  {t('signUp.hasAccount')}
                </Text>
              </Tappable>
            </Box>
          </Box>
        </ScrollView>
      </KeyboardAvoidingView>
    </Box>
  );
}
