import { monthTitle, tapThroughCalendarToolbar } from '../support/calendar';
import { LOAD_TIMEOUT } from '../support/constants';
import { test } from '../support/fixtures';
import { expectAbove } from '../support/layout';
import {
  COMPLIANCE_INDICATOR_LABEL,
  byComposedLabel,
  tapClearOfTabBar,
  weekRowLabel,
  wholeText,
  workoutTileReadingCompliance,
} from '../support/locators';
import { planSeed } from '../support/seedPlan';
import { signIn } from '../support/signIn';
import { expect } from 'e2e';

test('Home → E2E Threshold shows its Compliance on the tile → Workout Details shows it at the top of the profile card', async ({
  screen,
}) => {
  const { name } = planSeed(new Date()).completedWorkout.workout;

  await signIn(screen);

  const tile = byComposedLabel(screen, workoutTileReadingCompliance(name));

  await screen.scrollUntilVisible(tile, LOAD_TIMEOUT);
  await tapClearOfTabBar(screen, tile);

  const indicator = screen.getByLabel(COMPLIANCE_INDICATOR_LABEL);
  const profile = screen.getByTestId('workout-details-profile');

  await expect(screen.getByText(wholeText(name))).toBeVisible(LOAD_TIMEOUT);
  await expect(indicator).toBeVisible(LOAD_TIMEOUT);
  await expect(profile).toBeVisible();
  await expectAbove(indicator, profile);
});

test("Kalendarz → Tygodniowy → today's E2E Threshold row reads its Compliance", async ({
  screen,
}) => {
  const today = new Date();
  const { name } = planSeed(today).completedWorkout.workout;

  await signIn(screen);

  await screen.getByText(/Kalendarz/).tap();
  await expect(screen.getByText(monthTitle(today))).toBeVisible(LOAD_TIMEOUT);

  await tapThroughCalendarToolbar(screen, screen.getByText(/^Tygodniowy$/));

  const todayRail = byComposedLabel(screen, /, dziś$/);

  await screen.scrollUntilVisible(todayRail, LOAD_TIMEOUT);

  const rowReadingCompliance = byComposedLabel(
    screen,
    weekRowLabel({ status: 'completed', name, readsCompliance: true }),
  );

  await screen.scrollUntilVisible(rowReadingCompliance, LOAD_TIMEOUT);
  await expect(rowReadingCompliance).toBeVisible();
});
