import type { FitnessChartState } from '../../hooks/fitness/useFitnessChart';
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

  describe('on the Fitness chart', () => {
    it('offers Landscape View once the days have loaded', () => {
      const loaded: FitnessChartState = {
        status: 'ready',
        days: [
          {
            date: '2026-12-14',
            fitness: 52,
            fatigue: 61,
            form: -9,
            load: 80,
          },
        ],
      };

      expect(offersLandscapeView(loaded)).toBe(true);
    });

    it('offers nothing while the Fitness chart waits for Health Data Consent', () => {
      const waiting: FitnessChartState = {
        status: 'needsScope',
        prompt: 'needsConsent',
      };

      expect(offersLandscapeView(waiting)).toBe(false);
    });
  });
});
