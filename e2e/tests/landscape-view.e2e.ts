import pl from '../../i18n/locales/pl';
import { LOAD_TIMEOUT } from '../support/constants';
import { test } from '../support/fixtures';
import { expectWiderThanTall } from '../support/landscapeView';
import {
  byComposedLabel,
  tapClearOfTabBar,
  wholeText,
} from '../support/locators';
import { planSeed } from '../support/seedPlan';
import { signIn } from '../support/signIn';
import { expect } from 'e2e';

const EXPAND = wholeText(pl.landscapeView.open);
const CLOSE = wholeText(pl.common.close);
const YEAR = wholeText(pl.fitness.chart.ranges['1y']);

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
