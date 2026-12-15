import { Keyboard } from 'react-native';

export function afterKeyboardHides(action: () => void): void {
  if (!Keyboard.isVisible()) {
    action();

    return;
  }

  const hidden = Keyboard.addListener('keyboardDidHide', () => {
    hidden.remove();
    action();
  });

  Keyboard.dismiss();
}
