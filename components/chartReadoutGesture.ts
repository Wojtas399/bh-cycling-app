import { Gesture } from 'react-native-gesture-handler';

const SCRUB_START_DISTANCE = 6;
const SCRUB_VERTICAL_TOLERANCE = 10;
const HOLD_TO_READ_MS = 300;

export interface ChartReadoutHandlers {
  show: (x: number) => void;
  move: (x: number) => void;
  hide: () => void;
}

export function chartReadoutGesture({
  show,
  move,
  hide,
}: ChartReadoutHandlers) {
  const readout = (pan: ReturnType<typeof Gesture.Pan>) =>
    pan
      .onStart(event => {
        'worklet';
        show(event.x);
      })
      .onUpdate(event => {
        'worklet';
        move(event.x);
      })
      .onEnd(() => {
        'worklet';
        hide();
      });

  return Gesture.Race(
    readout(
      Gesture.Pan()
        .activeOffsetX([-SCRUB_START_DISTANCE, SCRUB_START_DISTANCE])
        .failOffsetY([-SCRUB_VERTICAL_TOLERANCE, SCRUB_VERTICAL_TOLERANCE]),
    ),
    readout(Gesture.Pan().activateAfterLongPress(HOLD_TO_READ_MS)),
  );
}
