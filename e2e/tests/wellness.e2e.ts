import { LOAD_TIMEOUT } from '../support/constants';
import { test } from '../support/fixtures';
import {
  byComposedLabel,
  firstSentence,
  tapClearOfTabBar,
} from '../support/locators';
import { planSeed } from '../support/seedPlan';
import { signIn } from '../support/signIn';
import { expect } from 'e2e';

const { latestSpoken } = planSeed(new Date()).wellness;
const WELLNESS_CARD_LOADING_OR_SHOWN =
  /^(Wczytywanie Wellness|Pokaż więcej\. Otwiera ekran Wellness)$/;
const SECTIONS_BELOW_READINESS_IN_CARD_ORDER = [
  latestSpoken.sleep,
  latestSpoken.sleepScore,
  latestSpoken.hrv,
  latestSpoken.restingHr,
];

test('Ustawienia → Wellness on → Home → Wellness Pokaż więcej → seeded sections over rok → Tętno spoczynkowe info → Wellness off: no Wellness card, Fitness stays → Wellness on', async ({
  screen,
}) => {
  await signIn(screen);

  await screen.getByText(/Ustawienia/).tap();

  const wellnessSwitch = screen.getByRole('switch', /^Wellness$/);

  await screen.scrollUntilVisible(wellnessSwitch);
  await expect(wellnessSwitch).toBeEnabled(LOAD_TIMEOUT);
  await wellnessSwitch.check();
  await expect(wellnessSwitch).toBeChecked();

  await screen.getByText(/Główna/).tap();

  const anyWellnessCard = byComposedLabel(
    screen,
    WELLNESS_CARD_LOADING_OR_SHOWN,
  );
  const seeMore = byComposedLabel(
    screen,
    /^Pokaż więcej\. Otwiera ekran Wellness$/,
  );

  await screen.scrollUntilVisible(anyWellnessCard, LOAD_TIMEOUT);
  await expect(seeMore).toBeVisible(LOAD_TIMEOUT);
  await tapClearOfTabBar(screen, seeMore);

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

  await pushedScreenBack.tap();
  await expect(pushedScreenBack).toBeHidden();

  await screen.getByText(/Ustawienia/).tap();
  await screen.scrollUntilVisible(wellnessSwitch);
  await wellnessSwitch.uncheck();
  await expect(wellnessSwitch).toBeChecked({ checked: false });

  await screen.getByText(/Główna/).tap();
  await expect(
    byComposedLabel(screen, /Otwiera ekran Fitness i zmęczenie$/),
  ).toBeAttached();
  await expect(anyWellnessCard).toBeAttached({ attached: false });

  await screen.getByText(/Ustawienia/).tap();
  await screen.scrollUntilVisible(wellnessSwitch);
  await wellnessSwitch.check();
  await expect(wellnessSwitch).toBeChecked();

  await screen.getByText(/Główna/).tap();
  await expect(anyWellnessCard).toBeAttached(LOAD_TIMEOUT);
});
