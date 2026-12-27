import { useWindowDimensions } from 'react-native';

const LARGEST_FONT_SCALE_FITTING_SIDE_BY_SIDE = 1.25;

export function useLargeText(): boolean {
  const { fontScale } = useWindowDimensions();

  return fontScale > LARGEST_FONT_SCALE_FITTING_SIDE_BY_SIDE;
}
