import theme from '@/constants/theme';
import type { WorkoutStatus } from '@/lib/workoutStatus';

const { colors } = theme;

export interface StatusGlow {
  corner: string;
  fade: string;
}

const STATUS_GLOWS: Record<WorkoutStatus, StatusGlow | null> = {
  completed: {
    corner: colors.workoutDoneGlow,
    fade: colors.workoutDoneGlowFade,
  },
  missed: {
    corner: colors.workoutMissedGlow,
    fade: colors.workoutMissedGlowFade,
  },
  planned: null,
};

export function statusGlow(status: WorkoutStatus): StatusGlow | null {
  return STATUS_GLOWS[status];
}
