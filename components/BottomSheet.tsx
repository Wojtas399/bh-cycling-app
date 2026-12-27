import { type ReactNode, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, ScrollView, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Box from '@/components/Box';
import Tappable from '@/components/Tappable';
import Text from '@/components/Text';
import theme, { useAppTheme } from '@/constants/theme';
import { useKeyboardHeight } from '@/hooks/useKeyboardHeight';
import {
  SHEET_HOSTS_ITS_OWN_TOASTS,
  sheetContentMaxHeight,
  sheetSurface,
  signalOnDetach,
} from '@/lib/bottomSheet';
import { liquidGlassAvailable } from '@/lib/liquidGlass';
import { SheetToastHost } from '@/lib/toast/ToastHost';
import { BottomSheet as ExpoBottomSheet, RNHostView } from '@expo/ui';
import { preferredColorScheme } from '@expo/ui/swift-ui/modifiers';
import { Ionicons } from '@expo/vector-icons';

const IOS_DRAG_INDICATOR_CLEARANCE = theme.spacing.lg + theme.spacing.sm;

const GAP_ABOVE_A_LIFTED_SHEET = theme.spacing.base;

const ANDROID_NAVIGATION_BAR_CLEARANCE = theme.spacing.lg;

const NATIVE_PADDING_REPLACED_BY_CONTENT_VIEW = 0;

const surface = sheetSurface(Platform.OS, liquidGlassAvailable);

export interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  onDismissed?: () => void;
  title?: string;
  children: ReactNode;
  testID?: string;
}

export default function BottomSheet({
  visible,
  onClose,
  onDismissed,
  title,
  children,
  testID,
}: BottomSheetProps) {
  const { t } = useTranslation(undefined, { keyPrefix: 'common' });
  const theme = useAppTheme();
  const { width, height } = useWindowDimensions();
  const keyboardHeight = useKeyboardHeight();
  const insets = useSafeAreaInsets();
  const signalDismissedOnDetach = useMemo(
    () => signalOnDetach(onDismissed),
    [onDismissed],
  );

  return (
    <ExpoBottomSheet
      isPresented={visible}
      onDismiss={onClose}
      showDragIndicator
      contentPadding={NATIVE_PADDING_REPLACED_BY_CONTENT_VIEW}
      containerColor={
        surface.paintsBackground ? theme.colors.bgTertiary : undefined
      }
      scrimColor={theme.colors.overlay}
      modifiers={
        surface.forcesDarkScheme ? [preferredColorScheme('dark')] : undefined
      }
    >
      <RNHostView matchContents>
        <Box
          paddingHorizontal="lg"
          style={{
            width,
            maxHeight: sheetContentMaxHeight({
              windowHeight: height,
              keyboardHeight,
              topClearance: insets.top + GAP_ABOVE_A_LIFTED_SHEET,
            }),
            paddingTop:
              Platform.OS === 'ios' ? IOS_DRAG_INDICATOR_CLEARANCE : 0,
            paddingBottom:
              Platform.OS === 'android' ? ANDROID_NAVIGATION_BAR_CLEARANCE : 0,
          }}
          testID={testID}
        >
          <Box
            flexDirection="row"
            alignItems="center"
            justifyContent={title ? 'space-between' : 'flex-end'}
            marginBottom="base"
          >
            {title ? (
              <Box flex={1} marginRight="sm">
                <Text variant="h3">{title}</Text>
              </Box>
            ) : null}
            <Tappable
              onPress={onClose}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={t('close')}
            >
              <Ionicons
                name="close"
                size={24}
                color={theme.colors.textSecondary}
              />
            </Tappable>
          </Box>

          <ScrollView
            style={{ flexGrow: 0 }}
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>

          {SHEET_HOSTS_ITS_OWN_TOASTS && visible ? <SheetToastHost /> : null}

          <View ref={signalDismissedOnDetach} />
        </Box>
      </RNHostView>
    </ExpoBottomSheet>
  );
}
