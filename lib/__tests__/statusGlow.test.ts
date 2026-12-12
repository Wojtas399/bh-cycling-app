import { statusGlow } from '../statusGlow';
import theme from '@/constants/theme';

const { colors } = theme;

const alphaOf = (rgba: string) => Number(rgba.match(/([\d.]+)\)$/)?.[1]);

describe('statusGlow', () => {
  it('gives a completed Workout a green glow that fades to transparent', () => {
    expect(statusGlow('completed')).toEqual({
      cornerColor: colors.workoutDoneGlow,
      fadeColor: colors.workoutDoneGlowFade,
    });
    expect(colors.workoutDoneGlow).toMatch(/^rgba\(52, 199, 89, /);
    expect(alphaOf(colors.workoutDoneGlowFade)).toBe(0);
  });

  it('gives a missed Workout a red glow that fades to transparent', () => {
    expect(statusGlow('missed')).toEqual({
      cornerColor: colors.workoutMissedGlow,
      fadeColor: colors.workoutMissedGlowFade,
    });
    expect(colors.workoutMissedGlow).toMatch(/^rgba\(255, 59, 48, /);
    expect(alphaOf(colors.workoutMissedGlowFade)).toBe(0);
  });

  it('makes the green and red glows equally strong', () => {
    expect(alphaOf(colors.workoutDoneGlow)).toBeGreaterThan(0);
    expect(alphaOf(colors.workoutDoneGlow)).toBe(
      alphaOf(colors.workoutMissedGlow),
    );
  });

  it('gives a planned Workout no glow', () => {
    expect(statusGlow('planned')).toBeNull();
  });
});
