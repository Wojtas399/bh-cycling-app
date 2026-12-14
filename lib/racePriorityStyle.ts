import type { AppTheme } from '@/constants/theme';
import type { RacePriority } from '@/lib/races';

type ColorName = keyof AppTheme['colors'];

export type RacePriorityMeaning = 'goal' | 'important' | 'minor';

export type RacePriorityNameKey = `race.priorityName.${RacePriorityMeaning}`;

export interface RacePriorityStyle {
  color: ColorName;
  borderColor: ColorName;
  nameKey: RacePriorityNameKey;
}

interface Podium {
  color: ColorName;
  dimmedBorderColor: ColorName;
  meaning: RacePriorityMeaning;
}

const PODIUMS: Record<RacePriority, Podium> = {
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

export function racePriorityMeaning(
  priority: RacePriority,
): RacePriorityMeaning {
  return PODIUMS[priority].meaning;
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
  const { color, dimmedBorderColor } = PODIUMS[priority];

  return {
    color,
    borderColor: increaseContrast ? color : dimmedBorderColor,
    nameKey: racePriorityNameKey(priority),
  };
}
