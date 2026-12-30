import { Alert } from 'react-native';

import { useConfirmPassword } from '../useConfirmPassword';
import { signOutAndClear } from '@/lib/signOutAndClear';
import { toast } from '@/lib/toast';
import { renderHookWithClient } from '@/test-utils/queryClient';
import { settleQueries } from '@/test-utils/settle';
import { act } from '@testing-library/react-native';

const callOrder: string[] = [];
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

async function answerNotMine(hook: Hook, button: string) {
  await act(async () => hook.result.current.handleNotMine());

  const buttons = jest.mocked(Alert.alert).mock.calls[0][2];

  await act(async () =>
    buttons?.find(({ text }) => text === button)?.onPress?.(),
  );
  await settleQueries();
}

describe('useConfirmPassword', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    callOrder.length = 0;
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

  it("removes the password when it is someone else's, then signs out", async () => {
    await answerNotMine(await open(), 'confirmButton');

    expect(callOrder).toEqual(['removeForeignPassword', 'signOutAndClear']);
    expect(toast.success).toHaveBeenCalledWith('passwordRemoved');
  });

  it('changes nothing when the athlete backs out of the alert', async () => {
    await answerNotMine(await open(), 'cancelButton');

    expect(callOrder).toEqual([]);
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
