import { Platform, Settings } from 'react-native';

import { auth } from './firebase';

const INSTALL_MARKER = 'sessionBelongsToThisInstall';

export async function endSessionOfEarlierInstall(): Promise<void> {
  if (Platform.OS !== 'ios' || Settings.get(INSTALL_MARKER)) return;

  if (auth().currentUser) await auth().signOut();

  Settings.set({ [INSTALL_MARKER]: true });
}
