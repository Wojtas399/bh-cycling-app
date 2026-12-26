import { LOAD_TIMEOUT } from './constants';
import { type Screen, expect } from 'e2e';

export const WELLNESS_CARD_WITH_TODAY_CLEARED =
  /^Brak danych na dziś\. Otwiera ekran Wellness$/;

export async function setWellnessSwitch(
  screen: Screen,
  { checked }: { checked: boolean },
): Promise<void> {
  await screen.getByText(/Ustawienia/).tap();

  const wellnessSwitch = screen.getByRole('switch', /^Wellness$/);

  await screen.scrollUntilVisible(wellnessSwitch);
  await expect(wellnessSwitch).toBeEnabled(LOAD_TIMEOUT);
  await (checked ? wellnessSwitch.check() : wellnessSwitch.uncheck());
  await expect(wellnessSwitch).toBeChecked({ checked });

  await screen.getByText(/Główna/).tap();
}
