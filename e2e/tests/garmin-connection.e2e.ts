import { LOAD_TIMEOUT } from '../support/constants';
import { test } from '../support/fixtures';
import { garminSeedSkipReason } from '../support/garminSeedTarget';
import {
  byComposedLabel,
  firstSentence,
  tapAlertButton,
  wholeText,
} from '../support/locators';
import { planSeed } from '../support/seedPlan';
import { signIn } from '../support/signIn';
import {
  WELLNESS_CARD_WITH_TODAY_CLEARED,
  setWellnessSwitch,
} from '../support/wellness';
import { expect } from 'e2e';

const WITH_THE_GARMIN_SEED = { skip: garminSeedSkipReason(process.env) };
const { latestSpoken } = planSeed(new Date()).wellness;
const CONNECTED_ON_A_DATE = /^Połączono \d{1,2} \S+/;
const DISCONNECT_TITLE = 'Rozłączyć Garmin Connect?';
const WELLNESS_GARMIN_LINE = 'Może zawierać dane z urządzeń Garmin';

test(
  'Ustawienia → Garmin Connect™ shows Połączono with its date → Rozłącz warns that all Garmin data will be deleted → Anuluj keeps Połączono',
  WITH_THE_GARMIN_SEED,
  async ({ screen }) => {
    await signIn(screen);

    await screen.getByText(/Ustawienia/).tap();

    const connectedOn = screen.getByText(CONNECTED_ON_A_DATE);

    await screen.scrollUntilVisible(connectedOn, LOAD_TIMEOUT);
    await screen.getByTestId('garmin-disconnect').tap();

    await expect(screen.getByText(DISCONNECT_TITLE)).toBeVisible();
    await expect(
      screen.getByText(
        /^Bezpowrotnie usuniemy wszystkie aktywności, sen, tętno spoczynkowe i HRV otrzymane od Garmin/,
      ),
    ).toBeVisible();

    await tapAlertButton(screen, 'Anuluj');

    await expect(screen.getByText(DISCONNECT_TITLE)).toBeHidden();
    await expect(connectedOn).toBeVisible();
  },
);

test(
  'Home → the Wellness card still has no data for today → Wellness: Garmin Wellness fills the resting heart rate Intervals.icu lacks yesterday, Intervals.icu Sleep and HRV win over Garmin, and Garmin is credited',
  WITH_THE_GARMIN_SEED,
  async ({ screen }) => {
    await signIn(screen);
    await setWellnessSwitch(screen, { checked: true });

    const wellnessCardWithTodayCleared = byComposedLabel(
      screen,
      WELLNESS_CARD_WITH_TODAY_CLEARED,
    );

    await screen.scrollUntilVisible(wellnessCardWithTodayCleared, LOAD_TIMEOUT);
    await wellnessCardWithTodayCleared.tap();

    await expect(
      byComposedLabel(screen, firstSentence(latestSpoken.readiness)),
    ).toBeVisible(LOAD_TIMEOUT);
    await expect(screen.getByText(wholeText(WELLNESS_GARMIN_LINE))).toBeVisible(
      LOAD_TIMEOUT,
    );

    for (const spoken of [
      latestSpoken.sleep,
      latestSpoken.hrv,
      latestSpoken.restingHr,
    ]) {
      await screen.scrollUntilVisible(
        byComposedLabel(screen, firstSentence(spoken)),
      );
    }
  },
);
