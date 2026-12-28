import type { ComponentProps, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Modal,
  type ModalProps,
  type NativeSyntheticEvent,
} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import Box from '@/components/Box';
import Tappable from '@/components/Tappable';
import Text from '@/components/Text';
import { CONTENT_ARRIVAL } from '@/constants/motion';
import { useAppTheme } from '@/constants/theme';
import type { LandscapeViewToggle, Turn } from '@/hooks/useLandscapeView';
import { Ionicons } from '@expo/vector-icons';

const ROTATES_AS_FAR_AS_THE_APP_LOCK_ALLOWS: ModalProps['supportedOrientations'] =
  ['portrait', 'landscape'];

const MIN_TAP_TARGET = 44;

export function ExpandToLandscapeButton({
  label,
  onPress,
}: {
  label?: string;
  onPress: () => void;
}) {
  const { t } = useTranslation();

  return (
    <ChartIconButton
      icon="scan-outline"
      size={18}
      label={label ?? t('landscapeView.open')}
      onPress={onPress}
    />
  );
}

export default function LandscapeView({
  landscapeView: { isOpen, showsChart, close, onTurned },
  title,
  controls,
  children,
}: {
  landscapeView: LandscapeViewToggle;
  title: string;
  controls?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Modal
      visible={isOpen}
      animationType="none"
      supportedOrientations={ROTATES_AS_FAR_AS_THE_APP_LOCK_ALLOWS}
      onOrientationChange={event => onTurned(turnOf(event))}
      onRequestClose={close}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <GestureHandlerRootView style={{ flex: 1 }}>
        <SafeAreaProvider>
          <Box flex={1} backgroundColor="bgPrimary">
            {showsChart && (
              <Animated.View entering={CONTENT_ARRIVAL} style={{ flex: 1 }}>
                <LandscapeViewFrame
                  title={title}
                  controls={controls}
                  onClose={close}
                >
                  {children}
                </LandscapeViewFrame>
              </Animated.View>
            )}
          </Box>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </Modal>
  );
}

function turnOf(event: NativeSyntheticEvent<{ orientation: Turn }>): Turn {
  return event.nativeEvent.orientation;
}

function LandscapeViewFrame({
  title,
  controls,
  onClose,
  children,
}: {
  title: string;
  controls?: ReactNode;
  onClose: () => void;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const { spacing } = useAppTheme();
  const insets = useSafeAreaInsets();

  return (
    <Box
      flex={1}
      backgroundColor="bgPrimary"
      gap="base"
      testID="landscape-view"
      style={{
        paddingTop: Math.max(insets.top, spacing.sm),
        paddingBottom: Math.max(insets.bottom, spacing.sm),
        paddingLeft: Math.max(insets.left, spacing.lg),
        paddingRight: Math.max(insets.right, spacing.lg),
      }}
    >
      <Box flexDirection="row" alignItems="center" gap="base">
        <Text variant="h3" numberOfLines={1} style={{ flexShrink: 1 }}>
          {title}
        </Text>
        <Box flex={1}>{controls}</Box>
        <ChartIconButton
          icon="close"
          size={24}
          label={t('common.close')}
          onPress={onClose}
        />
      </Box>
      <Box flex={1}>{children}</Box>
    </Box>
  );
}

function ChartIconButton({
  icon,
  size,
  label,
  onPress,
}: {
  icon: ComponentProps<typeof Ionicons>['name'];
  size: number;
  label: string;
  onPress: () => void;
}) {
  const { colors } = useAppTheme();

  return (
    <Tappable
      onPress={onPress}
      hitSlop={(MIN_TAP_TARGET - size) / 2}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Ionicons name={icon} size={size} color={colors.textSecondary} />
    </Tappable>
  );
}
