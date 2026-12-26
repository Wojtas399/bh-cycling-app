import { useCallback, useRef, useState } from 'react';

export interface GarminHowItWorksSheetController {
  visible: boolean;
  open: () => void;
  close: () => void;
  connectIntervals: () => void;
  onDismissed: () => void;
}

export function useGarminHowItWorksSheet(
  connectIntervals: () => void,
): GarminHowItWorksSheetController {
  const [visible, setVisible] = useState(false);
  const afterDismiss = useRef<(() => void) | null>(null);

  const open = useCallback(() => {
    afterDismiss.current = null;
    setVisible(true);
  }, []);
  const close = useCallback(() => setVisible(false), []);
  const onDismissed = useCallback(() => {
    const action = afterDismiss.current;

    afterDismiss.current = null;
    action?.();
  }, []);

  function closeThenConnectIntervals() {
    afterDismiss.current = connectIntervals;
    setVisible(false);
  }

  return {
    visible,
    open,
    close,
    connectIntervals: closeThenConnectIntervals,
    onDismissed,
  };
}
