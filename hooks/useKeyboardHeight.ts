import { useSyncExternalStore } from 'react';
import { Keyboard } from 'react-native';

function subscribeToKeyboard(onChange: () => void): () => void {
  const shown = Keyboard.addListener('keyboardDidShow', onChange);
  const hidden = Keyboard.addListener('keyboardDidHide', onChange);

  return () => {
    shown.remove();
    hidden.remove();
  };
}

function readKeyboardHeight(): number {
  return Keyboard.metrics()?.height ?? 0;
}

export function useKeyboardHeight(): number {
  return useSyncExternalStore(subscribeToKeyboard, readKeyboardHeight);
}
