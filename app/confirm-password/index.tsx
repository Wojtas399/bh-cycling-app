import { useTranslation } from 'react-i18next';
import { ActivityIndicator, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useConfirmPassword } from './useConfirmPassword';
import Box from '@/components/Box';
import Button from '@/components/Button';
import SheenSurface from '@/components/SheenSurface';
import Tappable from '@/components/Tappable';
import Text from '@/components/Text';
import { useAppTheme } from '@/constants/theme';
import { Ionicons } from '@expo/vector-icons';

export default function ConfirmPasswordScreen() {
  const { t } = useTranslation(undefined, { keyPrefix: 'confirmPassword' });
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const { email, busy, handleMine, handleNotMine, handleSignOut } =
    useConfirmPassword();

  return (
    <Box flex={1} backgroundColor="bgPrimary">
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          paddingTop: insets.top + theme.spacing.md,
          paddingBottom: insets.bottom + theme.spacing.md,
        }}
      >
        <Box
          flex={1}
          alignItems="center"
          justifyContent="center"
          paddingHorizontal="lg"
        >
          <Ionicons name="key-outline" size={64} color={theme.colors.accent} />

          <SheenSurface
            width="100%"
            marginTop="xl"
            padding="lg"
            alignItems="center"
          >
            <Text variant="h2" textAlign="center">
              {t('title')}
            </Text>

            <Box marginTop="sm">
              <Text
                variant="body-s-regular"
                color="textSecondary"
                textAlign="center"
              >
                {t('subtitle', { email })}
              </Text>
            </Box>

            <Box width="100%" marginTop="xl">
              <Button
                variant="primary"
                placement="content"
                onPress={handleMine}
                disabled={busy}
                accessibilityLabel={t('mineButton')}
              >
                <Text
                  variant="body-l-semibold"
                  color="textInverse"
                  textAlign="center"
                  opacity={busy ? 0 : 1}
                >
                  {t('mineButton')}
                </Text>
                {busy && (
                  <ActivityIndicator
                    color={theme.colors.textInverse}
                    style={StyleSheet.absoluteFill}
                  />
                )}
              </Button>
            </Box>

            <Box width="100%" marginTop="md">
              <Button
                variant="secondary"
                placement="content"
                onPress={handleNotMine}
                disabled={busy}
              >
                <Text
                  variant="body-s-medium"
                  color="textPrimary"
                  textAlign="center"
                >
                  {t('notMineButton')}
                </Text>
              </Button>
            </Box>
          </SheenSurface>

          <Box marginTop="xl">
            <Tappable onPress={handleSignOut} disabled={busy} hitSlop={12}>
              <Text
                variant="body-s-regular"
                color="textSecondary"
                textAlign="center"
                opacity={busy ? 0.5 : 1}
              >
                {t('signOut')}
              </Text>
            </Tappable>
          </Box>
        </Box>
      </ScrollView>
    </Box>
  );
}
