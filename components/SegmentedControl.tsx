import { useState } from 'react';
import type { LayoutChangeEvent, ViewStyle } from 'react-native';
import Animated, {
  type SharedValue,
  interpolateColor,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import Box from '@/components/Box';
import GlassControl, {
  EDGE_MEASURING_ALIKE_ON_EVERY_PAINT,
} from '@/components/GlassControl';
import Tappable from '@/components/Tappable';
import { SEGMENT_SPRING } from '@/constants/motion';
import { useAppTheme } from '@/constants/theme';
import { useCappedFontScale } from '@/hooks/useCappedFontScale';

export const LARGEST_FONT_SCALE_FITTING_SEGMENTS = 1.3;

interface SegmentLayout {
  x: number;
  width: number;
}

interface ThumbPosition {
  x: SharedValue<number>;
  width: SharedValue<number>;
}

export default function SegmentedControl<Option extends string>({
  options,
  selected,
  onSelect,
  labelOf,
  segmentStyle,
  equalWidths = false,
  slideFrom,
}: {
  options: readonly Option[];
  selected: Option;
  onSelect: (option: Option) => void;
  labelOf: (option: Option) => string;
  segmentStyle: ViewStyle;
  equalWidths?: boolean;
  slideFrom?: Option;
}) {
  const { spacing } = useAppTheme();
  const [layouts, setLayouts] = useState<
    Partial<Record<Option, SegmentLayout>>
  >({});
  const thumb: ThumbPosition = {
    x: useSharedValue(0),
    width: useSharedValue(0),
  };
  const startsAt = slideFrom ?? selected;
  const target = layouts[selected];
  const targetX = target?.x ?? -1;
  const targetWidth = target?.width ?? 0;

  useAnimatedReaction(
    () => targetX,
    x => {
      if (x < 0) return;

      thumb.x.set(withSpring(x, SEGMENT_SPRING));
      thumb.width.set(withSpring(targetWidth, SEGMENT_SPRING));
    },
  );

  function measure(option: Option) {
    return (event: LayoutChangeEvent) => {
      const { x, width } = event.nativeEvent.layout;

      if (option === startsAt && layouts[option] === undefined) {
        thumb.x.set(x);
        thumb.width.set(width);
      }

      setLayouts(current => ({ ...current, [option]: { x, width } }));
    };
  }

  return (
    <GlassControl placement="chrome" surfaceStyle={{ padding: spacing.xs }}>
      <Box flexDirection="row">
        {target && layouts[startsAt] && <Thumb position={thumb} />}
        {options.map(option => (
          <Tappable
            shrinksOnPress={false}
            key={option}
            onPress={() => onSelect(option)}
            onLayout={measure(option)}
            hitSlop={{ top: spacing.xs, bottom: spacing.xs }}
            accessibilityRole="button"
            accessibilityState={{ selected: option === selected }}
            style={[
              equalWidths ? { flex: 1 } : undefined,
              segmentStyle,
              EDGE_MEASURING_ALIKE_ON_EVERY_PAINT,
            ]}
          >
            <Label
              text={labelOf(option)}
              segment={layouts[option]}
              thumb={thumb}
            />
          </Tappable>
        ))}
      </Box>
    </GlassControl>
  );
}

function Thumb({ position }: { position: ThumbPosition }) {
  const style = useAnimatedStyle(() => ({
    width: position.width.value,
    transform: [{ translateX: position.x.value }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: 'absolute', top: 0, bottom: 0, left: 0 }, style]}
    >
      <GlassControl placement="chrome" prominent surfaceStyle={{ flex: 1 }} />
    </Animated.View>
  );
}

function Label({
  text,
  segment,
  thumb,
}: {
  text: string;
  segment: SegmentLayout | undefined;
  thumb: ThumbPosition;
}) {
  const { colors, textVariants } = useAppTheme();
  const { fontFamily, fontSize, lineHeight, fontWeight } =
    textVariants['body-s-medium'];
  const scale = useCappedFontScale(LARGEST_FONT_SCALE_FITTING_SEGMENTS);
  const idle = colors.textSecondary;
  const covered = colors.textInverse;

  const colorStyle = useAnimatedStyle(() => {
    if (!segment || segment.width === 0) return { color: idle };

    const overlap =
      Math.min(thumb.x.value + thumb.width.value, segment.x + segment.width) -
      Math.max(thumb.x.value, segment.x);
    const coverage = Math.min(Math.max(overlap / segment.width, 0), 1);

    return { color: interpolateColor(coverage, [0, 1], [idle, covered]) };
  });

  return (
    <Animated.Text
      allowFontScaling={false}
      style={[
        {
          fontFamily,
          fontSize: fontSize * scale,
          lineHeight: lineHeight * scale,
          fontWeight,
        },
        colorStyle,
      ]}
    >
      {text}
    </Animated.Text>
  );
}
