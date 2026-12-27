import type { ReactNode } from 'react';
import {
  Pressable,
  type PressableProps,
  type StyleProp,
  StyleSheet,
  type ViewProps,
  type ViewStyle,
} from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
} from 'react-native-reanimated';

import { PRESSED_SCALE } from '@/constants/motion';
import {
  DISABLED_OPACITY,
  NATIVE_PROMINENT_TINT,
  PRESSED_OVERLAY,
} from '@/constants/surfaces';
import { type AppTheme, useAppTheme } from '@/constants/theme';
import { usePressMotion } from '@/hooks/usePressMotion';
import { useSurfaceTreatment } from '@/hooks/useSurfaceTreatment';
import { DarkGlassView } from '@/lib/liquidGlass';
import type { SurfacePlacement } from '@/lib/surfaceTreatment';

export const EDGE_MEASURING_ALIKE_ON_EVERY_PAINT: ViewStyle = {
  borderWidth: 1,
  borderColor: 'transparent',
};

type GlassControlProps = Omit<
  PressableProps,
  'style' | 'children' | 'disabled'
> & {
  placement: SurfacePlacement;
  prominent?: boolean;
  disabled?: boolean;
  borderRadius?: keyof AppTheme['borderRadii'];
  surfaceStyle?: StyleProp<ViewStyle>;
  children?: ReactNode;
};

export default function GlassControl({
  placement,
  prominent = false,
  disabled = false,
  borderRadius = 'full',
  surfaceStyle,
  children,
  onPressIn,
  onPressOut,
  ...props
}: GlassControlProps) {
  const { borderRadii } = useAppTheme();
  const treatment = useSurfaceTreatment({
    kind: 'control',
    placement,
    prominent,
  });
  const pressable = props.onPress !== undefined;
  const { pressedness, reduceMotion, pressIn, pressOut } = usePressMotion();
  const pressedScale = reduceMotion ? 1 : PRESSED_SCALE;
  const overlayStyle = useAnimatedStyle(() => ({
    opacity: pressedness.get(),
  }));
  const shrinkStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: interpolate(pressedness.get(), [0, 1], [1, pressedScale]) },
    ],
  }));

  function surface(viewProps?: ViewProps) {
    const shape: ViewStyle = {
      borderRadius: borderRadii[borderRadius],
      overflow: 'hidden',
      opacity: disabled ? DISABLED_OPACITY : 1,
    };
    const content = (
      <>
        {children}
        {pressable && (
          <Animated.View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              { backgroundColor: PRESSED_OVERLAY },
              overlayStyle,
            ]}
          />
        )}
      </>
    );

    if (treatment.paint === 'native') {
      return (
        <DarkGlassView
          isInteractive={pressable}
          tintColor={treatment.prominent ? NATIVE_PROMINENT_TINT : undefined}
          {...viewProps}
          style={[shape, EDGE_MEASURING_ALIKE_ON_EVERY_PAINT, surfaceStyle]}
        >
          {content}
        </DarkGlassView>
      );
    }

    return (
      <Animated.View
        {...viewProps}
        style={[
          shape,
          EDGE_MEASURING_ALIKE_ON_EVERY_PAINT,
          {
            backgroundColor: treatment.fill,
            borderColor: treatment.hairline,
            borderTopColor: treatment.topEdge,
          },
          surfaceStyle,
          shrinkStyle,
        ]}
      >
        {content}
      </Animated.View>
    );
  }

  if (!pressable) return surface(props);

  return (
    <Pressable
      accessibilityRole="button"
      {...props}
      onPressIn={event => {
        pressIn();
        onPressIn?.(event);
      }}
      onPressOut={event => {
        pressOut();
        onPressOut?.(event);
      }}
      disabled={disabled}
      accessibilityState={{ ...props.accessibilityState, disabled }}
    >
      {surface()}
    </Pressable>
  );
}
