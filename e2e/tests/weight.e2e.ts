import { LOAD_TIMEOUT } from '../support/constants';
import { test } from '../support/fixtures';
import {
  byComposedLabel,
  tapAlertButton,
  tapClearOfTabBar,
  wholeText,
} from '../support/locators';
import { planSeed } from '../support/seedPlan';
import { signIn } from '../support/signIn';
import { expect } from 'e2e';
import type { Locator, Screen } from 'e2e';

const { weight, weightEntry } = planSeed(new Date());
const { added, changed } = weightEntry;
const WEIGHT_CARD_LOADING_EMPTY_OR_READY =
  /^(Wczytywanie wagi|.*Otwiera ekran Waga)$/;

function weightCard(
  screen: Screen,
  shown: string,
  day: 'Dziś' | 'Wczoraj',
): Locator {
  return byComposedLabel(
    screen,
    new RegExp(`^Waga ${shown}, ${day}\\. Otwiera ekran Waga$`),
  );
}

async function setWeightSwitch(
  screen: Screen,
  { checked }: { checked: boolean },
): Promise<void> {
  await screen.getByText(/Ustawienia/).tap();

  const weightSwitch = screen.getByRole('switch', /^Waga$/);

  await screen.scrollUntilVisible(weightSwitch);
  await expect(weightSwitch).toBeEnabled(LOAD_TIMEOUT);
  await (checked ? weightSwitch.check() : weightSwitch.uncheck());
  await expect(weightSwitch).toBeChecked({ checked });

  await screen.getByText(/Główna/).tap();
}

test('Ustawienia → Waga on → Home shows E2E Weight on the Waga card → Waga screen → Waga off → no Waga card', async ({
  screen,
}) => {
  await signIn(screen);
  await setWeightSwitch(screen, { checked: true });

  const anyWeightCard = byComposedLabel(
    screen,
    WEIGHT_CARD_LOADING_EMPTY_OR_READY,
  );
  const card = weightCard(screen, weight.shown, 'Wczoraj');

  await screen.scrollUntilVisible(anyWeightCard, LOAD_TIMEOUT);
  await expect(card).toBeVisible(LOAD_TIMEOUT);
  await tapClearOfTabBar(screen, card);

  const pushedScreenBack = screen.getByLabel(/^Wstecz$/);

  await expect(pushedScreenBack).toBeVisible();
  await expect(screen.getByText(wholeText(weight.shown))).toBeVisible(
    LOAD_TIMEOUT,
  );
  await expect(screen.getByText(/^Wczoraj$/)).toBeVisible();

  await pushedScreenBack.tap();
  await expect(pushedScreenBack).toBeHidden();

  await setWeightSwitch(screen, { checked: false });
  await expect(anyWeightCard).toBeAttached({ attached: false });
});

test('Home → + on the Waga card adds a Weight for today → the card shows it → change it → Usuń pomiar puts the keyboard away → delete it → the card shows E2E Weight again', async ({
  screen,
}) => {
  await signIn(screen);
  await setWeightSwitch(screen, { checked: true });

  const seededCard = weightCard(screen, weight.shown, 'Wczoraj');
  const addWeight = screen.getByLabel(/^Dodaj pomiar wagi$/);
  const sheet = screen.getByText(/^Pomiar wagi$/);
  const save = screen.getByText(/^Zapisz$/);
  const field = screen.getByRole('textbox');

  await screen.scrollUntilVisible(
    byComposedLabel(screen, WEIGHT_CARD_LOADING_EMPTY_OR_READY),
    LOAD_TIMEOUT,
  );
  await expect(seededCard).toBeVisible(LOAD_TIMEOUT);
  await tapClearOfTabBar(screen, addWeight);

  await screen.getByPlaceholder(weight.inField).fill(added.typed);
  await save.tap();
  await expect(sheet).toBeHidden(LOAD_TIMEOUT);
  await expect(weightCard(screen, added.shown, 'Dziś')).toBeVisible(
    LOAD_TIMEOUT,
  );

  await addWeight.tap();
  await expect(
    screen.getByText(new RegExp(`^Zastąpi ${added.shown} z `)),
  ).toBeVisible();
  await field.fill(changed.typed);
  await save.tap();
  await expect(sheet).toBeHidden(LOAD_TIMEOUT);
  await expect(weightCard(screen, changed.shown, 'Dziś')).toBeVisible(
    LOAD_TIMEOUT,
  );

  const deleteWeight = screen.getByText(/Usuń pomiar/);
  const deleteConfirmation = screen.getByText(
    new RegExp(`^Usunąć ${changed.shown} z .+ z Intervals\\.icu\\?$`),
  );

  await addWeight.tap();
  await field.focus();
  await expect(field).toBeFocused();
  await deleteWeight.tap();
  await expect(deleteConfirmation).toBeVisible();
  await tapAlertButton(screen, 'Anuluj');
  await expect(field).not.toBeFocused();

  await deleteWeight.tap();
  await expect(deleteConfirmation).toBeVisible();
  await tapAlertButton(screen, 'Usuń');
  await expect(sheet).toBeHidden(LOAD_TIMEOUT);
  await expect(seededCard).toBeVisible(LOAD_TIMEOUT);

  await setWeightSwitch(screen, { checked: false });
});
