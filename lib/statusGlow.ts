import theme from '@/constants/theme';
import type { WorkoutStatus } from '@/lib/workoutStatus';

const { colors } = theme;

export interface StatusGlow {
  corner: string;
  fade: string;
}

export function statusGlow(status: WorkoutStatus): StatusGlow | null {
  if (status === 'completed') {
    return { corner: colors.workoutDoneGlow, fade: colors.workoutDoneGlowFade };
  }

  return null;
}
