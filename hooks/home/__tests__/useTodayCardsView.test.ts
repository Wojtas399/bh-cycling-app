import { useTodayCardsView } from '../useTodayCardsView';
import {
  type TodayCardsState,
  useTodayCards,
} from '@/hooks/home/useTodayCards';
import {
  type WeightCardState,
  useWeightCard,
} from '@/hooks/home/useWeightCard';
import { renderHook } from '@testing-library/react-native';

jest.mock('@/hooks/home/useTodayCards', () => ({
  useTodayCards: jest.fn(),
}));

jest.mock('@/hooks/home/useWeightCard', () => ({
  useWeightCard: jest.fn(),
}));

const FITNESS_AND_WELLNESS_READY = {
  status: 'ready',
  fitness: { fitness: 43, fatigue: 50, form: -7 },
  wellness: [{ key: 'hrv', value: '52 ms' }],
} satisfies TodayCardsState;

const WEIGHT_READY = {
  status: 'ready',
  latest: { date: '2026-12-07', kilograms: 71.3 },
  trend: null,
} satisfies WeightCardState;

const TODAY_STATES = {
  loading: { status: 'loading' },
  hidden: { status: 'hidden' },
  needsConsent: { status: 'needsScope', prompt: 'needsConsent' },
  needsReauthorization: {
    status: 'needsScope',
    prompt: 'needsReauthorization',
  },
  ready: FITNESS_AND_WELLNESS_READY,
} satisfies Record<string, TodayCardsState>;

const WEIGHT_STATES = {
  loading: { status: 'loading' },
  hidden: { status: 'hidden' },
  needsConsent: { status: 'needsScope', prompt: 'needsConsent' },
  needsReauthorization: {
    status: 'needsScope',
    prompt: 'needsReauthorization',
  },
  empty: { status: 'empty' },
  ready: WEIGHT_READY,
} satisfies Record<string, WeightCardState>;

async function renderView(
  today: TodayCardsState,
  weight: WeightCardState,
  { showsWellnessCard = true } = {},
) {
  jest
    .mocked(useTodayCards)
    .mockReturnValue({ state: today, showsWellnessCard });
  jest.mocked(useWeightCard).mockReturnValue({ state: weight });

  const { result } = await renderHook(() => useTodayCardsView());

  return result.current.view;
}

describe('useTodayCardsView', () => {
  it.each(Object.entries(WEIGHT_STATES))(
    'shows only the consent prompt from the Fitness and Wellness read, whatever Weight is (%s)',
    async (_, weight) => {
      expect(await renderView(TODAY_STATES.needsConsent, weight)).toEqual({
        fitness: null,
        wellness: null,
        weight: null,
        consentPrompt: 'needsConsent',
      });
    },
  );

  it('asks to authorize again when the Fitness and Wellness read does, even with Weight asking for consent', async () => {
    expect(
      await renderView(
        TODAY_STATES.needsReauthorization,
        WEIGHT_STATES.needsConsent,
      ),
    ).toEqual({
      fitness: null,
      wellness: null,
      weight: null,
      consentPrompt: 'needsReauthorization',
    });
  });

  it.each([
    ['loading', TODAY_STATES.loading, TODAY_STATES.loading],
    ['ready', TODAY_STATES.ready, FITNESS_AND_WELLNESS_READY],
    ['hidden', TODAY_STATES.hidden, null],
  ] as const)(
    'puts the Weight read’s consent prompt in place of the Weight card, after Fitness and Wellness that are %s',
    async (_, today, fitnessAndWellness) => {
      expect(
        await renderView(today, WEIGHT_STATES.needsReauthorization),
      ).toEqual({
        fitness: fitnessAndWellness,
        wellness: fitnessAndWellness,
        weight: null,
        consentPrompt: 'needsReauthorization',
      });
    },
  );

  it.each([
    ['loading', WEIGHT_STATES.loading],
    ['empty', WEIGHT_STATES.empty],
    ['ready', WEIGHT_READY],
  ] as const)(
    'shows Fitness, Wellness and the %s Weight card with no consent prompt',
    async (_, weight) => {
      expect(await renderView(TODAY_STATES.ready, weight)).toEqual({
        fitness: FITNESS_AND_WELLNESS_READY,
        wellness: FITNESS_AND_WELLNESS_READY,
        weight,
        consentPrompt: null,
      });
    },
  );

  it('shows the Weight card alone when Fitness and Wellness are hidden', async () => {
    expect(await renderView(TODAY_STATES.hidden, WEIGHT_READY)).toEqual({
      fitness: null,
      wellness: null,
      weight: WEIGHT_READY,
      consentPrompt: null,
    });
  });

  it('shows Fitness and Wellness alone when Weight is hidden', async () => {
    expect(
      await renderView(TODAY_STATES.loading, WEIGHT_STATES.hidden),
    ).toEqual({
      fitness: { status: 'loading' },
      wellness: { status: 'loading' },
      weight: null,
      consentPrompt: null,
    });
  });

  it.each([
    ['loading', TODAY_STATES.loading],
    ['ready', FITNESS_AND_WELLNESS_READY],
  ] as const)(
    'drops the Wellness card but keeps the %s Fitness card when Wellness is off',
    async (_, today) => {
      expect(
        await renderView(today, WEIGHT_READY, { showsWellnessCard: false }),
      ).toEqual({
        fitness: today,
        wellness: null,
        weight: WEIGHT_READY,
        consentPrompt: null,
      });
    },
  );

  it('still asks for the Health Data Consent from the Fitness read when Wellness is off', async () => {
    expect(
      await renderView(TODAY_STATES.needsConsent, WEIGHT_STATES.hidden, {
        showsWellnessCard: false,
      }),
    ).toEqual({
      fitness: null,
      wellness: null,
      weight: null,
      consentPrompt: 'needsConsent',
    });
  });

  it('shows nothing when both are hidden', async () => {
    expect(await renderView(TODAY_STATES.hidden, WEIGHT_STATES.hidden)).toEqual(
      {
        fitness: null,
        wellness: null,
        weight: null,
        consentPrompt: null,
      },
    );
  });
});
