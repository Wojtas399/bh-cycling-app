import { Platform } from 'react-native';

export const SHEET_HOSTS_ITS_OWN_TOASTS = Platform.OS === 'android';

const WINDOW_HEIGHT_SHARE_BEFORE_SCROLL = 0.7;

export function sheetContentMaxHeight({
  windowHeight,
  keyboardHeight,
  topClearance,
}: {
  windowHeight: number;
  keyboardHeight: number;
  topClearance: number;
}): number {
  return Math.min(
    windowHeight * WINDOW_HEIGHT_SHARE_BEFORE_SCROLL,
    windowHeight - keyboardHeight - topClearance,
  );
}

export interface SheetSurface {
  paintsBackground: boolean;
  forcesDarkScheme: boolean;
}

export function sheetSurface(
  os: typeof Platform.OS,
  liquidGlassAvailable: boolean,
): SheetSurface {
  return {
    paintsBackground: !liquidGlassAvailable,
    forcesDarkScheme: os === 'ios' && !liquidGlassAvailable,
  };
}

export function signalOnDetach(onDetach: (() => void) | undefined) {
  return () => () => onDetach?.();
}
