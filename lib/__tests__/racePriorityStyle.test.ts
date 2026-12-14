import {
  racePriorityColor,
  racePriorityMeaning,
  racePriorityNameKey,
  racePriorityStyle,
} from '../racePriorityStyle';
import theme from '@/constants/theme';
import i18n from '@/i18n';
import pl from '@/i18n/locales/pl';

const { colors } = theme;
const t = i18n.getFixedT('pl');

describe('racePriorityStyle', () => {
  it.each([
    {
      priority: 'A',
      meaning: 'goal',
      podium: 'gold',
      color: 'raceGold',
      borderColor: 'raceGoldBorder',
    },
    {
      priority: 'B',
      meaning: 'important',
      podium: 'silver',
      color: 'raceSilver',
      borderColor: 'raceSilverBorder',
    },
    {
      priority: 'C',
      meaning: 'minor',
      podium: 'bronze',
      color: 'raceBronze',
      borderColor: 'raceBronzeBorder',
    },
  ] as const)(
    'draws the $meaning Race ($priority) in $podium with a dimmed $podium border',
    ({ priority, color, borderColor }) => {
      expect(racePriorityStyle(priority, { increaseContrast: false })).toEqual({
        color,
        borderColor,
      });
    },
  );

  it.each(['A', 'B', 'C'] as const)(
    'draws the border of a Race of priority %s in its full podium colour when the athlete asks for higher contrast',
    priority => {
      const { color, borderColor } = racePriorityStyle(priority, {
        increaseContrast: true,
      });

      expect(borderColor).toBe(color);
    },
  );

  it.each([
    ['A', 'goal'],
    ['B', 'important'],
    ['C', 'minor'],
  ] as const)('gives priority %s the %s meaning', (priority, meaning) => {
    expect(racePriorityMeaning(priority)).toBe(meaning);
  });

  it('uses gold, silver and bronze as the podium colours', () => {
    expect(colors.raceGold).toBe('#FFC53D');
    expect(colors.raceSilver).toBe('#C7CDD6');
    expect(colors.raceBronze).toBe('#C98A4B');
  });

  it('colours a Race only in its podium colour, never in red', () => {
    const raceTokens = Object.keys(colors)
      .filter(token => token.startsWith('race'))
      .sort();

    expect(raceTokens).toEqual([
      'raceBronze',
      'raceBronzeBorder',
      'raceGold',
      'raceGoldBorder',
      'raceSilver',
      'raceSilverBorder',
    ]);
  });

  it('dims each podium border to 35% of its colour', () => {
    expect(colors.raceGoldBorder).toBe('rgba(255, 197, 61, 0.35)');
    expect(colors.raceSilverBorder).toBe('rgba(199, 205, 214, 0.35)');
    expect(colors.raceBronzeBorder).toBe('rgba(201, 138, 75, 0.35)');
  });

  it('names each priority by its meaning, never by its letter', () => {
    expect(pl.race.priorityName).toEqual({
      goal: 'Wyścig docelowy',
      important: 'Wyścig ważny',
      minor: 'Wyścig pomniejszy',
    });
  });

  it('shows the athlete no Race Priority letter in any string', () => {
    const showsALetter = /\{\{priority\}\}|wyścig [ABC]\b/i;

    expect(stringsIn(pl).filter(text => showsALetter.test(text))).toEqual([]);
  });
});

function stringsIn(value: unknown): string[] {
  if (typeof value === 'string') return [value];

  if (typeof value === 'object' && value !== null) {
    return Object.values(value).flatMap(stringsIn);
  }

  return [];
}

describe('racePriorityColor', () => {
  it.each([
    { priority: 'A', podium: 'gold', color: 'raceGold' },
    { priority: 'B', podium: 'silver', color: 'raceSilver' },
    { priority: 'C', podium: 'bronze', color: 'raceBronze' },
  ] as const)(
    'colours a Race of priority $priority in $podium whatever the contrast setting',
    ({ priority, color }) => {
      expect(racePriorityColor(priority)).toBe(color);
      expect(racePriorityColor(priority)).toBe(
        racePriorityStyle(priority, { increaseContrast: true }).color,
      );
      expect(racePriorityColor(priority)).toBe(
        racePriorityStyle(priority, { increaseContrast: false }).color,
      );
    },
  );
});

describe('racePriorityNameKey', () => {
  it.each([
    { priority: 'A', nameKey: 'race.priorityName.goal' },
    { priority: 'B', nameKey: 'race.priorityName.important' },
    { priority: 'C', nameKey: 'race.priorityName.minor' },
  ] as const)(
    'names a Race of priority $priority by $nameKey wherever no colour is drawn',
    ({ priority, nameKey }) => {
      expect(racePriorityNameKey(priority)).toBe(nameKey);
    },
  );

  it('reads a Race in the week agenda and in the Race header by its meaning name, never by its letter', () => {
    const priorityName = t(racePriorityNameKey('B'));

    expect(t('calendar.week.race', { priorityName })).toBe('Wyścig ważny');
    expect(t('calendar.week.racePaired', { priorityName })).toBe(
      'Wyścig ważny wykonany',
    );
    expect(
      t('activityDetails.raceHeader', {
        priorityName,
        name: 'Mazovia Maraton',
      }),
    ).toBe('Wyścig ważny: Mazovia Maraton. Otwiera szczegóły wyścigu');
  });
});
