import { type ComponentProps, type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, type ModalProps, TouchableOpacity } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import Box from '@/components/Box';
import Text from '@/components/Text';
import { useAppTheme } from '@/constants/theme';
import { lockSideways, lockUpright } from '@/lib/screenOrientation';
import { Ionicons } from '@expo/vector-icons';

const ROTATES_AS_FAR_AS_THE_APP_LOCK_ALLOWS: ModalProps['supportedOrientations'] =
  ['portrait', 'landscape'];

export function useLandscapeView() {
  const [isOpen, setOpen] = useState(false);

  return {
    isOpen,
    open() {
      lockSideways();
      setOpen(true);
    },
    close() {
      lockUpright();
      setOpen(false);
    },
  };
}

export function ExpandToLandscapeButton({ onPress }: { onPress: () => void }) {
  const { t } = useTranslation();

  return (
    <ChartIconButton
      icon="expand-outline"
      label={t('landscapeView.open')}
      onPress={onPress}
    />
  );
}

export default function LandscapeView({
  isOpen,
  onClose,
  title,
  controls,
  children,
}: {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  controls?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Modal
      visible={isOpen}
      animationType="fade"
      supportedOrientations={ROTATES_AS_FAR_AS_THE_APP_LOCK_ALLOWS}
      onRequestClose={onClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <GestureHandlerRootView style={{ flex: 1 }}>
        <SafeAreaProvider>
          <LandscapeViewFrame
            title={title}
            controls={controls}
            onClose={onClose}
          >
            {children}
          </LandscapeViewFrame>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </Modal>
  );
}

function LandscapeViewFrame({
  title,
  controls,
  onClose,
  children,
}: {
  title?: string;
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
        {title !== undefined && (
          <Text variant="h3" numberOfLines={1} style={{ flexShrink: 1 }}>
            {title}
          </Text>
        )}
        <Box flex={1}>{controls}</Box>
        <ChartIconButton
          icon="close"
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
  label,
  onPress,
}: {
  icon: ComponentProps<typeof Ionicons>['name'];
  label: string;
  onPress: () => void;
}) {
  const { colors } = useAppTheme();

  return (
    <TouchableOpacity
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Ionicons name={icon} size={24} color={colors.textSecondary} />
    </TouchableOpacity>
  );
}
