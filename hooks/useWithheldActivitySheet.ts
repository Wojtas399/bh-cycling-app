import { useCallback, useRef, useState } from 'react';

import type { WithheldActivityRef } from '@/lib/withheldActivity';
import { useRouter } from 'expo-router';

export interface WithheldActivitySheetController {
  visible: boolean;
  activity: WithheldActivityRef | null;
  open: (activity: WithheldActivityRef) => void;
  close: () => void;
  connectGarmin: () => void;
  onDismissed: () => void;
}

export function useWithheldActivitySheet(): WithheldActivitySheetController {
  const router = useRouter();
  const [activity, setActivity] = useState<WithheldActivityRef | null>(null);
  const [visible, setVisible] = useState(false);
  const afterDismiss = useRef<(() => void) | null>(null);

  const open = useCallback((tapped: WithheldActivityRef) => {
    afterDismiss.current = null;
    setActivity(tapped);
    setVisible(true);
  }, []);
  const close = useCallback(() => setVisible(false), []);
  const onDismissed = useCallback(() => {
    const action = afterDismiss.current;

    afterDismiss.current = null;
    action?.();
  }, []);

  function closeThenConnectGarmin() {
    afterDismiss.current = () => router.push('/garmin-connect');
    setVisible(false);
  }

  return {
    visible,
    activity,
    open,
    close,
    connectGarmin: closeThenConnectGarmin,
    onDismissed,
  };
}
