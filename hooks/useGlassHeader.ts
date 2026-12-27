import { useState } from 'react';
import { type LayoutChangeEvent, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export type GlassHeaderScreen = 'tab' | 'calendarTab' | 'pushed';

const BAR_HEIGHT_UNTIL_MEASURED: Record<GlassHeaderScreen, number> = {
  tab: 52,
  calendarTab: 116,
  pushed: 60,
};

export interface GlassHeaderLayout {
  onLayout: (event: LayoutChangeEvent) => void;
  height: number;
  scrollInsetTop: number;
  scrollViewProps: {
    contentInsetAdjustmentBehavior: 'automatic' | 'never';
    scrollIndicatorInsets: { top: number };
  };
}

export function useGlassHeader(screen: GlassHeaderScreen): GlassHeaderLayout {
  const insets = useSafeAreaInsets();
  const [height, setHeight] = useState(
    insets.top + BAR_HEIGHT_UNTIL_MEASURED[screen],
  );
  const systemInsets = screen !== 'pushed' && Platform.OS === 'ios';
  const scrollInsetTop = systemInsets
    ? Math.max(0, height - insets.top)
    : height;

  return {
    onLayout: event => setHeight(event.nativeEvent.layout.height),
    height,
    scrollInsetTop,
    scrollViewProps: {
      contentInsetAdjustmentBehavior: systemInsets ? 'automatic' : 'never',
      scrollIndicatorInsets: { top: scrollInsetTop },
    },
  };
}
