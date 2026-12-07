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

const { shown } = planSeed(new Date()).weight;
const WEIGHT_CARD_LOADING_EMPTY_OR_READY =
  /^(Wczytywanie wagi|.*Otwiera ekran Waga)$/;

test('Ustawienia → Waga on → Home shows E2E Weight on the Waga card → Waga screen → Waga off → no Waga card', async ({
  screen,
}) => {
  await signIn(screen);

  await screen.getByText(/Ustawienia/).tap();

  const weightSwitch = screen.getByRole('switch', /^Waga$/);

  await screen.scrollUntilVisible(weightSwitch);
  await expect(weightSwitch).toBeEnabled(LOAD_TIMEOUT);
  await weightSwitch.check();
  await expect(weightSwitch).toBeChecked();

  await screen.getByText(/Główna/).tap();

  const anyWeightCard = byComposedLabel(
    screen,
    WEIGHT_CARD_LOADING_EMPTY_OR_READY,
  );
  const card = byComposedLabel(
    screen,
    new RegExp(`^Waga ${shown}, dziś\\. Otwiera ekran Waga$`),
  );

  await screen.scrollUntilVisible(anyWeightCard, LOAD_TIMEOUT);
  await expect(card).toBeVisible(LOAD_TIMEOUT);
  await tapClearOfTabBar(screen, card);

  const pushedScreenBack = screen.getByLabel(/^Wstecz$/);

  await expect(pushedScreenBack).toBeVisible();
  await expect(screen.getByText(wholeText(shown))).toBeVisible(LOAD_TIMEOUT);

  await pushedScreenBack.tap();
  await expect(pushedScreenBack).toBeHidden();

  await screen.getByText(/Ustawienia/).tap();
  await screen.scrollUntilVisible(weightSwitch);
  await weightSwitch.uncheck();
  await expect(weightSwitch).toBeChecked({ checked: false });

  await screen.getByText(/Główna/).tap();
  await expect(anyWeightCard).toBeAttached({ attached: false });
});
