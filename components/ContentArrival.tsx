import type { ReactNode } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import Animated from 'react-native-reanimated';

import { CONTENT_ARRIVAL } from '@/constants/motion';

export default function ContentArrival({
  afterSkeleton,
  fill = false,
  onLayout,
  children,
}: {
  afterSkeleton: boolean;
  fill?: boolean;
  onLayout?: (event: LayoutChangeEvent) => void;
  children: ReactNode;
}) {
  return (
    <Animated.View
      entering={afterSkeleton ? CONTENT_ARRIVAL : undefined}
      onLayout={onLayout}
      style={fill ? { flex: 1 } : undefined}
    >
      {children}
    </Animated.View>
  );
}
