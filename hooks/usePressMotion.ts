import {
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { PRESS_IN, PRESS_OUT } from '@/constants/motion';

const RELEASED = 0;
const PRESSED = 1;

export function usePressMotion() {
  const pressedness = useSharedValue(RELEASED);
  const reduceMotion = useReducedMotion();

  return {
    pressedness,
    reduceMotion,
    pressIn: () => pressedness.set(withTiming(PRESSED, PRESS_IN)),
    pressOut: () => pressedness.set(withTiming(RELEASED, PRESS_OUT)),
  };
}
