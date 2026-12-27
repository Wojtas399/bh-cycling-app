import {
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
} from 'react-native-reanimated';

import { PRESSED_SCALE } from '@/constants/motion';
import { usePressMotion } from '@/hooks/usePressMotion';

const PRESSED_OPACITY = 0.7;

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export type TappableProps = Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle>;
  shrinksOnPress?: boolean;
};

export default function Tappable({
  style,
  shrinksOnPress = true,
  onPressIn,
  onPressOut,
  ...props
}: TappableProps) {
  const { pressedness, reduceMotion, pressIn, pressOut } = usePressMotion();
  const pressedScale = shrinksOnPress && !reduceMotion ? PRESSED_SCALE : 1;
  const pressStyle = useAnimatedStyle(() => ({
    opacity: interpolate(pressedness.get(), [0, 1], [1, PRESSED_OPACITY]),
    transform: [
      { scale: interpolate(pressedness.get(), [0, 1], [1, pressedScale]) },
    ],
  }));

  return (
    <AnimatedPressable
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
      style={[style, pressStyle]}
    />
  );
}
