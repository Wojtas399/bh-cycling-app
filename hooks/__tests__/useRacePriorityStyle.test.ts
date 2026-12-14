import { AccessibilityInfo, Platform } from 'react-native';

import { useRacePriorityStyle } from '../useRacePriorityStyle';
import { renderHook, waitFor } from '@testing-library/react-native';

describe('useRacePriorityStyle', () => {
  const originalOS = Platform.OS;

  beforeEach(() => {
    Platform.OS = 'ios';
    jest
      .spyOn(AccessibilityInfo, 'isReduceTransparencyEnabled')
      .mockResolvedValue(false);
  });

  afterEach(() => {
    Platform.OS = originalOS;
    jest.restoreAllMocks();
  });

  function increaseContrast(enabled: boolean) {
    jest
      .spyOn(AccessibilityInfo, 'isDarkerSystemColorsEnabled')
      .mockResolvedValue(enabled);
  }

  it("dims a goal Race's gold border", async () => {
    increaseContrast(false);

    const { result } = await renderHook(() => useRacePriorityStyle('A'));

    await waitFor(() =>
      expect(result.current).toEqual({
        color: 'raceGold',
        borderColor: 'raceGoldBorder',
        nameKey: 'race.priorityName.goal',
      }),
    );
  });

  it("draws a goal Race's border in full gold under Increase Contrast", async () => {
    increaseContrast(true);

    const { result } = await renderHook(() => useRacePriorityStyle('A'));

    await waitFor(() =>
      expect(result.current).toEqual({
        color: 'raceGold',
        borderColor: 'raceGold',
        nameKey: 'race.priorityName.goal',
      }),
    );
  });
});
