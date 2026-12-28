import pl from '../../i18n/locales/pl';
import { LOAD_TIMEOUT } from './constants';
import { expect } from 'e2e';
import type { Locator, Screen } from 'e2e';

type WorkoutStatus = keyof typeof pl.calendar.week.workout;
type Box = { y: number; height: number };

const SAVE_PASSWORD_NOT_NOW = /^(Nie teraz|Not Now)$/;
const MATERIAL_DRAG_HANDLE = /^Drag handle$/;
const CALENDAR_TAB = new RegExp(`(^|, )${pl.tabs.calendar}`);
const DRAG_END_SHARE_OF_HANDLE_Y = 0.2;
const DRAG_DURATION_MS = 500;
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

export function workoutTileReadingCompliance(name: string): RegExp {
  return new RegExp(`^${name}, (.+, )?${COMPLIANCE_READ_ALOUD}(,|$)`);
}

export function wholeText(text: string): RegExp {
  return new RegExp(`^${text}$`);
}

export function firstSentence(text: string): RegExp {
  return new RegExp(`^${text}(\\.|$)`);
}

export async function scrollBackUpTo(
  screen: Screen,
  target: Locator,
): Promise<void> {
  await screen.scrollUntilVisible(target, { direction: 'up', ...LOAD_TIMEOUT });
}

const SETTLE_POLL_MS = 150;
const SETTLE_TIMEOUT_MS = 5000;

export async function tapClearOfTabBar(
  screen: Screen,
  target: Locator,
): Promise<void> {
  await waitUntilScrollSettles(target);

  const tab = screen.getByLabel(CALENDAR_TAB).first();

  if (!endsAbove(await target.boundingBox(), await tab.boundingBox())) {
    await screen.swipe({ direction: 'down' });
    await waitUntilScrollSettles(target);
  }

  await target.tap();
}

export function endsAbove(upper: Box | null, lower: Box | null): boolean {
  return upper !== null && lower !== null && upper.y + upper.height <= lower.y;
}

export async function tapAtEndOfSheet(
  screen: Screen,
  sheet: Locator,
  target: Locator,
): Promise<void> {
  await expect(sheet).toBeVisible();

  const dragHandle = screen.getByLabel(MATERIAL_DRAG_HANDLE);

  if (await dragHandle.isVisible()) {
    await waitUntilScrollSettles(dragHandle);
    await dragToTopOfScreen(screen, dragHandle);
    await waitUntilScrollSettles(dragHandle);
  }

  await sheet.swipe({ direction: 'down' });
  await expect(target).toBeVisible();
  await waitUntilScrollSettles(target);
  await target.tap();
}

async function dragToTopOfScreen(
  screen: Screen,
  handle: Locator,
): Promise<void> {
  const box = await handle.boundingBox();

  if (!box) return;

  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;

  await screen.swipe({
    from: { x, y },
    to: { x, y: y * DRAG_END_SHARE_OF_HANDLE_Y },
    duration: DRAG_DURATION_MS,
  });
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
