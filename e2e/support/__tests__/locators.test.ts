import { firstSentence, weekRowLabel, wholeText } from '../locators';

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
