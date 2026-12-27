import { shownTitle } from '../shownTitle';

jest.mock('i18next', () => ({ t: (key: string) => key }));

describe('shownTitle', () => {
  it('shows a name without the spaces around it', () => {
    expect(shownTitle(' Sweet spot ', 'workout')).toBe('Sweet spot');
  });

  it.each([null, undefined, '', '   '])(
    'names an item called %p by its kind',
    name => {
      expect(shownTitle(name, 'workout')).toBe('common.untitled.workout');
      expect(shownTitle(name, 'activity')).toBe('common.untitled.activity');
      expect(shownTitle(name, 'race')).toBe('common.untitled.race');
    },
  );
});
