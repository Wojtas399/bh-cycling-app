import { LOAD_TIMEOUT } from '../support/constants';
import { test } from '../support/fixtures';
import { planSeed } from '../support/seedPlan';
import { signIn } from '../support/signIn';
import { expect } from 'e2e';

const { name } = planSeed(new Date()).ride;

test('Home → E2E Ride → Activity Details shows its heart rate under the Health Data Consent', async ({
  screen,
}) => {
  await signIn(screen);

  const tile = screen.getByText(new RegExp(name));

  await screen.scrollUntilVisible(tile, LOAD_TIMEOUT);
  await tile.tap();

  const averageHeartRate = screen.getByText(/Śr\. tętno/);

  await screen.scrollUntilVisible(averageHeartRate, LOAD_TIMEOUT);
  await expect(averageHeartRate).toBeVisible();
  await expect(screen.getByText(/Maks\. tętno/)).toBeVisible();
});
