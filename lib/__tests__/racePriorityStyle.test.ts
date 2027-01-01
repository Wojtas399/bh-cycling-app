import {
  racePriorityColor,
  racePriorityNameKey,
  racePriorityStyle,
} from '../racePriorityStyle';
import i18n from '@/i18n';
import pl from '@/i18n/locales/pl';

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
      expect(racePriorityColor(priority)).toBe(color);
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
