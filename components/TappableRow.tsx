import type { ReactNode } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { useAppTheme } from '@/constants/theme';
import { usePressMotion } from '@/hooks/usePressMotion';

export default function TappableRow({
  onPress,
  children,
}: {
  onPress: () => void;
  children: ReactNode;
}) {
  const { colors } = useAppTheme();
  const { pressedness, pressIn, pressOut } = usePressMotion();
  const highlightStyle = useAnimatedStyle(() => ({
    opacity: pressedness.get(),
  }));

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      onPressIn={pressIn}
      onPressOut={pressOut}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: colors.bgTertiary },
          highlightStyle,
        ]}
      />
      {children}
    </Pressable>
  );
}
