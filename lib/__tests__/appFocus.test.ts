import { AppState, type AppStateStatus, Platform } from 'react-native';

import { setupAppFocus } from '../appFocus';
import { focusManager } from '@tanstack/react-query';

describe('setupAppFocus', () => {
  const originalOS = Platform.OS;
  const remove = jest.fn();
  let appStateListener: (state: AppStateStatus) => void = () => {};

  beforeEach(() => {
    jest.clearAllMocks();
    jest
      .spyOn(AppState, 'addEventListener')
      .mockImplementation((_, listener) => {
        appStateListener = listener;

        return { remove };
      });
  });

  afterEach(() => {
    Platform.OS = originalOS;
    focusManager.setFocused(undefined);
    jest.restoreAllMocks();
  });

  it.each([
    { state: 'active', before: false, after: true },
    { state: 'background', before: true, after: false },
  ] as const)(
    'reports focused $after when AppState turns $state',
    ({ state, before, after }) => {
      focusManager.setFocused(before);
      setupAppFocus();

      appStateListener(state);

      expect(focusManager.isFocused()).toBe(after);
    },
  );

  it('unsubscribes from AppState', () => {
    const setEventListener = jest.spyOn(focusManager, 'setEventListener');

    setupAppFocus();

    const unsubscribe = setEventListener.mock.calls[0][0](jest.fn());

    unsubscribe?.();

    expect(remove).toHaveBeenCalled();
  });

  it("leaves the library's own listener in place on web", () => {
    const setEventListener = jest.spyOn(focusManager, 'setEventListener');

    Platform.OS = 'web';

    setupAppFocus();

    expect(setEventListener).not.toHaveBeenCalled();
  });
});
