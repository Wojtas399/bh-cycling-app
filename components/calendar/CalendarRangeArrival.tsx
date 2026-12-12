import type { ReactNode } from 'react';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { rangeArrival } from '@/constants/motion';
import type { ArrivalDirection } from '@/lib/calendarArrival';

export default function CalendarRangeArrival({
  rangeStart,
  direction,
  fill = false,
  children,
}: {
  rangeStart: Date;
  direction: ArrivalDirection;
  fill?: boolean;
  children: ReactNode;
}) {
  const reduceMotion = useReducedMotion();

  return (
    <Animated.View
      key={rangeStart.getTime()}
      entering={
        direction === 0 ? undefined : rangeArrival(direction, reduceMotion)
      }
      style={fill ? { flex: 1 } : undefined}
    >
      {children}
    </Animated.View>
  );
}
