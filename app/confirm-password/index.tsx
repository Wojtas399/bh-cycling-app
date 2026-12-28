import { useTranslation } from 'react-i18next';
import { ActivityIndicator, ScrollView } from 'react-native';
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
  const { email, busy, error, handleMine, handleNotMine, handleSignOut } =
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
              >
                {busy ? (
                  <ActivityIndicator color={theme.colors.textInverse} />
                ) : (
                  <Text variant="body-l-semibold" color="textInverse">
                    {t('mineButton')}
                  </Text>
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
                <Text variant="body-s-medium" color="textPrimary">
                  {t('notMineButton')}
                </Text>
              </Button>
            </Box>

            {!!error && (
              <Box width="100%" marginTop="sm">
                <Text
                  variant="body-s-regular"
                  color="danger"
                  textAlign="center"
                >
                  {error}
                </Text>
              </Box>
            )}
          </SheenSurface>

          <Box marginTop="xl">
            <Tappable onPress={handleSignOut} hitSlop={12}>
              <Text
                variant="body-s-regular"
                color="textSecondary"
                textAlign="center"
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
