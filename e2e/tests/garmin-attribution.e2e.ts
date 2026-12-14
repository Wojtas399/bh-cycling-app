import { LOAD_TIMEOUT } from '../support/constants';
import { test } from '../support/fixtures';
import { byComposedLabel, wholeText } from '../support/locators';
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
  await tileShowingTheDevice.tap();

  await expect(screen.getByText(wholeText(name))).toBeVisible(LOAD_TIMEOUT);
  await expect(screen.getByText(wholeText(deviceName))).toBeVisible();
});

test('Home → the Fitness card and the Fitness screen credit Garmin for E2E Ride on a Garmin device', async ({
  screen,
}) => {
  await signIn(screen);

  const fitnessCardCreditingGarmin = byComposedLabel(
    screen,
    new RegExp(`${FITNESS_GARMIN_LINE}\\. Otwiera ekran Fitness i zmęczenie$`),
  );

  await screen.scrollUntilVisible(fitnessCardCreditingGarmin, LOAD_TIMEOUT);
  await fitnessCardCreditingGarmin.tap();

  await expect(screen.getByText(wholeText('Fitness i zmęczenie'))).toBeVisible(
    LOAD_TIMEOUT,
  );
  await expect(screen.getByText(wholeText(FITNESS_GARMIN_LINE))).toBeVisible(
    LOAD_TIMEOUT,
  );
});
