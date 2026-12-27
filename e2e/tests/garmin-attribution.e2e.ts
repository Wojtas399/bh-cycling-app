import { LOAD_TIMEOUT } from '../support/constants';
import { test } from '../support/fixtures';
import {
  byComposedLabel,
  tapClearOfTabBar,
  wholeText,
} from '../support/locators';
import { planSeed } from '../support/seedPlan';
import { signIn } from '../support/signIn';
import { expect } from 'e2e';

const { name, deviceName } = planSeed(new Date()).ride;
const FITNESS_GARMIN_LINE = 'Częściowo na podstawie danych z urządzeń Garmin';

test('Home → E2E Ride shows its Garmin device on the tile and in Activity Details', async ({
  screen,
}) => {
  await signIn(screen);

  const tileShowingTheDevice = screen.getByText(new RegExp(deviceName));

  await screen.scrollUntilVisible(tileShowingTheDevice, LOAD_TIMEOUT);
  await tapClearOfTabBar(screen, tileShowingTheDevice);

  await expect(screen.getByText(wholeText(name))).toBeVisible(LOAD_TIMEOUT);
  await expect(screen.getByText(wholeText(deviceName))).toBeVisible();
});

test('Home → the Fitness card credits no Garmin → the Fitness screen credits Garmin for E2E Ride on a Garmin device', async ({
  screen,
}) => {
  await signIn(screen);

  const fitnessCardWithoutGarmin = byComposedLabel(
    screen,
    /^Fitness [^.]+, Forma [^.]+\. Otwiera ekran Fitness i zmęczenie$/,
  );

  await expect(fitnessCardWithoutGarmin).toBeVisible(LOAD_TIMEOUT);
  await fitnessCardWithoutGarmin.tap();

  await expect(screen.getByText(wholeText('Fitness i zmęczenie'))).toBeVisible(
    LOAD_TIMEOUT,
  );
  await expect(screen.getByText(wholeText(FITNESS_GARMIN_LINE))).toBeVisible(
    LOAD_TIMEOUT,
  );
});
