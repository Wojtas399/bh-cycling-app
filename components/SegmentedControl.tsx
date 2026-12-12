import { useState } from 'react';
import {
  type LayoutChangeEvent,
  Pressable,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';

import Box from '@/components/Box';
import GlassControl, {
  EDGE_MEASURING_ALIKE_ON_EVERY_PAINT,
} from '@/components/GlassControl';
import Text from '@/components/Text';
import { SEGMENT_SPRING } from '@/constants/motion';
import { useAppTheme } from '@/constants/theme';

interface SegmentLayout {
  x: number;
  width: number;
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
  const [slid, setSlid] = useState(slideFrom === undefined);
  const target = layouts[selected];
  const start = slideFrom === undefined ? target : layouts[slideFrom];
  const thumb = slid ? target : start;

  function measure(option: Option) {
    return (event: LayoutChangeEvent) => {
      const { x, width } = event.nativeEvent.layout;

      setLayouts(current => ({ ...current, [option]: { x, width } }));
    };
  }

  return (
    <GlassControl placement="chrome" surfaceStyle={{ padding: spacing.xs }}>
      <Box flexDirection="row">
        {thumb && target && (
          <Thumb layout={thumb} onFirstLayout={() => setSlid(true)} />
        )}
        {options.map(option => {
          const isSelected = option === selected;

          return (
            <Pressable
              key={option}
              onPress={() => onSelect(option)}
              onLayout={measure(option)}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              style={[
                equalWidths ? { flex: 1 } : undefined,
                segmentStyle,
                EDGE_MEASURING_ALIKE_ON_EVERY_PAINT,
              ]}
            >
              <Text
                variant="body-s-medium"
                color={isSelected ? 'textInverse' : 'textSecondary'}
              >
                {labelOf(option)}
              </Text>
            </Pressable>
          );
        })}
      </Box>
    </GlassControl>
  );
}

function Thumb({
  layout,
  onFirstLayout,
}: {
  layout: SegmentLayout;
  onFirstLayout: () => void;
}) {
  const style = useAnimatedStyle(() => ({
    width: withSpring(layout.width, SEGMENT_SPRING),
    transform: [{ translateX: withSpring(layout.x, SEGMENT_SPRING) }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      onLayout={onFirstLayout}
      style={[{ position: 'absolute', top: 0, bottom: 0, left: 0 }, style]}
    >
      <GlassControl placement="chrome" prominent surfaceStyle={{ flex: 1 }} />
    </Animated.View>
  );
}
