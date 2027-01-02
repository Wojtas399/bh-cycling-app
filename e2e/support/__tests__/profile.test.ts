import { pointOnProfilePlot } from '../profile';

jest.mock('e2e', () => ({}));

describe('pointOnProfilePlot', () => {
  const card = { x: 16, y: 300, width: 344, height: 170 };
  const TIME_LABEL_HEIGHT = 16;

  it.each([
    [0, 60],
    [0.25, 135],
    [1, 360],
  ])(
    'puts share %d of the plot at x %d, right of the 44 pt power labels, from the plot start at 0 to the card edge at 1',
    (plotShare, x) => {
      expect(pointOnProfilePlot(card, plotShare).x).toBe(x);
    },
  );

  it('stays across the strips, above the time labels under them', () => {
    const { y } = pointOnProfilePlot(card, 0.6);

    expect(y).toBeGreaterThan(card.y);
    expect(y).toBeLessThan(card.y + card.height - TIME_LABEL_HEIGHT);
  });
});
