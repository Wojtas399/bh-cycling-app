import { Alert } from 'react-native';

import { useConfirmPassword } from '../useConfirmPassword';
import { signOutAndClear } from '@/lib/signOutAndClear';
import { toast } from '@/lib/toast';
import { renderHookWithClient } from '@/test-utils/queryClient';
import { settleQueries } from '@/test-utils/settle';
import { act } from '@testing-library/react-native';

const callOrder: string[] = [];
let now = 0;
let mockFailure: { code: string } | null = null;

jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

jest.mock('@/lib/toast', () => ({
  toast: { success: jest.fn(), warning: jest.fn(), error: jest.fn() },
}));

jest.mock('@/lib/signOutAndClear', () => ({
  signOutAndClear: jest.fn(async () => {
    callOrder.push('signOutAndClear');
  }),
}));

jest.mock('@/lib/firebase', () => ({
  auth: () => ({
    currentUser: {
      email: 'rider@example.com',
      getIdToken: async (force: boolean) => {
        callOrder.push(`getIdToken:${force}`);
      },
    },
  }),
  functions: () => ({
    httpsCallable: (name: string) => async () => {
      callOrder.push(name);

      if (mockFailure) throw mockFailure;
    },
  }),
}));

type Hook = Awaited<ReturnType<typeof open>>;

function open() {
  return renderHookWithClient(() => useConfirmPassword());
}

async function answerMine(hook: Hook) {
  await act(async () => hook.result.current.handleMine());
  await settleQueries();
}

async function pressInWarning(button: string) {
  const buttons = jest.mocked(Alert.alert).mock.lastCall?.[2];

  await act(async () =>
    buttons?.find(({ text }) => text === button)?.onPress?.(),
  );
  await settleQueries();
}

async function answerNotMine(hook: Hook, button: string) {
  await act(async () => hook.result.current.handleNotMine());
  now += 1500;
  await pressInWarning(button);
}

describe('useConfirmPassword', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    callOrder.length = 0;
    now = 1_000_000;
    jest.spyOn(Date, 'now').mockImplementation(() => now);
    mockFailure = null;
  });

  it('confirms the password, then refreshes the ID token, which carries the answer and opens the app', async () => {
    await answerMine(await open());

    expect(callOrder).toEqual(['confirmPassword', 'getIdToken:true']);
  });

  it('shows an error when the answer does not get through', async () => {
    mockFailure = { code: 'unavailable' };
    const hook = await open();

    await answerMine(hook);

    expect(toast.error).toHaveBeenCalledWith('error');
  });

  it('sends one answer for a double tap, even when the first fails at once', async () => {
    mockFailure = { code: 'unavailable' };
    const hook = await open();

    await answerMine(hook);
    now += 300;
    await answerMine(hook);

    expect(callOrder).toEqual(['confirmPassword']);

    now += 1500;
    await answerMine(hook);

    expect(callOrder).toEqual(['confirmPassword', 'confirmPassword']);
  });

  it.each(['confirmButton', 'cancelButton'])(
    'warns again when a double tap on the answer lands on %s',
    async button => {
      const hook = await open();

      await act(async () => hook.result.current.handleNotMine());
      now += 1000;
      await pressInWarning(button);

      expect(callOrder).toEqual([]);
      expect(Alert.alert).toHaveBeenCalledTimes(2);
    },
  );

  it('removes the password from the repeated warning', async () => {
    const hook = await open();

    await act(async () => hook.result.current.handleNotMine());
    now += 300;
    await pressInWarning('confirmButton');
    now += 1500;
    await pressInWarning('confirmButton');

    expect(callOrder).toEqual(['removeForeignPassword', 'signOutAndClear']);
  });

  it("removes the password when it is someone else's, then signs out", async () => {
    await answerNotMine(await open(), 'confirmButton');

    expect(callOrder).toEqual(['removeForeignPassword', 'signOutAndClear']);
    expect(toast.success).toHaveBeenCalledWith('passwordRemoved');
  });

  it('changes nothing when the athlete backs out of the alert', async () => {
    await answerNotMine(await open(), 'cancelButton');

    expect(callOrder).toEqual([]);
    expect(Alert.alert).toHaveBeenCalledTimes(1);
  });

  it('asks for a new sign-in when an earlier attempt already ended this session', async () => {
    mockFailure = { code: 'unauthenticated' };

    await answerNotMine(await open(), 'confirmButton');

    expect(toast.warning).toHaveBeenCalledWith('signInAgainFirst');
    expect(signOutAndClear).toHaveBeenCalledTimes(1);
  });

  it('stays signed in and shows an error when the password stays', async () => {
    mockFailure = { code: 'internal' };
    const hook = await open();

    await answerNotMine(hook, 'confirmButton');

    expect(toast.error).toHaveBeenCalledWith('error');
    expect(signOutAndClear).not.toHaveBeenCalled();
  });
});
