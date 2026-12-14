import pl from '../../i18n/locales/pl';
import { LOAD_TIMEOUT } from '../support/constants';
import { test } from '../support/fixtures';
import { expectWiderThanTall } from '../support/landscapeView';
import {
  byComposedLabel,
  tapClearOfTabBar,
  wholeText,
} from '../support/locators';
import { scrubProfile } from '../support/profile';
import { planSeed } from '../support/seedPlan';
import { signIn } from '../support/signIn';
import { expect } from 'e2e';

const EXPAND = wholeText(pl.landscapeView.open);
const CLOSE = wholeText(pl.common.close);
const YEAR = wholeText(pl.fitness.chart.ranges['1y']);
const PROFILE = 'workout-details-profile';
const PROFILE_READOUT = `${PROFILE}-readout`;
const ZONE_1_OF_THE_COOLDOWN = /^Strefa 1: /;
const PLOT_SHARE_INSIDE_THE_HEART_RATE_STEP = 0.25;
const PLOT_SHARE_INSIDE_THE_SWEET_SPOT = 0.6;

test('Ustawienia → Waga on → Waga → expand the Weight chart sideways → pick a year → close → Waga shows the year → Waga off', async ({
  screen,
  device,
  platform,
}) => {
  const { shown } = planSeed(new Date()).weight;

  await signIn(screen);

  await screen.getByText(/Ustawienia/).tap();

  const weightSwitch = screen.getByRole('switch', /^Waga$/);

  await screen.scrollUntilVisible(weightSwitch);
  await expect(weightSwitch).toBeEnabled(LOAD_TIMEOUT);
  await weightSwitch.check();
  await expect(weightSwitch).toBeChecked();

  await screen.getByText(/Główna/).tap();

  const card = byComposedLabel(
    screen,
    new RegExp(`^Waga ${shown}, Dziś\\. Otwiera ekran Waga$`),
  );

  await screen.scrollUntilVisible(card, LOAD_TIMEOUT);
  await tapClearOfTabBar(screen, card);

  const expand = screen.getByLabel(EXPAND);
  const landscapeView = screen.getByTestId('landscape-view');

  await expect(expand).toBeVisible(LOAD_TIMEOUT);
  await expand.tap();

  await expect(landscapeView).toBeVisible();
  await expectWiderThanTall(landscapeView);

  await screen.getByRole('button', YEAR).tap();
  await expect(screen.getByRole('button', YEAR)).toBeSelected();

  await screen.getByLabel(CLOSE).tap();
  await expect(landscapeView).toBeHidden();
  await expect(expand).toBeVisible();
  await expect(screen.getByRole('button', YEAR)).toBeSelected();

  if (platform === 'android') {
    await expand.tap();
    await expect(landscapeView).toBeVisible();

    await device.back();
    await expect(landscapeView).toBeHidden();
    await expect(expand).toBeVisible();
  }

  const pushedScreenBack = screen.getByLabel(/^Wstecz$/);

  await pushedScreenBack.tap();
  await expect(pushedScreenBack).toBeHidden();

  await screen.getByText(/Ustawienia/).tap();
  await screen.scrollUntilVisible(weightSwitch);
  await weightSwitch.uncheck();
  await expect(weightSwitch).toBeChecked({ checked: false });
});

test('Home → Fitness → expand the Fitness chart sideways → legend and readout answer a drag → pick a year → close → Fitness shows the year', async ({
  screen,
}) => {
  await signIn(screen);

  const card = byComposedLabel(screen, /Otwiera ekran Fitness i zmęczenie$/);

  await screen.scrollUntilVisible(card, LOAD_TIMEOUT);
  await tapClearOfTabBar(screen, card);

  const expand = screen.getByLabel(EXPAND);
  const landscapeView = screen.getByTestId('landscape-view');

  await expect(expand).toBeVisible(LOAD_TIMEOUT);
  await expand.tap();

  await expect(landscapeView).toBeVisible();
  await expectWiderThanTall(landscapeView);

  const legend = [pl.fitness.labels.fatigue, pl.fitness.labels.form].map(
    label => landscapeView.getByText(wholeText(label)),
  );

  for (const series of legend) await expect(series).toBeVisible();

  const box = await landscapeView.boundingBox();

  if (!box) throw new Error('Landscape View has no bounds.');

  const yAcrossTheChart = box.y + box.height * 0.7;

  await screen.swipe({
    from: { x: box.x + box.width * 0.3, y: yAcrossTheChart },
    to: { x: box.x + box.width * 0.7, y: yAcrossTheChart },
    duration: 600,
  });

  await expectWiderThanTall(landscapeView);
  await expect(
    landscapeView.getByText(wholeText(pl.fitness.chart.today)),
  ).toBeVisible();

  await landscapeView.getByRole('button', YEAR).tap();
  await expect(landscapeView.getByRole('button', YEAR)).toBeSelected();

  await screen.getByLabel(CLOSE).tap();
  await expect(landscapeView).toBeHidden();
  await expect(expand).toBeVisible();
  await expect(screen.getByRole('button', YEAR)).toBeSelected();
});

test('Home → E2E Sweet Spot → Workout Details → expand the profile sideways → scrub → turn upright → close → Time in Zone is back', async ({
  screen,
  device,
  platform,
}) => {
  const { name } = planSeed(new Date()).events.sweetSpot;

  await signIn(screen);

  const tile = screen.getByText(new RegExp(name));

  await expect(tile).toBeVisible(LOAD_TIMEOUT);
  await tile.tap();

  const timeInZone = screen.getByLabel(ZONE_1_OF_THE_COOLDOWN);
  const expand = screen.getByLabel(EXPAND);
  const landscapeView = screen.getByTestId('landscape-view');
  const sidewaysPlot = landscapeView.getByTestId(PROFILE);
  const sidewaysReadout = landscapeView.getByTestId(PROFILE_READOUT);

  await expect(screen.getByTestId(PROFILE)).toBeVisible(LOAD_TIMEOUT);
  await expect(timeInZone).toBeVisible();

  await expand.tap();

  await expect(sidewaysPlot).toBeVisible();
  await expectWiderThanTall(sidewaysPlot);
  await expect(landscapeView.getByText(wholeText(name))).toBeVisible();
  await expect(landscapeView.getByLabel(ZONE_1_OF_THE_COOLDOWN)).toBeHidden();
  await expect(sidewaysReadout).toBeHidden();

  await scrubProfile(screen, sidewaysPlot, {
    from: PLOT_SHARE_INSIDE_THE_HEART_RATE_STEP,
    to: PLOT_SHARE_INSIDE_THE_SWEET_SPOT,
  });
  await expect(sidewaysReadout).toBeVisible();

  await device.setOrientation('portrait');
  await expectWiderThanTall(sidewaysPlot);

  await screen.getByLabel(CLOSE).tap();
  await expect(landscapeView).toBeHidden();
  await expect(timeInZone).toBeVisible();

  if (platform === 'android') {
    await expand.tap();
    await expect(landscapeView).toBeVisible();

    await device.back();
    await expect(landscapeView).toBeHidden();
    await expect(timeInZone).toBeVisible();
  }
});
