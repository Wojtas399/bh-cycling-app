import { LOAD_TIMEOUT } from '../support/constants';
import { test } from '../support/fixtures';
import { wholeText } from '../support/locators';
import { planSeed } from '../support/seedPlan';
import { signIn } from '../support/signIn';
import { expect } from 'e2e';

const { name, deviceName } = planSeed(new Date()).ride;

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
