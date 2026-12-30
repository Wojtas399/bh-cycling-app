import { Platform } from 'react-native';

import { endSessionOfEarlierInstall } from '../earlierInstallSession';

const mockSignOut = jest.fn();
const mockStored = new Map<string, unknown>();
let mockCurrentUser: { uid: string } | null;

jest.mock('react-native/Libraries/Settings/Settings', () => ({
  __esModule: true,
  default: {
    get: (key: string) => mockStored.get(key),
    set: (values: Record<string, unknown>) =>
      Object.entries(values).forEach(([key, value]) =>
        mockStored.set(key, value),
      ),
  },
}));

jest.mock('../firebase', () => ({
  auth: () => ({ currentUser: mockCurrentUser, signOut: mockSignOut }),
}));

describe('endSessionOfEarlierInstall', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockStored.clear();
    mockCurrentUser = { uid: 'rider' };
    mockSignOut.mockResolvedValue(undefined);
    jest.replaceProperty(Platform, 'OS', 'ios');
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('signs out on the first launch after an install, since the iOS keychain outlives the app', async () => {
    await endSessionOfEarlierInstall();

    expect(mockSignOut).toHaveBeenCalledTimes(1);
  });

  it('keeps the session on every later launch', async () => {
    await endSessionOfEarlierInstall();
    await endSessionOfEarlierInstall();

    expect(mockSignOut).toHaveBeenCalledTimes(1);
  });

  it('keeps the session of an athlete who signed in after a first launch with none', async () => {
    mockCurrentUser = null;
    await endSessionOfEarlierInstall();

    mockCurrentUser = { uid: 'rider' };
    await endSessionOfEarlierInstall();

    expect(mockSignOut).not.toHaveBeenCalled();
  });

  it('tries again on the next launch when signing out fails', async () => {
    mockSignOut.mockRejectedValueOnce(new Error('keychain busy'));

    await expect(endSessionOfEarlierInstall()).rejects.toThrow();
    await endSessionOfEarlierInstall();

    expect(mockSignOut).toHaveBeenCalledTimes(2);
  });

  it('does nothing on Android, where uninstalling removes the session', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');

    await endSessionOfEarlierInstall();

    expect(mockSignOut).not.toHaveBeenCalled();
  });
});
