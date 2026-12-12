import { statusGlow } from '../statusGlow';

describe('statusGlow', () => {
  it('gives a completed Workout a green glow at 22% that fades to transparent green', () => {
    expect(statusGlow('completed')).toEqual({
      corner: 'rgba(52, 199, 89, 0.22)',
      fade: 'rgba(52, 199, 89, 0)',
    });
  });
});
