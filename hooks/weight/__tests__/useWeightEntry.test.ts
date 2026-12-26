import {
  Alert,
  type AlertButton,
  DeviceEventEmitter,
  Keyboard,
  type KeyboardEvent,
} from 'react-native';

import { connectIntervals } from '@/test-utils/intervalsConnection';

import { useWeightEntry } from '../useWeightEntry';
import { useIntervalsAuth } from '@/hooks/useIntervalsAuth';
import { usePreferences } from '@/hooks/usePreferences';
import { useToday } from '@/hooks/useToday';
import { handleIntervalsAuthError } from '@/lib/handleIntervalsAuthError';
import {
  IntervalsApiError,
  IntervalsAuthError,
  type IntervalsWellnessDay,
  getWellnessRange,
  updateWellnessWeight,
} from '@/lib/intervalsApi';
import { setNeedsReconnect } from '@/lib/intervalsReconnectStore';
import { toast } from '@/lib/toast';
import { useBoundFields } from '@/test-utils/form';
import { renderHookWithClient } from '@/test-utils/queryClient';
import { settleQueries } from '@/test-utils/settle';
import { act } from '@testing-library/react-native';

const mockMonthsShort = [
  'sty',
  'lut',
  'mar',
  'kwi',
  'maj',
  'cze',
  'lip',
  'sie',
  'wrz',
  'paź',
  'lis',
  'gru',
];

function mockT(key: string, opts?: Record<string, unknown>) {
  if (key === 'note.monthsShort') return mockMonthsShort;

  return opts ? `${key}:${JSON.stringify(opts)}` : key;
}

jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: mockT }),
}));

jest.mock('@/hooks/usePreferences', () => ({
  usePreferences: jest.fn(),
}));

jest.mock('@/hooks/useToday', () => ({
  useToday: jest.fn(),
}));

jest.mock('@/hooks/useIntervalsAuth', () => ({
  useIntervalsAuth: jest.fn(),
}));

jest.mock('@/lib/intervalsApi', () => ({
  ...jest.requireActual('@/lib/intervalsApi'),
  getWellnessRange: jest.fn(),
  updateWellnessWeight: jest.fn(),
}));

jest.mock('@/lib/toast', () => ({
  toast: { success: jest.fn(), warning: jest.fn(), error: jest.fn() },
}));

const mockAlert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
const mockDismissKeyboard = jest
  .spyOn(Keyboard, 'dismiss')
  .mockImplementation(() => {});
const mockGetWellnessRange = jest.mocked(getWellnessRange);
const mockUpdateWellnessWeight = jest.mocked(updateWellnessWeight);
const mockHandleConnect = jest.fn();

const TODAY = '2026-12-14';
const YESTERDAY = '2026-12-13';
const TWO_DAYS_AGO = '2026-12-12';
const OLDEST_DAY_READ = '2025-12-15';
const DAYS_BACK_TO_THE_OLDEST_DAY_READ = 364;

const SCOPE_WITH_WELLNESS_WRITE =
  'ACTIVITY:READ,CALENDAR:READ,SETTINGS:READ,WELLNESS:WRITE';

const SCOPE_WITH_WELLNESS_READ_ONLY =
  'ACTIVITY:READ,CALENDAR:READ,SETTINGS:READ,WELLNESS:READ';

const LAST_WEIGH_IN_TWO_DAYS_AGO: IntervalsWellnessDay[] = [
  { id: '2026-12-05', weight: 73.0 },
  { id: TWO_DAYS_AGO, weight: 72.4 },
];

const FIELDS = ['weight'] as const;

async function setup({
  onRender,
}: { onRender?: (entry: ReturnType<typeof useWeightEntry>) => void } = {}) {
  const hook = await renderHookWithClient(() => {
    const entry = useWeightEntry();

    onRender?.(entry);

    return { ...entry, fields: useBoundFields(entry.form, FIELDS) };
  });

  await settleQueries();

  return hook;
}

type Hook = Awaited<ReturnType<typeof setup>>;

async function openSheet(hook: Hook) {
  await act(async () => hook.result.current.open());
  await settleQueries();
}

async function typeWeight(hook: Hook, text: string) {
  await act(async () => weightField(hook).onChangeText(text));
  await settleQueries();
}

async function pickEarlierDay(hook: Hook) {
  await act(async () => hook.result.current.pickEarlierDay());
  await settleQueries();
}

async function pickLaterDay(hook: Hook) {
  await act(async () => hook.result.current.pickLaterDay());
  await settleQueries();
}

async function submit(hook: Hook) {
  await act(async () => {
    await hook.result.current.submit();
  });
  await settleQueries();
}

async function authorizeAgain(hook: Hook) {
  await act(async () => hook.result.current.authorizeAgain());
  await settleQueries();
}

async function askToDelete(hook: Hook) {
  await act(async () => hook.result.current.confirmDelete());
}

function deleteConfirmationButton(style: AlertButton['style']): AlertButton {
  const button = mockAlert.mock.lastCall?.[2]?.find(
    candidate => candidate.style === style,
  );

  if (!button)
    throw new Error(`The delete confirmation has no ${style} button.`);

  return button;
}

async function answerDeleteConfirmation(style: AlertButton['style']) {
  await act(async () => deleteConfirmationButton(style).onPress?.());
  await settleQueries();
}

const DECIMAL_PAD: KeyboardEvent = {
  duration: 250,
  easing: 'keyboard',
  endCoordinates: { screenX: 0, screenY: 600, width: 400, height: 300 },
};

function emitKeyboard(event: 'keyboardDidShow' | 'keyboardDidHide') {
  DeviceEventEmitter.emit(event, DECIMAL_PAD);
}

function weightField(hook: Hook) {
  return hook.result.current.fields.weight;
}

describe('useWeightEntry', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setNeedsReconnect(false);
    jest.mocked(useToday).mockReturnValue(TODAY);
    jest.mocked(usePreferences).mockReturnValue({
      loading: false,
      weightEnabled: true,
      setWeightEnabled: jest.fn(),
      wellnessEnabled: true,
      setWellnessEnabled: jest.fn(),
      declinedHealthDataConsentVersion: null,
      declineHealthDataConsent: jest.fn(),
    });
    jest.mocked(useIntervalsAuth).mockReturnValue({
      handleConnect: mockHandleConnect,
      handleGrantHealthDataConsent: jest.fn(),
      handleHealthDataConsentSwitch: jest.fn(),
      handleDisconnect: jest.fn(),
      healthDataConsentGiven: true,
      connecting: false,
      disconnecting: false,
    });
    connectIntervals({ scope: SCOPE_WITH_WELLNESS_WRITE });
    mockGetWellnessRange.mockResolvedValue(LAST_WEIGH_IN_TWO_DAYS_AGO);
    mockUpdateWellnessWeight.mockResolvedValue(undefined);
  });

  it('opens on today, with the field empty and the latest Weight as its placeholder', async () => {
    const hook = await setup();

    await openSheet(hook);

    expect(hook.result.current).toMatchObject({
      visible: true,
      day: TODAY,
      dayLabel: 'relativeDay.today',
      placeholder: '72,4',
      replaces: null,
    });
    expect(weightField(hook).value).toBe('');
  });

  it("fills the field with today's measurement and warns that a save replaces it", async () => {
    mockGetWellnessRange.mockResolvedValue([
      ...LAST_WEIGH_IN_TWO_DAYS_AGO,
      { id: TODAY, weight: 72.1 },
    ]);

    const hook = await setup();

    await openSheet(hook);

    expect(weightField(hook).value).toBe('72,1');
    expect(hook.result.current.replaces).toBe(
      'weight.entry.replaces:{"weight":"72,1 kg","date":"14 gru"}',
    );
  });

  it("follows the chosen day's measurement while the athlete hasn't typed", async () => {
    const hook = await setup();

    await openSheet(hook);
    await pickEarlierDay(hook);

    expect(hook.result.current).toMatchObject({
      day: YESTERDAY,
      dayLabel: 'relativeDay.yesterday',
      replaces: null,
    });
    expect(weightField(hook).value).toBe('');

    await pickEarlierDay(hook);

    expect(hook.result.current).toMatchObject({
      day: TWO_DAYS_AGO,
      dayLabel: '12 gru',
    });
    expect(weightField(hook).value).toBe('72,4');
    expect(hook.result.current.replaces).toBe(
      'weight.entry.replaces:{"weight":"72,4 kg","date":"12 gru"}',
    );

    await pickLaterDay(hook);

    expect(weightField(hook).value).toBe('');
  });

  it('never offers to save a measurement the athlete left alone while they move to a day without one', async () => {
    mockGetWellnessRange.mockResolvedValue([
      ...LAST_WEIGH_IN_TWO_DAYS_AGO,
      { id: TODAY, weight: 72.1 },
    ]);

    const offeredSave: boolean[] = [];
    const hook = await setup({
      onRender: entry => offeredSave.push(entry.canSave),
    });

    await openSheet(hook);
    offeredSave.length = 0;
    await pickEarlierDay(hook);

    expect(hook.result.current.day).toBe(YESTERDAY);
    expect(offeredSave).not.toContain(true);
  });

  it('puts the keyboard away when the athlete saves', async () => {
    const hook = await setup();

    await openSheet(hook);
    await typeWeight(hook, '71,9');
    await submit(hook);

    expect(mockDismissKeyboard).toHaveBeenCalledTimes(1);
    expect(mockUpdateWellnessWeight).toHaveBeenCalled();
  });

  it('focuses the rejected Weight after a save, so the athlete can fix it with the keyboard', async () => {
    const focusField = jest.fn();
    const hook = await setup();

    await openSheet(hook);
    await act(async () => weightField(hook).ref({ focus: focusField }));
    await typeWeight(hook, '500');
    await submit(hook);

    expect(focusField).toHaveBeenCalled();
    expect(mockUpdateWellnessWeight).not.toHaveBeenCalled();
  });

  it('takes the focus off the field when it asks to confirm a delete with no keyboard on screen', async () => {
    mockGetWellnessRange.mockResolvedValue([
      ...LAST_WEIGH_IN_TWO_DAYS_AGO,
      { id: TODAY, weight: 72.1 },
    ]);

    const hook = await setup();

    await openSheet(hook);
    await askToDelete(hook);

    expect(mockDismissKeyboard).toHaveBeenCalledTimes(1);
    expect(mockAlert).toHaveBeenCalledTimes(1);
  });

  it('puts the keyboard away before it asks to confirm a delete, so the question never slides with the sheet', async () => {
    mockGetWellnessRange.mockResolvedValue([
      ...LAST_WEIGH_IN_TWO_DAYS_AGO,
      { id: TODAY, weight: 72.1 },
    ]);
    const hook = await setup();

    await openSheet(hook);
    await act(async () => emitKeyboard('keyboardDidShow'));
    await askToDelete(hook);

    expect(mockDismissKeyboard).toHaveBeenCalledTimes(1);
    expect(mockAlert).not.toHaveBeenCalled();

    await act(async () => emitKeyboard('keyboardDidHide'));

    expect(mockAlert).toHaveBeenCalledTimes(1);
  });

  it('keeps what the athlete typed when they change the day, warning about the measurement it would replace', async () => {
    const hook = await setup();

    await openSheet(hook);
    await typeWeight(hook, '71,9');
    await pickEarlierDay(hook);
    await pickEarlierDay(hook);

    expect(weightField(hook).value).toBe('71,9');
    expect(hook.result.current.replaces).toBe(
      'weight.entry.replaces:{"weight":"72,4 kg","date":"12 gru"}',
    );
  });

  it('picks no day after today', async () => {
    const hook = await setup();

    await openSheet(hook);

    expect(hook.result.current.canPickLaterDay).toBe(false);

    await pickLaterDay(hook);

    expect(hook.result.current.day).toBe(TODAY);

    await pickEarlierDay(hook);

    expect(hook.result.current.canPickLaterDay).toBe(true);
  });

  it('picks no day before the year the Weight read covers', async () => {
    const hook = await setup();

    await openSheet(hook);

    for (let day = 0; day < DAYS_BACK_TO_THE_OLDEST_DAY_READ; day += 1) {
      await act(async () => hook.result.current.pickEarlierDay());
    }

    expect(hook.result.current).toMatchObject({
      day: OLDEST_DAY_READ,
      canPickEarlierDay: false,
    });

    await pickEarlierDay(hook);

    expect(hook.result.current.day).toBe(OLDEST_DAY_READ);
  });

  it("fills in the day's measurement, with no placeholder, once the year arrives if the athlete hasn't typed", async () => {
    let arrive: (rows: IntervalsWellnessDay[]) => void = () => {};

    mockGetWellnessRange.mockReturnValue(
      new Promise(resolve => {
        arrive = resolve;
      }),
    );

    const hook = await setup();

    await openSheet(hook);

    expect(weightField(hook).value).toBe('');
    expect(hook.result.current.placeholder).toBeNull();

    await act(async () =>
      arrive([...LAST_WEIGH_IN_TWO_DAYS_AGO, { id: TODAY, weight: 72.1 }]),
    );
    await settleQueries();

    expect(weightField(hook).value).toBe('72,1');
    expect(hook.result.current.placeholder).toBeNull();
  });

  it('offers no save while the field is empty', async () => {
    const hook = await setup();

    await openSheet(hook);

    expect(hook.result.current.canSave).toBe(false);

    await typeWeight(hook, '72,0');

    expect(hook.result.current.canSave).toBe(true);

    await typeWeight(hook, '');

    expect(hook.result.current.canSave).toBe(false);
  });

  it("offers no save of the day's stored Weight, however it is written", async () => {
    mockGetWellnessRange.mockResolvedValue([{ id: TODAY, weight: 72.1 }]);

    const hook = await setup();

    await openSheet(hook);

    expect(hook.result.current.canSave).toBe(false);

    await typeWeight(hook, '72.1');

    expect(hook.result.current.canSave).toBe(false);

    await typeWeight(hook, '72,2');

    expect(hook.result.current.canSave).toBe(true);
  });

  it('offers no save of a more precise stored Weight left as the field shows it', async () => {
    mockGetWellnessRange.mockResolvedValue([{ id: TODAY, weight: 72.45 }]);

    const hook = await setup();

    await openSheet(hook);

    expect(weightField(hook).value).toBe('72,5');
    expect(hook.result.current.canSave).toBe(false);
  });

  it('rejects a Weight outside 20–300 kg with a message, sending nothing, and offers no save until it is fixed', async () => {
    const hook = await setup();

    await openSheet(hook);
    await typeWeight(hook, '7,2');

    expect(weightField(hook).error).toBe('');

    await submit(hook);

    expect(weightField(hook).error).toBe('weight.entry.validation.range');
    expect(hook.result.current.canSave).toBe(false);
    expect(mockUpdateWellnessWeight).not.toHaveBeenCalled();

    await typeWeight(hook, '72,4');

    expect(weightField(hook).error).toBe('');
    expect(hook.result.current.canSave).toBe(true);
  });

  it("saves only the Weight to the chosen day's Wellness Entry, waiting for Intervals.icu before it closes, refreshes Weight and confirms", async () => {
    let confirmSave: () => void = () => {};

    mockUpdateWellnessWeight.mockReturnValue(
      new Promise(resolve => {
        confirmSave = () => resolve(undefined);
      }),
    );

    const hook = await setup();

    await openSheet(hook);
    await pickEarlierDay(hook);
    await typeWeight(hook, '72,6');
    await submit(hook);

    expect(mockUpdateWellnessWeight).toHaveBeenCalledWith(
      'token-1',
      'athlete-1',
      YESTERDAY,
      72.6,
    );
    expect(hook.result.current).toMatchObject({
      visible: true,
      busy: true,
      saving: true,
      deleting: false,
      canSave: false,
    });
    expect(weightField(hook).editable).toBe(false);

    await act(async () => confirmSave());
    await settleQueries();

    expect(hook.result.current.visible).toBe(false);
    expect(mockGetWellnessRange).toHaveBeenCalledTimes(2);
    expect(toast.success).not.toHaveBeenCalled();

    await act(async () => hook.result.current.onDismissed());

    expect(toast.success).toHaveBeenCalledWith('weight.entry.saved');
  });

  it('keeps the sheet open with the typed value and an error when the save fails, until the athlete edits', async () => {
    mockUpdateWellnessWeight.mockRejectedValue(new IntervalsApiError(500));

    const hook = await setup();

    await openSheet(hook);
    await typeWeight(hook, '72,6');
    await submit(hook);

    expect(hook.result.current).toMatchObject({
      visible: true,
      busy: false,
      canSave: true,
      formError: 'weight.entry.saveFailed',
      access: 'granted',
    });
    expect(weightField(hook).value).toBe('72,6');
    expect(toast.success).not.toHaveBeenCalled();

    await typeWeight(hook, '72,7');

    expect(hook.result.current.formError).toBe('');
  });

  it('fails at once offline, without retrying or queueing the save', async () => {
    mockUpdateWellnessWeight.mockRejectedValue(
      new TypeError('Network request failed'),
    );

    const hook = await setup();

    await openSheet(hook);
    await typeWeight(hook, '72,6');
    await submit(hook);

    expect(hook.result.current).toMatchObject({
      visible: true,
      formError: 'weight.entry.saveFailed',
    });
    expect(mockUpdateWellnessWeight).toHaveBeenCalledTimes(1);
  });

  it('explains and offers to authorize again, in place of the form, while Intervals.icu grants only reading Wellness', async () => {
    connectIntervals({ scope: SCOPE_WITH_WELLNESS_READ_ONLY });

    const hook = await setup();

    await openSheet(hook);

    expect(hook.result.current).toMatchObject({
      visible: true,
      access: 'needsWriteAccess',
      canSave: false,
    });

    await authorizeAgain(hook);

    expect(mockHandleConnect).toHaveBeenCalledTimes(1);
  });

  it('offers to authorize again for write access when Intervals.icu refuses the save for its scope', async () => {
    mockUpdateWellnessWeight.mockRejectedValue(new IntervalsApiError(403));

    const hook = await setup();

    await openSheet(hook);
    await typeWeight(hook, '72,6');
    await submit(hook);

    expect(hook.result.current).toMatchObject({
      visible: true,
      access: 'needsWriteAccess',
      formError: '',
    });
    expect(handleIntervalsAuthError).not.toHaveBeenCalled();

    await authorizeAgain(hook);

    expect(mockHandleConnect).toHaveBeenCalledTimes(1);
    expect(hook.result.current.access).toBe('granted');
    expect(weightField(hook).value).toBe('72,6');
  });

  it('asks to reconnect through the global reconnect, not for write access, when Intervals.icu rejects the token', async () => {
    mockUpdateWellnessWeight.mockRejectedValue(new IntervalsAuthError());
    jest
      .mocked(handleIntervalsAuthError)
      .mockImplementationOnce(async () => setNeedsReconnect(true));

    const hook = await setup();

    await openSheet(hook);
    await typeWeight(hook, '72,6');
    await submit(hook);

    expect(handleIntervalsAuthError).toHaveBeenCalledTimes(1);
    expect(hook.result.current).toMatchObject({
      visible: true,
      access: 'needsReconnect',
      canSave: false,
      canDelete: false,
      formError: '',
    });

    await authorizeAgain(hook);

    expect(mockHandleConnect).toHaveBeenCalledTimes(1);
    expect(hook.result.current.access).toBe('needsReconnect');
  });

  it('still saves when the Weight read failed, with nothing to prefill or suggest', async () => {
    mockGetWellnessRange.mockRejectedValue(new IntervalsApiError(500));

    const hook = await setup();

    await openSheet(hook);

    expect(hook.result.current).toMatchObject({
      placeholder: null,
      replaces: null,
      access: 'granted',
    });

    await typeWeight(hook, '72,6');
    await submit(hook);

    expect(mockUpdateWellnessWeight).toHaveBeenCalledWith(
      'token-1',
      'athlete-1',
      TODAY,
      72.6,
    );
  });

  it('starts afresh each time it opens, on today and without what was typed or a past error', async () => {
    mockUpdateWellnessWeight.mockRejectedValue(new IntervalsApiError(500));

    const hook = await setup();

    await openSheet(hook);
    await pickEarlierDay(hook);
    await typeWeight(hook, '72,6');
    await submit(hook);
    await act(async () => hook.result.current.close());

    expect(hook.result.current.visible).toBe(false);

    await openSheet(hook);

    expect(hook.result.current).toMatchObject({
      visible: true,
      day: TODAY,
      formError: '',
      canSave: false,
    });
    expect(weightField(hook).value).toBe('');
  });

  it('still confirms a save that lands after the athlete closed the sheet', async () => {
    let confirmSave: () => void = () => {};

    mockUpdateWellnessWeight.mockReturnValue(
      new Promise(resolve => {
        confirmSave = () => resolve(undefined);
      }),
    );

    const hook = await setup();

    await openSheet(hook);
    await typeWeight(hook, '72,6');
    await submit(hook);
    await act(async () => hook.result.current.close());
    await act(async () => hook.result.current.onDismissed());
    await act(async () => confirmSave());
    await settleQueries();

    expect(toast.success).toHaveBeenCalledWith('weight.entry.saved');
  });

  it('keeps the message for a rejected Weight when the athlete changes to a day with a measurement', async () => {
    const hook = await setup();

    await openSheet(hook);
    await typeWeight(hook, '7,2');
    await submit(hook);
    await pickEarlierDay(hook);
    await pickEarlierDay(hook);

    expect(weightField(hook).value).toBe('7,2');
    expect(weightField(hook).error).toBe('weight.entry.validation.range');
    expect(hook.result.current.canSave).toBe(false);

    await typeWeight(hook, '72,4');

    expect(weightField(hook).error).toBe('');
  });

  it('offers to delete only on a day that has a measurement', async () => {
    const hook = await setup();

    await openSheet(hook);

    expect(hook.result.current.canDelete).toBe(false);

    await pickEarlierDay(hook);
    await pickEarlierDay(hook);

    expect(hook.result.current.canDelete).toBe(true);

    await typeWeight(hook, '71,9');

    expect(hook.result.current.canDelete).toBe(true);

    await pickLaterDay(hook);

    expect(hook.result.current.canDelete).toBe(false);
  });

  it('offers no delete while Intervals.icu grants only reading Wellness', async () => {
    connectIntervals({ scope: SCOPE_WITH_WELLNESS_READ_ONLY });
    mockGetWellnessRange.mockResolvedValue([{ id: TODAY, weight: 72.1 }]);

    const hook = await setup();

    await openSheet(hook);

    expect(hook.result.current.canDelete).toBe(false);
  });

  it("asks to confirm before deleting the day's measurement, and deletes nothing when the athlete cancels", async () => {
    const hook = await setup();

    await openSheet(hook);
    await pickEarlierDay(hook);
    await pickEarlierDay(hook);
    await askToDelete(hook);

    expect(mockAlert).toHaveBeenCalledWith(
      'weight.entry.deleteConfirm.title:{"weight":"72,4 kg","date":"12 gru"}',
      undefined,
      [
        { text: 'weight.entry.deleteConfirm.cancel', style: 'cancel' },
        {
          text: 'weight.entry.deleteConfirm.confirm',
          style: 'destructive',
          onPress: expect.any(Function),
        },
      ],
    );

    await answerDeleteConfirmation('cancel');

    expect(mockUpdateWellnessWeight).not.toHaveBeenCalled();
    expect(hook.result.current).toMatchObject({
      visible: true,
      day: TWO_DAYS_AGO,
    });
  });

  it("deletes only the Weight from the chosen day's Wellness Entry once confirmed, waiting for Intervals.icu before it closes, refreshes Weight and confirms", async () => {
    let confirmDeletion: () => void = () => {};

    mockUpdateWellnessWeight.mockReturnValue(
      new Promise(resolve => {
        confirmDeletion = () => resolve(undefined);
      }),
    );

    const hook = await setup();

    await openSheet(hook);
    await pickEarlierDay(hook);
    await pickEarlierDay(hook);
    await askToDelete(hook);
    await answerDeleteConfirmation('destructive');

    expect(mockUpdateWellnessWeight).toHaveBeenCalledWith(
      'token-1',
      'athlete-1',
      TWO_DAYS_AGO,
      null,
    );
    expect(hook.result.current).toMatchObject({
      visible: true,
      busy: true,
      deleting: true,
      saving: false,
      canSave: false,
      canPickEarlierDay: false,
    });
    expect(weightField(hook).editable).toBe(false);

    await act(async () => confirmDeletion());
    await settleQueries();

    expect(hook.result.current).toMatchObject({
      visible: false,
      deleting: false,
    });
    expect(mockGetWellnessRange).toHaveBeenCalledTimes(2);
    expect(toast.success).not.toHaveBeenCalled();

    await act(async () => hook.result.current.onDismissed());

    expect(toast.success).toHaveBeenCalledWith('weight.entry.deleted');
  });

  it('asks nothing on a day without a measurement, nor while a save is on its way', async () => {
    mockUpdateWellnessWeight.mockReturnValue(new Promise(() => {}));
    mockGetWellnessRange.mockResolvedValue([{ id: TODAY, weight: 72.1 }]);

    const hook = await setup();

    await openSheet(hook);
    await pickEarlierDay(hook);
    await askToDelete(hook);

    expect(mockAlert).not.toHaveBeenCalled();

    await pickLaterDay(hook);
    await typeWeight(hook, '72,6');
    await submit(hook);
    await askToDelete(hook);

    expect(mockAlert).not.toHaveBeenCalled();
  });

  it('keeps the sheet open with the measurement and an error when the delete fails', async () => {
    mockUpdateWellnessWeight.mockRejectedValue(new IntervalsApiError(500));
    mockGetWellnessRange.mockResolvedValue([{ id: TODAY, weight: 72.1 }]);

    const hook = await setup();

    await openSheet(hook);
    await askToDelete(hook);
    await answerDeleteConfirmation('destructive');

    expect(hook.result.current).toMatchObject({
      visible: true,
      busy: false,
      deleting: false,
      canDelete: true,
      formError: 'weight.entry.deleteFailed',
      access: 'granted',
    });
    expect(weightField(hook).value).toBe('72,1');
    expect(mockUpdateWellnessWeight).toHaveBeenCalledTimes(1);
    expect(toast.success).not.toHaveBeenCalled();
  });

  it('offers to authorize again when Intervals.icu refuses the delete for its scope', async () => {
    mockUpdateWellnessWeight.mockRejectedValue(new IntervalsApiError(403));
    mockGetWellnessRange.mockResolvedValue([{ id: TODAY, weight: 72.1 }]);

    const hook = await setup();

    await openSheet(hook);
    await askToDelete(hook);
    await answerDeleteConfirmation('destructive');

    expect(hook.result.current).toMatchObject({
      visible: true,
      access: 'needsWriteAccess',
      canDelete: false,
      formError: '',
    });
  });

  it('changes no day while a save is on its way', async () => {
    mockUpdateWellnessWeight.mockReturnValue(new Promise(() => {}));

    const hook = await setup();

    await openSheet(hook);
    await pickEarlierDay(hook);
    await typeWeight(hook, '72,6');
    await submit(hook);
    await pickEarlierDay(hook);

    expect(hook.result.current).toMatchObject({
      day: YESTERDAY,
      canPickEarlierDay: false,
      canPickLaterDay: false,
    });

    await pickLaterDay(hook);

    expect(hook.result.current.day).toBe(YESTERDAY);
  });
});
