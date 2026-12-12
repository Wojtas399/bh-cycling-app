import { statusGlow } from '../statusGlow';

describe('statusGlow', () => {
  it('gives a completed Workout a green glow at 22% that fades to transparent green', () => {
    expect(statusGlow('completed')).toEqual({
      corner: 'rgba(52, 199, 89, 0.22)',
      fade: 'rgba(52, 199, 89, 0)',
    });
  });

  it('gives a missed Workout a red glow as strong as the green one', () => {
    expect(statusGlow('missed')).toEqual({
      corner: 'rgba(255, 59, 48, 0.22)',
      fade: 'rgba(255, 59, 48, 0)',
    });
  });

  it('gives a planned Workout no glow', () => {
    expect(statusGlow('planned')).toBeNull();
  });
});
