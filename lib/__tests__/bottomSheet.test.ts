import type * as ReactNative from 'react-native';

import type * as BottomSheetModule from '@/lib/bottomSheet';
import {
  sheetContentMaxHeight,
  sheetSurface,
  signalOnDetach,
} from '@/lib/bottomSheet';
import { loadFreshModule } from '@/test-utils/loadFreshModule';

function bottomSheetModuleOn(os: typeof ReactNative.Platform.OS) {
  return loadFreshModule(() => {
    jest.requireActual<typeof ReactNative>('react-native').Platform.OS = os;

    return jest.requireActual<typeof BottomSheetModule>('@/lib/bottomSheet');
  });
}

describe('SHEET_HOSTS_ITS_OWN_TOASTS', () => {
  it('gives an Android sheet its own toast host, because the sheet is a Dialog window above the root host', () => {
    expect(bottomSheetModuleOn('android').SHEET_HOSTS_ITS_OWN_TOASTS).toBe(
      true,
    );
  });

  it('leaves an iOS sheet to the root toast host, which stays above sheets', () => {
    expect(bottomSheetModuleOn('ios').SHEET_HOSTS_ITS_OWN_TOASTS).toBe(false);
  });
});

describe('sheetContentMaxHeight', () => {
  it('lets a sheet grow to 70% of the window before its content scrolls', () => {
    expect(
      sheetContentMaxHeight({
        windowHeight: 1000,
        keyboardHeight: 0,
        topClearance: 80,
      }),
    ).toBe(700);
  });

  it('keeps a sheet lifted by the keyboard below the top of the screen, scrolling what no longer fits', () => {
    expect(
      sheetContentMaxHeight({
        windowHeight: 1000,
        keyboardHeight: 340,
        topClearance: 80,
      }),
    ).toBe(580);
  });
});

describe('sheetSurface', () => {
  it('shows the system glass on iOS 26, unpainted and dark through the app-wide scheme', () => {
    expect(sheetSurface('ios', true)).toEqual({
      paintsBackground: false,
      forcesDarkScheme: false,
    });
  });

  it('paints an iOS sheet without Liquid Glass and forces its dark scheme', () => {
    expect(sheetSurface('ios', false)).toEqual({
      paintsBackground: true,
      forcesDarkScheme: true,
    });
  });

  it('paints an Android sheet, which takes no per-sheet scheme', () => {
    expect(sheetSurface('android', false)).toEqual({
      paintsBackground: true,
      forcesDarkScheme: false,
    });
  });
});

describe('signalOnDetach', () => {
  it('signals once the sheet’s content detaches, because Expo UI unmounts it only after the dismissal has finished', () => {
    const onDismissed = jest.fn();
    const refCallback = signalOnDetach(onDismissed);

    const detach = refCallback();

    expect(onDismissed).not.toHaveBeenCalled();

    detach();

    expect(onDismissed).toHaveBeenCalledTimes(1);
  });

  it('signals the callback it was made with, so a sheet needs a stable onDismissed', () => {
    const first = jest.fn();
    const second = jest.fn();

    const detachFirst = signalOnDetach(first)();

    signalOnDetach(second)();
    detachFirst();

    expect(first).toHaveBeenCalledTimes(1);
    expect(second).not.toHaveBeenCalled();
  });

  it('detaches quietly when nobody waits for the dismissal', () => {
    expect(() => signalOnDetach(undefined)()()).not.toThrow();
  });
});
