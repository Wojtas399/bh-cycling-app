import theme from '@/constants/theme';
import type { WorkoutStatus } from '@/lib/workoutStatus';

const { colors } = theme;

export interface StatusGlow {
  cornerColor: string;
  fadeColor: string;
}

const STATUS_GLOWS: Record<WorkoutStatus, StatusGlow | null> = {
  completed: {
    cornerColor: colors.workoutDoneGlow,
    fadeColor: colors.workoutDoneGlowFade,
  },
  missed: {
    cornerColor: colors.workoutMissedGlow,
    fadeColor: colors.workoutMissedGlowFade,
  },
  planned: null,
};

export function statusGlow(status: WorkoutStatus): StatusGlow | null {
  return STATUS_GLOWS[status];
}
