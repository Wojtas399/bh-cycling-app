import { LOAD_TIMEOUT } from '../support/constants';
import { test } from '../support/fixtures';
import { expectWiderThanTall } from '../support/landscapeView';
import {
  byComposedLabel,
  firstSentence,
  scrollBackUpTo,
  tapClearOfTabBar,
} from '../support/locators';
import { planSeed } from '../support/seedPlan';
import { signIn } from '../support/signIn';
import { type Screen, expect } from 'e2e';

const { events, wellness } = planSeed(new Date());
const { latestSpoken } = wellness;
const WELLNESS_CARD_IN_ANY_STATE =
  /^(Wczytywanie Wellness|(Wellness: .+|Brak danych na dziś)\. Otwiera ekran Wellness)$/;
const SECTIONS_BELOW_READINESS_IN_CARD_ORDER = [
  latestSpoken.sleep,
  latestSpoken.sleepScore,
  latestSpoken.hrv,
  latestSpoken.restingHr,
];

async function setWellnessSwitch(
  screen: Screen,
  { checked }: { checked: boolean },
): Promise<void> {
  await screen.getByText(/Ustawienia/).tap();

  const wellnessSwitch = screen.getByRole('switch', /^Wellness$/);

  await screen.scrollUntilVisible(wellnessSwitch);
  await expect(wellnessSwitch).toBeEnabled(LOAD_TIMEOUT);
  await (checked ? wellnessSwitch.check() : wellnessSwitch.uncheck());
  await expect(wellnessSwitch).toBeChecked({ checked });

  await screen.getByText(/Główna/).tap();
}

test('Ustawienia → Wellness on → Home → Wellness card → seeded sections over rok → Tętno spoczynkowe info → Tętno spoczynkowe sideways → Wellness off: no Wellness card, Fitness stays → Wellness on', async ({
  screen,
}) => {
  await signIn(screen);

  await setWellnessSwitch(screen, { checked: true });

  const anyWellnessCard = byComposedLabel(screen, WELLNESS_CARD_IN_ANY_STATE);
  const wellnessCardWithTodayCleared = byComposedLabel(
    screen,
    /^Brak danych na dziś\. Otwiera ekran Wellness$/,
  );

  await screen.scrollUntilVisible(anyWellnessCard, LOAD_TIMEOUT);
  await expect(wellnessCardWithTodayCleared).toBeVisible(LOAD_TIMEOUT);
  await tapClearOfTabBar(screen, wellnessCardWithTodayCleared);

  const pushedScreenBack = screen.getByLabel(/^Wstecz$/);
  const readiness = byComposedLabel(
    screen,
    firstSentence(latestSpoken.readiness),
  );

  await expect(pushedScreenBack).toBeVisible();
  await expect(readiness).toBeVisible(LOAD_TIMEOUT);

  await screen.getByText(/^rok$/).tap();
  await expect(readiness).toBeVisible();

  for (const spoken of SECTIONS_BELOW_READINESS_IN_CARD_ORDER) {
    await screen.scrollUntilVisible(
      byComposedLabel(screen, firstSentence(spoken)),
    );
  }

  const restingHeartRateInfo = screen.getByLabel(
    /^Informacje: Tętno spoczynkowe$/,
  );
  const restingHeartRateExplanation = screen.getByText(
    /^Najniższe tętno w spoczynku/,
  );

  await screen.scrollUntilVisible(restingHeartRateInfo);
  await restingHeartRateInfo.tap();
  await expect(restingHeartRateExplanation).toBeVisible();

  await screen
    .getByTestId('wellness-info-sheet')
    .getByLabel(/^Zamknij$/)
    .tap();
  await expect(restingHeartRateExplanation).toBeHidden();

  const landscapeView = screen.getByTestId('landscape-view');

  await screen.getByLabel(/^Pokaż wykres w poziomie: Tętno spoczynkowe$/).tap();
  await expect(landscapeView).toBeVisible();
  await expectWiderThanTall(landscapeView);
  await expect(screen.getByText(/^Tętno spoczynkowe$/)).toBeVisible();

  await screen.getByLabel(/^Zamknij$/).tap();
  await expect(landscapeView).toBeHidden();

  await pushedScreenBack.tap();
  await expect(pushedScreenBack).toBeHidden();

  await setWellnessSwitch(screen, { checked: false });

  const lastTileAboveWellness = byComposedLabel(
    screen,
    new RegExp(`^Wyścig docelowy: ${events.race.name}, Bieg$`),
  );

  await expect(lastTileAboveWellness).toBeVisible();
  await expect(anyWellnessCard).toBeAttached({ attached: false });
  await scrollBackUpTo(
    screen,
    byComposedLabel(screen, /Otwiera ekran Fitness i zmęczenie$/),
  );

  await setWellnessSwitch(screen, { checked: true });
  await screen.scrollUntilVisible(anyWellnessCard, LOAD_TIMEOUT);
});
