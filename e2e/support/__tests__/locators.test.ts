import {
  COMPLIANCE_INDICATOR_LABEL,
  endsAbove,
  firstSentence,
  weekRowLabel,
  wholeText,
  workoutTileReadingCompliance,
} from '../locators';

jest.mock('e2e', () => ({}));

describe('weekRowLabel', () => {
  it.each([
    ['planned', 'Trening zaplanowany, E2E Sweet Spot, 1 godz.'],
    ['completed', 'Trening wykonany, E2E Sweet Spot, 1 godz., obciążenie 52'],
    ['missed', 'Trening pominięty, E2E Sweet Spot'],
  ] as const)(
    'matches a %s Workout row by its composed label, Workout Status first',
    (status, label) => {
      expect(label).toMatch(weekRowLabel({ status, name: 'E2E Sweet Spot' }));
      expect(label).toMatch(
        weekRowLabel({ status: 'any', name: 'E2E Sweet Spot' }),
      );
    },
  );

  it('leaves out a row whose name only starts with the Workout name', () => {
    expect('Trening zaplanowany, E2E Sweet Spot 2, 1 godz.').not.toMatch(
      weekRowLabel({ status: 'any', name: 'E2E Sweet Spot' }),
    );
  });

  it('leaves out a row with another Workout Status', () => {
    expect('Trening wykonany, E2E Sweet Spot, 1 godz.').not.toMatch(
      weekRowLabel({ status: 'planned', name: 'E2E Sweet Spot' }),
    );
  });

  it('matches a completed Workout row that reads its Compliance right after the name, before its figures', () => {
    const readsCompliance = weekRowLabel({
      status: 'completed',
      name: 'E2E Threshold',
      readsCompliance: true,
    });

    expect(
      'Trening wykonany, E2E Threshold, zgodność z planem 105%, 20 min, obciążenie 22',
    ).toMatch(readsCompliance);
    expect('Trening wykonany, E2E Threshold, zgodność z planem 5%').toMatch(
      readsCompliance,
    );
  });

  it('leaves out a row that reads no Compliance, or the words without a percentage', () => {
    const readsCompliance = weekRowLabel({
      status: 'completed',
      name: 'E2E Threshold',
      readsCompliance: true,
    });

    expect(
      'Trening wykonany, E2E Threshold, 20 min, obciążenie 22',
    ).not.toMatch(readsCompliance);
    expect(
      'Trening wykonany, E2E Threshold, zgodność z planem, 20 min',
    ).not.toMatch(readsCompliance);
  });
});

describe('workoutTileReadingCompliance', () => {
  const tile = workoutTileReadingCompliance('E2E Threshold');

  it('matches a Workout tile that reads the caption before the percentage, after the texts it shows above it', () => {
    expect('E2E Threshold, Dziś, 20m, zgodność z planem 105%').toMatch(tile);
    expect('E2E Threshold, zgodność z planem 5%').toMatch(tile);
  });

  it('leaves out a tile that reads the percentage before the caption', () => {
    expect('E2E Threshold, Dziś, 20m, 105%, zgodność z planem').not.toMatch(
      tile,
    );
  });

  it('leaves out a tile that reads no Compliance, or another Workout whose name starts the same', () => {
    expect('E2E Threshold, Dziś, 20m').not.toMatch(tile);
    expect('E2E Threshold Ride, Dziś, zgodność z planem 105%').not.toMatch(
      tile,
    );
  });
});

describe('COMPLIANCE_INDICATOR_LABEL', () => {
  it('matches the indicator Workout Details reads on its own, with its percentage', () => {
    expect('zgodność z planem 105%').toMatch(COMPLIANCE_INDICATOR_LABEL);
    expect('zgodność z planem 0%').toMatch(COMPLIANCE_INDICATOR_LABEL);
  });

  it('leaves out the Home tile under the pushed screen, whose label reads the indicator after the name', () => {
    expect('E2E Threshold, Dziś, 20m, zgodność z planem 105%').not.toMatch(
      COMPLIANCE_INDICATOR_LABEL,
    );
  });

  it('leaves out the caption alone, with no percentage', () => {
    expect('zgodność z planem').not.toMatch(COMPLIANCE_INDICATOR_LABEL);
  });
});

describe('endsAbove', () => {
  const tabBar = { y: 800, height: 80 };

  it('is true for a row that ends at or above the tab bar', () => {
    expect(endsAbove({ y: 300, height: 120 }, tabBar)).toBe(true);
    expect(endsAbove({ y: 680, height: 120 }, tabBar)).toBe(true);
  });

  it('is false for a row the tab bar covers, in part or whole', () => {
    expect(endsAbove({ y: 700, height: 120 }, tabBar)).toBe(false);
    expect(endsAbove({ y: 820, height: 40 }, tabBar)).toBe(false);
  });

  it('is false when either has no box', () => {
    expect(endsAbove(null, tabBar)).toBe(false);
    expect(endsAbove({ y: 300, height: 120 }, null)).toBe(false);
  });
});

describe('wholeText', () => {
  it('matches the text whole, so the screen under a pushed screen, whose label only starts with it, is left out', () => {
    expect('E2E Sweet Spot').toMatch(wholeText('E2E Sweet Spot'));
    expect('E2E Sweet Spot, 1 godz.').not.toMatch(wholeText('E2E Sweet Spot'));
  });
});

describe('firstSentence', () => {
  it('matches a composed label that opens with the text as a whole sentence, alone or with more after it', () => {
    expect('HRV 58 ms, Wczoraj').toMatch(firstSentence('HRV 58 ms, Wczoraj'));
    expect('HRV 58 ms, Wczoraj. Średnia z okresu 55 ms').toMatch(
      firstSentence('HRV 58 ms, Wczoraj'),
    );
  });

  it('leaves out a label whose first sentence only starts with the text', () => {
    expect('Sen 7 godz. 30 min, Wczoraj. Średnia z okresu 7 godz.').not.toMatch(
      firstSentence('Sen 7 godz.'),
    );
  });
});
