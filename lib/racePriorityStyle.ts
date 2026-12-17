import type { AppTheme } from '@/constants/theme';
import type { RacePriority } from '@/lib/races';

type ColorName = keyof AppTheme['colors'];

export type RacePriorityMeaning = 'goal' | 'important' | 'minor';

export type RacePriorityNameKey = `race.priorityName.${RacePriorityMeaning}`;

export interface RacePriorityStyle {
  color: ColorName;
  borderColor: ColorName;
}

interface PodiumPlace {
  color: ColorName;
  dimmedBorderColor: ColorName;
  meaning: RacePriorityMeaning;
}

const PODIUM_PLACES: Record<RacePriority, PodiumPlace> = {
  A: {
    color: 'raceGold',
    dimmedBorderColor: 'raceGoldBorder',
    meaning: 'goal',
  },
  B: {
    color: 'raceSilver',
    dimmedBorderColor: 'raceSilverBorder',
    meaning: 'important',
  },
  C: {
    color: 'raceBronze',
    dimmedBorderColor: 'raceBronzeBorder',
    meaning: 'minor',
  },
};

export function racePriorityColor(priority: RacePriority): ColorName {
  return PODIUM_PLACES[priority].color;
}

export function racePriorityMeaning(
  priority: RacePriority,
): RacePriorityMeaning {
  return PODIUM_PLACES[priority].meaning;
}

export function racePriorityNameKey(
  priority: RacePriority,
): RacePriorityNameKey {
  return `race.priorityName.${racePriorityMeaning(priority)}`;
}

export function racePriorityStyle(
  priority: RacePriority,
  { increaseContrast }: { increaseContrast: boolean },
): RacePriorityStyle {
  const { color, dimmedBorderColor } = PODIUM_PLACES[priority];

  return {
    color,
    borderColor: increaseContrast ? color : dimmedBorderColor,
  };
}
