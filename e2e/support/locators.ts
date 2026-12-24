import pl from '../../i18n/locales/pl';
import { LOAD_TIMEOUT } from './constants';
import { expect } from 'e2e';
import type { Locator, Screen } from 'e2e';

type WorkoutStatus = keyof typeof pl.calendar.week.workout;

const SAVE_PASSWORD_NOT_NOW = /^(Nie teraz|Not Now)$/;
const COMPLIANCE_READ_ALOUD = pl.common.compliance.label.replace(
  '{{compliance}}',
  '\\d+%',
);

export const COMPLIANCE_INDICATOR_LABEL = new RegExp(
  `^${COMPLIANCE_READ_ALOUD}$`,
);

export function byComposedLabel(
  scope: Pick<Screen, 'getByLabel'>,
  label: RegExp,
): Locator {
  return scope.getByLabel(label);
}

export function weekRowLabel({
  status,
  name,
  readsCompliance = false,
}: {
  status: WorkoutStatus | 'any';
  name: string;
  readsCompliance?: boolean;
}): RegExp {
  const statusWords =
    status === 'any'
      ? `(${Object.values(pl.calendar.week.workout).join('|')})`
      : pl.calendar.week.workout[status];
  const compliance = readsCompliance ? `, ${COMPLIANCE_READ_ALOUD}` : '';

  return new RegExp(`^${statusWords}, ${name}${compliance}(,|$)`);
}

export function buttonShowing(
  scope: Pick<Screen, 'getByRole'>,
  texts: RegExp[],
): Locator {
  return texts.reduce(
    (buttons, text) => buttons.filter({ hasText: text }),
    scope.getByRole('button'),
  );
}

export function wholeText(text: string): RegExp {
  return new RegExp(`^${text}$`);
}

export function firstSentence(text: string): RegExp {
  return new RegExp(`^${text}(\\.|$)`);
}

const SETTLE_POLL_MS = 150;
const SETTLE_TIMEOUT_MS = 5000;

export async function tapClearOfTabBar(
  screen: Screen,
  target: Locator,
): Promise<void> {
  await screen.swipe({ direction: 'down' });
  await waitUntilScrollSettles(target);
  await target.tap();
}

export async function tapAtEndOfSheet(
  sheet: Locator,
  target: Locator,
): Promise<void> {
  await sheet.swipe({ direction: 'down' });
  await waitUntilScrollSettles(target);
  await target.tap();
}

async function waitUntilScrollSettles(target: Locator): Promise<void> {
  const deadline = Date.now() + SETTLE_TIMEOUT_MS;
  let previousY = (await target.boundingBox())?.y;

  while (Date.now() < deadline) {
    await new Promise(resolve => setTimeout(resolve, SETTLE_POLL_MS));

    const y = (await target.boundingBox())?.y;

    if (y === previousY) return;

    previousY = y;
  }
}

export async function tapKeyboardDone(field: Locator): Promise<void> {
  await field.press('Enter');
}

export async function dismissSavePasswordSheet(
  screen: Screen,
  landing: Locator,
): Promise<void> {
  const notNow = screen.getByText(SAVE_PASSWORD_NOT_NOW);

  await expect(landing.or(notNow)).toBeVisible(LOAD_TIMEOUT);

  if (await notNow.isVisible()) await notNow.tap();
}

export async function tapAlertButton(
  screen: Screen,
  buttonText: string,
): Promise<void> {
  await screen.getByText(new RegExp(`^${buttonText}$`, 'i')).tap();
}
