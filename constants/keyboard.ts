import { Platform } from 'react-native';

export const KEYBOARD_DISMISS_BY_SCROLL =
  Platform.OS === 'ios' ? 'interactive' : 'on-drag';
