import { type HomeView, useHomeView } from '../useHomeView';
import { HEALTH_DATA_CONSENT_VERSION } from '@/constants/legal';
import { type NextRace, useNextRace } from '@/hooks/home/useNextRace';
import {
  type TodayCardsState,
  useTodayCards,
} from '@/hooks/home/useTodayCards';
import { useUpcomingWorkouts } from '@/hooks/home/useUpcomingWorkouts';
import {
  type WeightCardState,
  useWeightCard,
} from '@/hooks/home/useWeightCard';
import type { IntervalsRead } from '@/hooks/useIntervalsRead';
import { type Preferences, usePreferences } from '@/hooks/usePreferences';
import type { UpcomingItem } from '@/lib/upcomingWorkouts';
import { workoutItem } from '@/test-utils/calendarItems';
import { fakeIntervalsRead } from '@/test-utils/intervalsRead';
import { preferences } from '@/test-utils/preferences';
import { renderHook } from '@testing-library/react-native';

jest.mock('@/hooks/home/useTodayCards', () => ({
  useTodayCards: jest.fn(),
}));

jest.mock('@/hooks/home/useWeightCard', () => ({
  useWeightCard: jest.fn(),
}));

jest.mock('@/hooks/home/useNextRace', () => ({
  useNextRace: jest.fn(),
}));

jest.mock('@/hooks/home/useUpcomingWorkouts', () => ({
  useUpcomingWorkouts: jest.fn(),
}));

jest.mock('@/hooks/usePreferences', () => ({
  usePreferences: jest.fn(),
}));

const enterWeight = jest.fn();

const declineConsent = jest.fn();

const CONSENT_PROMPT = {
  card: 'consentPrompt',
  prompt: 'needsConsent',
  onDecline: declineConsent,
} as const;

const REAUTHORIZATION_PROMPT = {
  card: 'consentPrompt',
  prompt: 'needsReauthorization',
  onDecline: null,
} as const;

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

const UPCOMING_ITEMS: UpcomingItem[] = [
  { ...workoutItem(), dayLabel: 'today' },
];

const NO_RACE_AHEAD = { next: undefined, settled: true };

const RACE_UNSETTLED = { next: undefined, settled: false };

const NEXT_RACE: NextRace = {
  race: {
    id: 7,
    name: 'Mazovia Maraton',
    priority: 'A',
    date: '2026-12-30',
    sport: 'Ride',
  },
  countdown: 4,
};

async function renderView(
  today: TodayCardsState,
  weight: WeightCardState,
  {
    showsWellnessCard = true,
    weightCardOffersEntry = false,
    upcoming = fakeIntervalsRead({ data: UPCOMING_ITEMS }),
    nextRace = NO_RACE_AHEAD,
    storedPreferences = {},
  }: {
    showsWellnessCard?: boolean;
    weightCardOffersEntry?: boolean;
    upcoming?: IntervalsRead<UpcomingItem[]>;
    nextRace?: { next: NextRace | undefined; settled: boolean };
    storedPreferences?: Partial<Preferences>;
  } = {},
) {
  jest
    .mocked(useTodayCards)
    .mockReturnValue({ state: today, showsWellnessCard });
  jest
    .mocked(useWeightCard)
    .mockReturnValue({ state: weight, canEnterWeight: weightCardOffersEntry });
  jest.mocked(useNextRace).mockReturnValue(nextRace);
  jest.mocked(useUpcomingWorkouts).mockReturnValue(upcoming);
  jest.mocked(usePreferences).mockReturnValue(
    preferences({
      declineHealthDataConsent: declineConsent,
      ...storedPreferences,
    }),
  );

  const { result } = await renderHook(() => useHomeView(enterWeight));

  return result.current.view;
}

function shownHome(
  parts: Partial<Extract<HomeView, { status: 'shown' }>>,
): HomeView {
  return {
    status: 'shown',
    fitnessSlot: null,
    nextRace: null,
    list: { status: 'ready', items: UPCOMING_ITEMS },
    wellness: null,
    weight: null,
    onEnterWeight: null,
    ...parts,
  };
}

describe('useHomeView', () => {
  it.each(Object.entries(WEIGHT_STATES))(
    'puts the consent prompt from the Fitness and Wellness read, which the athlete can decline, in the Fitness slot and leaves out every card, whatever Weight is (%s)',
    async (_, weight) => {
      expect(await renderView(TODAY_STATES.needsConsent, weight)).toEqual(
        shownHome({
          fitnessSlot: CONSENT_PROMPT,
        }),
      );
    },
  );

  it.each([
    ['Fitness and Wellness', TODAY_STATES.needsConsent, WEIGHT_STATES.hidden],
    ['Weight', TODAY_STATES.hidden, WEIGHT_STATES.needsConsent],
  ] as const)(
    'leaves the Fitness slot empty when the athlete declined the current consent version and the %s read asks for consent',
    async (_, today, weight) => {
      expect(
        await renderView(today, weight, {
          storedPreferences: {
            declinedHealthDataConsentVersion: HEALTH_DATA_CONSENT_VERSION,
          },
        }),
      ).toEqual(shownHome({}));
    },
  );

  it('asks for the consent again when the athlete declined an older consent version', async () => {
    expect(
      await renderView(TODAY_STATES.needsConsent, WEIGHT_STATES.hidden, {
        storedPreferences: {
          declinedHealthDataConsentVersion: HEALTH_DATA_CONSENT_VERSION - 1,
        },
      }),
    ).toEqual(shownHome({ fitnessSlot: CONSENT_PROMPT }));
  });

  it('brings the cards back once the athlete gives the consent in Settings after declining it', async () => {
    expect(
      await renderView(FITNESS_AND_WELLNESS_READY, WEIGHT_READY, {
        storedPreferences: {
          declinedHealthDataConsentVersion: HEALTH_DATA_CONSENT_VERSION,
        },
      }),
    ).toEqual(
      shownHome({
        fitnessSlot: { card: 'fitness', state: FITNESS_AND_WELLNESS_READY },
        wellness: FITNESS_AND_WELLNESS_READY,
        weight: WEIGHT_READY,
      }),
    );
  });

  it('leaves the Fitness slot empty while the preferences load, so the consent prompt does not flash for an athlete who declined it', async () => {
    expect(
      await renderView(TODAY_STATES.needsConsent, WEIGHT_STATES.hidden, {
        storedPreferences: { loading: true },
      }),
    ).toEqual(shownHome({}));
  });

  it.each([
    [
      'declined the current consent version',
      { declinedHealthDataConsentVersion: HEALTH_DATA_CONSENT_VERSION },
    ],
    ['still has the preferences loading', { loading: true }],
  ] as const)(
    'asks to authorize again when the athlete %s, since that prompt reports lost access',
    async (_, storedPreferences) => {
      expect(
        await renderView(
          TODAY_STATES.needsReauthorization,
          WEIGHT_STATES.needsReauthorization,
          { storedPreferences },
        ),
      ).toEqual(shownHome({ fitnessSlot: REAUTHORIZATION_PROMPT }));
    },
  );

  it('asks to authorize again, with no way to decline, when the Fitness and Wellness read does, even with Weight asking for consent', async () => {
    expect(
      await renderView(
        TODAY_STATES.needsReauthorization,
        WEIGHT_STATES.needsConsent,
      ),
    ).toEqual(
      shownHome({
        fitnessSlot: REAUTHORIZATION_PROMPT,
      }),
    );
  });

  it('puts the Weight read’s consent prompt, which the athlete can decline, in the Fitness slot when Fitness and Wellness are hidden', async () => {
    expect(
      await renderView(TODAY_STATES.hidden, WEIGHT_STATES.needsConsent),
    ).toEqual(shownHome({ fitnessSlot: CONSENT_PROMPT }));
  });

  it.each([
    ['loading', TODAY_STATES.loading, TODAY_STATES.loading],
    ['ready', TODAY_STATES.ready, FITNESS_AND_WELLNESS_READY],
    ['hidden', TODAY_STATES.hidden, null],
  ] as const)(
    'puts the Weight read’s consent prompt in the Fitness slot, with Wellness that is %s below the list',
    async (_, today, wellness) => {
      expect(
        await renderView(today, WEIGHT_STATES.needsReauthorization),
      ).toEqual(
        shownHome({
          fitnessSlot: REAUTHORIZATION_PROMPT,
          wellness,
        }),
      );
    },
  );

  it.each([
    ['loading', WEIGHT_STATES.loading],
    ['empty', WEIGHT_STATES.empty],
    ['ready', WEIGHT_READY],
  ] as const)(
    'shows the Fitness card in its slot, and Wellness and the %s Weight card below the list',
    async (_, weight) => {
      expect(await renderView(TODAY_STATES.ready, weight)).toEqual(
        shownHome({
          fitnessSlot: { card: 'fitness', state: FITNESS_AND_WELLNESS_READY },
          wellness: FITNESS_AND_WELLNESS_READY,
          weight,
        }),
      );
    },
  );

  it('leaves the Fitness slot empty and shows the Weight card alone when Fitness and Wellness are hidden', async () => {
    expect(await renderView(TODAY_STATES.hidden, WEIGHT_READY)).toEqual(
      shownHome({ weight: WEIGHT_READY }),
    );
  });

  it('shows Fitness and Wellness alone when Weight is hidden', async () => {
    expect(
      await renderView(TODAY_STATES.loading, WEIGHT_STATES.hidden),
    ).toEqual(
      shownHome({
        fitnessSlot: { card: 'fitness', state: { status: 'loading' } },
        wellness: { status: 'loading' },
      }),
    );
  });

  it.each([
    ['loading', TODAY_STATES.loading],
    ['ready', FITNESS_AND_WELLNESS_READY],
  ] as const)(
    'drops the Wellness card but keeps the %s Fitness card when Wellness is off',
    async (_, today) => {
      expect(
        await renderView(today, WEIGHT_READY, { showsWellnessCard: false }),
      ).toEqual(
        shownHome({
          fitnessSlot: { card: 'fitness', state: today },
          weight: WEIGHT_READY,
        }),
      );
    },
  );

  it('still asks for the Health Data Consent from the Fitness read when Wellness is off', async () => {
    expect(
      await renderView(TODAY_STATES.needsConsent, WEIGHT_STATES.hidden, {
        showsWellnessCard: false,
      }),
    ).toEqual(
      shownHome({
        fitnessSlot: CONSENT_PROMPT,
      }),
    );
  });

  it('shows only the list when every card is hidden', async () => {
    expect(await renderView(TODAY_STATES.hidden, WEIGHT_STATES.hidden)).toEqual(
      shownHome({}),
    );
  });

  it.each([
    ['ready', WEIGHT_READY],
    ['empty', WEIGHT_STATES.empty],
  ] as const)(
    'lets the %s Weight card open the Weight entry when the Weight card allows it',
    async (_, weight) => {
      const view = await renderView(TODAY_STATES.ready, weight, {
        weightCardOffersEntry: true,
      });

      expect(view).toMatchObject({ weight, onEnterWeight: enterWeight });
    },
  );

  it('shows the Fitness slot and the list loading, and holds Wellness and Weight back, until the list has data', async () => {
    expect(
      await renderView(TODAY_STATES.ready, WEIGHT_READY, {
        weightCardOffersEntry: true,
        upcoming: fakeIntervalsRead({}),
      }),
    ).toEqual(
      shownHome({
        fitnessSlot: { card: 'fitness', state: FITNESS_AND_WELLNESS_READY },
        list: { status: 'loading' },
      }),
    );
  });

  it('keeps the consent prompt in the Fitness slot while the list loads', async () => {
    expect(
      await renderView(TODAY_STATES.needsConsent, WEIGHT_STATES.needsConsent, {
        upcoming: fakeIntervalsRead({}),
      }),
    ).toEqual(
      shownHome({
        fitnessSlot: CONSENT_PROMPT,
        list: { status: 'loading' },
      }),
    );
  });

  it('shows the empty list with Wellness and Weight below it', async () => {
    expect(
      await renderView(TODAY_STATES.ready, WEIGHT_READY, {
        upcoming: fakeIntervalsRead({ data: [] }),
      }),
    ).toEqual(
      shownHome({
        fitnessSlot: { card: 'fitness', state: FITNESS_AND_WELLNESS_READY },
        list: { status: 'ready', items: [] },
        wellness: FITNESS_AND_WELLNESS_READY,
        weight: WEIGHT_READY,
      }),
    );
  });

  it('keeps the list loading, and Wellness and Weight back, until the Next Race read has settled', async () => {
    expect(
      await renderView(TODAY_STATES.ready, WEIGHT_READY, {
        weightCardOffersEntry: true,
        nextRace: RACE_UNSETTLED,
      }),
    ).toEqual(
      shownHome({
        fitnessSlot: { card: 'fitness', state: FITNESS_AND_WELLNESS_READY },
        list: { status: 'loading' },
      }),
    );
  });

  it('shows the Next Race card between the Fitness slot and the list', async () => {
    expect(
      await renderView(TODAY_STATES.ready, WEIGHT_READY, {
        nextRace: { next: NEXT_RACE, settled: true },
      }),
    ).toEqual(
      shownHome({
        fitnessSlot: { card: 'fitness', state: FITNESS_AND_WELLNESS_READY },
        nextRace: NEXT_RACE,
        wellness: FITNESS_AND_WELLNESS_READY,
        weight: WEIGHT_READY,
      }),
    );
  });

  it('shows the Next Race card while the list still loads', async () => {
    expect(
      await renderView(TODAY_STATES.ready, WEIGHT_READY, {
        upcoming: fakeIntervalsRead({}),
        nextRace: { next: NEXT_RACE, settled: true },
      }),
    ).toEqual(
      shownHome({
        fitnessSlot: { card: 'fitness', state: FITNESS_AND_WELLNESS_READY },
        nextRace: NEXT_RACE,
        list: { status: 'loading' },
      }),
    );
  });

  it('shows nothing when the list fails with nothing to show', async () => {
    expect(
      await renderView(TODAY_STATES.ready, WEIGHT_READY, {
        upcoming: fakeIntervalsRead({ isError: true }),
        nextRace: { next: NEXT_RACE, settled: true },
      }),
    ).toEqual({ status: 'listFailed' });
  });

  it('keeps the list it already has, and the cards, when reading it again fails', async () => {
    expect(
      await renderView(TODAY_STATES.ready, WEIGHT_READY, {
        upcoming: fakeIntervalsRead({ data: UPCOMING_ITEMS, isError: true }),
      }),
    ).toEqual(
      shownHome({
        fitnessSlot: { card: 'fitness', state: FITNESS_AND_WELLNESS_READY },
        wellness: FITNESS_AND_WELLNESS_READY,
        weight: WEIGHT_READY,
      }),
    );
  });

  it('offers no Weight entry when the Fitness and Wellness consent prompt leaves out the Weight card', async () => {
    const view = await renderView(TODAY_STATES.needsConsent, WEIGHT_READY, {
      weightCardOffersEntry: true,
    });

    expect(view).toMatchObject({ weight: null, onEnterWeight: null });
  });
});
