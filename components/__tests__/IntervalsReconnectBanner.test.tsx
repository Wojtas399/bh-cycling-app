import IntervalsReconnectBanner from '../IntervalsReconnectBanner';
import theme from '@/constants/theme';
import { setNeedsReconnect } from '@/lib/intervalsReconnectStore';
import { createTestQueryClient } from '@/test-utils/queryClient';
import { ThemeProvider } from '@shopify/restyle';
import { QueryClientProvider } from '@tanstack/react-query';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';

const mockPush = jest.fn();
const mockPromptAsync = jest.fn();

jest.mock('react-i18next', () => ({
  useTranslation: (_ns?: string, options?: { keyPrefix?: string }) => ({
    t: (key: string) =>
      options?.keyPrefix ? `${options.keyPrefix}.${key}` : key,
  }),
}));

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush }),
}));

jest.mock('expo-auth-session', () => ({
  AuthRequest: jest.fn().mockImplementation(() => ({
    promptAsync: mockPromptAsync,
    codeVerifier: 'verifier-xyz',
  })),
  CodeChallengeMethod: { S256: 'S256' },
  ResponseType: { Code: 'code' },
}));

jest.mock('expo-web-browser', () => ({
  maybeCompleteAuthSession: jest.fn(),
}));

jest.mock('@/lib/firebase', () => ({
  auth: () => ({ currentUser: { uid: 'user-1' } }),
  firestore: () => ({
    doc: () => ({ onSnapshot: () => () => {} }),
  }),
  functions: () => ({ httpsCallable: jest.fn() }),
}));

jest.mock('@/lib/toast', () => ({
  toast: { success: jest.fn(), warning: jest.fn(), error: jest.fn() },
}));

jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  default: { View: jest.requireActual('react-native').View },
  useReducedMotion: () => false,
}));

jest.mock('@/constants/motion', () => ({
  bannerEnter: () => undefined,
  BANNER_EXIT: undefined,
}));

function renderBanner() {
  return render(
    <QueryClientProvider client={createTestQueryClient()}>
      <ThemeProvider theme={theme}>
        <IntervalsReconnectBanner />
      </ThemeProvider>
    </QueryClientProvider>,
  );
}

describe('IntervalsReconnectBanner', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockPromptAsync.mockResolvedValue({ type: 'cancel' });
  });

  it('renders nothing when reconnect is not needed', async () => {
    setNeedsReconnect(false);

    await renderBanner();

    expect(screen.queryByText('intervals.reconnectBanner.message')).toBeNull();
  });

  it('renders the banner, and on tap goes to Settings and opens the Intervals.icu sign-in', async () => {
    setNeedsReconnect(true);

    await renderBanner();

    expect(screen.getByText('intervals.reconnectBanner.message')).toBeTruthy();

    await act(() => {
      fireEvent.press(screen.getByText('intervals.reconnectBanner.action'));
    });

    expect(mockPush).toHaveBeenCalledWith('/(app)/(tabs)/settings');
    await waitFor(() => expect(mockPromptAsync).toHaveBeenCalledTimes(1));
  });
});
