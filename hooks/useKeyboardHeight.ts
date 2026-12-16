import { useSyncExternalStore } from 'react';
import { Keyboard, type KeyboardEventName, Platform } from 'react-native';

const KEYBOARD_EVENTS: { shows: KeyboardEventName; hides: KeyboardEventName } =
  Platform.OS === 'ios'
    ? { shows: 'keyboardWillShow', hides: 'keyboardWillHide' }
    : { shows: 'keyboardDidShow', hides: 'keyboardDidHide' };

let keyboardHeight = 0;

function subscribeToKeyboard(onChange: () => void): () => void {
  const shown = Keyboard.addListener(KEYBOARD_EVENTS.shows, event => {
    keyboardHeight = event.endCoordinates.height;
    onChange();
  });
  const hidden = Keyboard.addListener(KEYBOARD_EVENTS.hides, () => {
    keyboardHeight = 0;
    onChange();
  });

  return () => {
    shown.remove();
    hidden.remove();
  };
}

function readKeyboardHeight(): number {
  return keyboardHeight;
}

export function useKeyboardHeight(): number {
  return useSyncExternalStore(subscribeToKeyboard, readKeyboardHeight);
}
