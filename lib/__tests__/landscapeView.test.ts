import { offersLandscapeView } from '../landscapeView';

describe('offersLandscapeView', () => {
  it('offers Landscape View for a chart that has loaded data to draw', () => {
    expect(offersLandscapeView({ status: 'ready' })).toBe(true);
  });

  it.each([
    'loading',
    'error',
    'empty',
    'off',
    'notConnected',
    'needsScope',
  ] as const)('offers nothing while the chart status is %s', status => {
    expect(offersLandscapeView({ status })).toBe(false);
  });
});
