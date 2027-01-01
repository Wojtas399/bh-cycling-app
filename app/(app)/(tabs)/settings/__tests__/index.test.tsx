import { Alert } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import SettingsScreen from '../index';
import { PRIVACY_POLICY_URL, TERMS_OF_SERVICE_URL } from '@/constants/legal';
import theme from '@/constants/theme';
import { useIntervalsAuth } from '@/hooks/useIntervalsAuth';
import { useIntervalsConnection } from '@/hooks/useIntervalsConnection';
import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render, screen } from '@testing-library/react-native';

const TEST_SAFE_AREA_METRICS = {
  frame: { x: 0, y: 0, width: 320, height: 640 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

const mockHandleConnect = jest.fn();
const mockHandleDisconnect = jest.fn();

jest.mock('react-i18next', () => ({
  useTranslation: (_ns?: string, options?: { keyPrefix?: string }) => ({
    t: (key: string, opts?: Record<string, unknown>) => {
      const fullKey = options?.keyPrefix ? `${options.keyPrefix}.${key}` : key;

      return opts ? `${fullKey}:${JSON.stringify(opts)}` : fullKey;
    },
  }),
}));

const mockSignOutAndClear = jest.fn();
const mockAlert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
const mockPush = jest.fn();
const mockOpenBrowser = jest.fn();
let mockExpoConfig: { version: string; extra: { appEnv: string } } = {
  version: '0.0.1',
  extra: { appEnv: 'production' },
};

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: {
    get expoConfig() {
      return mockExpoConfig;
    },
  },
}));

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush }),
}));

jest.mock('expo-web-browser', () => ({
  openBrowserAsync: (url: string) => mockOpenBrowser(url),
}));

let mockCurrentUser: {
  email: string | null;
  providerData: { providerId: string }[];
} | null = null;

jest.mock('@/lib/firebase', () => ({
  auth: () => ({ currentUser: mockCurrentUser }),
}));

jest.mock('@/lib/signOutAndClear', () => ({
  signOutAndClear: () => mockSignOutAndClear(),
}));

jest.mock('@/hooks/useIntervalsConnection', () => ({
  useIntervalsConnection: jest.fn(),
}));

jest.mock('@/hooks/useIntervalsAuth', () => ({
  useIntervalsAuth: jest.fn(),
}));

jest.mock('@/components/settings/GarminConnectionRow', () => ({
  __esModule: true,
  default: () => null,
}));

jest.mock('@/hooks/useGarminRow', () => ({
  useGarminRow: () => ({ kind: 'hidden' }),
}));

jest.mock('@/hooks/usePreferences', () => ({
  usePreferences: () => ({
    loading: false,
    weightEnabled: false,
    wellnessEnabled: true,
    setWeightEnabled: jest.fn(),
    setWellnessEnabled: jest.fn(),
  }),
}));

const mockUseIntervalsConnection = jest.mocked(useIntervalsConnection);
const mockUseIntervalsAuth = jest.mocked(useIntervalsAuth);

function renderScreen() {
  return render(
    <SafeAreaProvider initialMetrics={TEST_SAFE_AREA_METRICS}>
      <ThemeProvider theme={theme}>
        <SettingsScreen />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

function mockUser(...providerIds: string[]) {
  mockCurrentUser = {
    email: 'rider@example.com',
    providerData: providerIds.map(providerId => ({ providerId })),
  };
}

function mockConnection(
  overrides: Partial<ReturnType<typeof useIntervalsConnection>> = {},
) {
  mockUseIntervalsConnection.mockReturnValue({
    isConnected: false,
    athleteName: null,
    athleteId: null,
    accessToken: null,
    scope: null,
    loading: false,
    ...overrides,
  });
}

function mockAuth(
  overrides: Partial<ReturnType<typeof useIntervalsAuth>> = {},
) {
  mockUseIntervalsAuth.mockReturnValue({
    handleConnect: mockHandleConnect,
    handleGrantHealthDataConsent: jest.fn(),
    handleHealthDataConsentSwitch: jest.fn(),
    handleDisconnect: mockHandleDisconnect,
    healthDataConsentGiven: false,
    connecting: false,
    disconnecting: false,
    ...overrides,
  });
}

describe('SettingsScreen — Konto section', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockConnection();
    mockAuth();
    mockUser('password');
  });

  it('shows the user email', async () => {
    await renderScreen();

    expect(screen.getByText('settings.account.email')).toBeTruthy();
    expect(screen.getByText('rider@example.com')).toBeTruthy();
  });

  it.each([
    [['password'], 'settings.account.signInMethods.email'],
    [['google.com'], 'settings.account.signInMethods.google'],
    [
      ['password', 'google.com'],
      'settings.account.signInMethods.emailAndGoogle',
    ],
  ])('labels the sign-in method for providers %j', async (providers, label) => {
    mockUser(...providers);

    await renderScreen();

    expect(screen.getByText(label)).toBeTruthy();
  });

  it.each([[['password']], [['password', 'google.com']]])(
    'shows the Change Password row for providers %j and opens it',
    async providers => {
      mockUser(...providers);

      await renderScreen();

      fireEvent.press(screen.getByText('settings.account.changePassword'));

      expect(mockPush).toHaveBeenCalledWith('/change-password');
    },
  );

  it('hides the Change Password row for Google-only accounts', async () => {
    mockUser('google.com');

    await renderScreen();

    expect(screen.queryByText('settings.account.changePassword')).toBeNull();
  });

  it('opens the Delete account screen from a danger row', async () => {
    await renderScreen();

    fireEvent.press(screen.getByText('settings.account.deleteAccount'));

    expect(mockPush).toHaveBeenCalledWith('/delete-account');
  });

  it('shows the Delete account row for Google-only accounts too', async () => {
    mockUser('google.com');

    await renderScreen();

    expect(screen.getByText('settings.account.deleteAccount')).toBeTruthy();
  });

  it('does not make the Konto rows pressable, so they carry no button role', async () => {
    await renderScreen();

    expect(
      screen.queryByRole('button', { name: /settings\.account\.email/ }),
    ).toBeNull();
    expect(
      screen.queryByRole('button', { name: /settings\.account\.signInMethod/ }),
    ).toBeNull();
    expect(
      screen.getByRole('button', { name: /settings\.about\.privacyPolicy/ }),
    ).toBeTruthy();
  });
});

describe('SettingsScreen — O aplikacji section', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockConnection();
    mockAuth();
    mockUser('password');
    mockExpoConfig = { version: '0.0.1', extra: { appEnv: 'production' } };
  });

  it('shows the plain version on production builds', async () => {
    await renderScreen();

    expect(screen.getByText('settings.about.version')).toBeTruthy();
    expect(screen.getByText('0.0.1')).toBeTruthy();
  });

  it('appends (staging) on non-production builds', async () => {
    mockExpoConfig = { version: '0.0.1', extra: { appEnv: 'staging' } };

    await renderScreen();

    expect(screen.getByText('0.0.1 (staging)')).toBeTruthy();
  });

  it('opens the privacy policy in the in-app browser', async () => {
    await renderScreen();

    fireEvent.press(screen.getByText('settings.about.privacyPolicy'));

    expect(mockOpenBrowser).toHaveBeenCalledWith(PRIVACY_POLICY_URL);
  });

  it('opens the terms of service in the in-app browser', async () => {
    await renderScreen();

    fireEvent.press(screen.getByText('settings.about.termsOfService'));

    expect(mockOpenBrowser).toHaveBeenCalledWith(TERMS_OF_SERVICE_URL);
  });
});

describe('SettingsScreen — Intervals.icu row', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockConnection();
    mockAuth();
    mockUser('password');
  });

  it('shows a Connect button when not connected and triggers handleConnect', async () => {
    await renderScreen();

    expect(screen.getByText('intervals.connectButton')).toBeTruthy();

    fireEvent.press(screen.getByText('intervals.connectButton'));

    expect(mockHandleConnect).toHaveBeenCalledTimes(1);
  });

  it('shows the athlete name and a Disconnect button when connected', async () => {
    mockConnection({ isConnected: true, athleteName: 'Jane Rider' });

    await renderScreen();

    expect(
      screen.getByText('intervals.connectedAs:{"name":"Jane Rider"}'),
    ).toBeTruthy();
    expect(screen.getByText('intervals.disconnectButton')).toBeTruthy();

    fireEvent.press(screen.getByText('intervals.disconnectButton'));

    expect(mockHandleDisconnect).toHaveBeenCalledTimes(1);
  });

  it.each([
    {
      action: 'connecting',
      connection: {},
      auth: { connecting: true },
      handler: mockHandleConnect,
    },
    {
      action: 'disconnecting',
      connection: { isConnected: true, athleteName: 'Jane Rider' },
      auth: { disconnecting: true },
      handler: mockHandleDisconnect,
    },
  ])(
    'shows a spinner in place of the button while $action, and ignores a press',
    async ({ connection, auth, handler }) => {
      mockConnection(connection);
      mockAuth(auth);

      await renderScreen();

      const spinners =
        screen.root?.queryAll(node => node.type === 'ActivityIndicator') ?? [];

      expect(spinners).toHaveLength(1);
      expect(screen.queryByText('intervals.connectButton')).toBeNull();
      expect(screen.queryByText('intervals.disconnectButton')).toBeNull();

      fireEvent.press(spinners[0]);

      expect(handler).not.toHaveBeenCalled();
    },
  );
});

describe('SettingsScreen — Log out', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockConnection();
    mockAuth();
    mockUser('password');
  });

  it('no longer renders the bare Log out button', async () => {
    await renderScreen();

    expect(screen.queryByText('Log out')).toBeNull();
  });

  it('asks for confirmation before logging out', async () => {
    await renderScreen();

    fireEvent.press(screen.getByText('settings.logout.label'));

    expect(mockAlert).toHaveBeenCalledWith(
      'settings.logout.confirmTitle',
      'settings.logout.confirmBody',
      [
        { text: 'settings.logout.cancelButton', style: 'cancel' },
        {
          text: 'settings.logout.confirmButton',
          style: 'destructive',
          onPress: expect.any(Function),
        },
      ],
    );
    expect(mockSignOutAndClear).not.toHaveBeenCalled();
  });

  it('signs out when the confirm button is pressed', async () => {
    await renderScreen();

    fireEvent.press(screen.getByText('settings.logout.label'));

    const buttons = mockAlert.mock.calls[0][2] ?? [];
    const confirm = buttons.find(b => b.style === 'destructive');

    confirm?.onPress?.();

    expect(mockSignOutAndClear).toHaveBeenCalledTimes(1);
  });
});
