import { type WellnessInfoWords, wellnessInfoText } from '../wellnessInfo';

const WORDS: WellnessInfoWords = {
  explanations: {
    readiness: 'Gotowość do treningu.',
    sleep: 'Czas snu.',
    sleepScore: 'Ocena nocy.',
    hrv: 'Zmienność rytmu serca.',
    restingHr: 'Najniższe tętno.',
  },
  hrvKindShown: kind => `Teraz wykres pokazuje ${kind}.`,
};

describe('wellnessInfoText', () => {
  it.each([
    ['readiness', 'Gotowość do treningu.'],
    ['sleep', 'Czas snu.'],
    ['sleepScore', 'Ocena nocy.'],
    ['restingHr', 'Najniższe tętno.'],
  ] as const)('explains %s with its own text', (key, text) => {
    expect(wellnessInfoText({ key }, WORDS)).toBe(text);
  });

  it.each([
    ['rmssd', 'Zmienność rytmu serca. Teraz wykres pokazuje rMSSD.'],
    ['sdnn', 'Zmienność rytmu serca. Teraz wykres pokazuje SDNN.'],
  ] as const)(
    'names the HRV kind the chart follows when it is %s',
    (kind, text) => {
      expect(wellnessInfoText({ key: 'hrv', kind }, WORDS)).toBe(text);
    },
  );

  it('names no HRV kind when no day in the read window has HRV', () => {
    expect(wellnessInfoText({ key: 'hrv', kind: null }, WORDS)).toBe(
      'Zmienność rytmu serca.',
    );
  });
});
