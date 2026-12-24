import { complianceBand } from '../compliance';

describe('complianceBand', () => {
  it.each([
    [0, 'red'],
    [49.9, 'red'],
    [50, 'orange'],
    [79.9, 'orange'],
    [80, 'green'],
    [100, 'green'],
    [120, 'green'],
    [120.1, 'orange'],
    [150, 'orange'],
    [150.1, 'red'],
    [400, 'red'],
  ])('grades %d%% as %s, in Intervals.icu bands', (value, band) => {
    expect(complianceBand(value)).toBe(band);
  });
});
