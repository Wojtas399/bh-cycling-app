import type { AppTheme } from '@/constants/theme';
import type { RacePriority } from '@/lib/races';

type ColorName = keyof AppTheme['colors'];

export type RacePriorityNameKey =
  | 'race.priorityName.goal'
  | 'race.priorityName.important'
  | 'race.priorityName.minor';

export interface RacePriorityStyle {
  color: ColorName;
  borderColor: ColorName;
  nameKey: RacePriorityNameKey;
}

interface Podium {
  color: ColorName;
  dimmedBorderColor: ColorName;
  nameKey: RacePriorityNameKey;
}

const PODIUMS: Record<RacePriority, Podium> = {
  A: {
    color: 'raceGold',
    dimmedBorderColor: 'raceGoldBorder',
    nameKey: 'race.priorityName.goal',
  },
  B: {
    color: 'raceSilver',
    dimmedBorderColor: 'raceSilverBorder',
    nameKey: 'race.priorityName.important',
  },
  C: {
    color: 'raceBronze',
    dimmedBorderColor: 'raceBronzeBorder',
    nameKey: 'race.priorityName.minor',
  },
};

export function racePriorityStyle(
  priority: RacePriority,
  { increaseContrast }: { increaseContrast: boolean },
): RacePriorityStyle {
  const { color, dimmedBorderColor, nameKey } = PODIUMS[priority];

  return {
    color,
    borderColor: increaseContrast ? color : dimmedBorderColor,
    nameKey,
  };
}

export function racePriorityNameKey(
  priority: RacePriority,
): RacePriorityNameKey {
  return PODIUMS[priority].nameKey;
}
