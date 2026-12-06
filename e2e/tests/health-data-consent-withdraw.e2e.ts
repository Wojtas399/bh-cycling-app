import { LOAD_TIMEOUT } from '../support/constants';
import { test } from '../support/fixtures';
import { tapAlertButton } from '../support/locators';
import { signIn } from '../support/signIn';
import { expect } from 'e2e';

test('Dane o zdrowiu names heart rate in Activities → turn it off → the dialog explains the Intervals.icu page → Anuluj keeps the consent', async ({
  screen,
}) => {
  await signIn(screen);

  await screen.getByText(/Ustawienia/).tap();

  const consentSwitch = screen.getByRole('switch', 'Dane o zdrowiu');

  await screen.scrollUntilVisible(consentSwitch);
  await expect(consentSwitch).toBeChecked(LOAD_TIMEOUT);
  await expect(screen.getByText(/tętno w aktywnościach/)).toBeVisible();

  await consentSwitch.tap();

  await expect(
    screen.getByText('Wycofać zgodę na dane o zdrowiu?'),
  ).toBeVisible();
  await expect(
    screen.getByText(/Zostaw zaznaczenia bez zmian i naciśnij OK/),
  ).toBeVisible();

  await tapAlertButton(screen, 'Anuluj');

  await expect(consentSwitch).toBeChecked();
});
