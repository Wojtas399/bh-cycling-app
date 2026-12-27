import { useWindowDimensions } from 'react-native';

export function useCappedFontScale(largest: number): number {
  const { fontScale } = useWindowDimensions();

  return Math.min(fontScale, largest);
}
