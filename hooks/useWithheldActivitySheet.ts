import { useCallback, useState } from 'react';

import type { WithheldActivityRef } from '@/lib/withheldActivity';

export interface WithheldActivitySheetController {
  visible: boolean;
  activity: WithheldActivityRef | null;
  open: (activity: WithheldActivityRef) => void;
  close: () => void;
}

export function useWithheldActivitySheet(): WithheldActivitySheetController {
  const [activity, setActivity] = useState<WithheldActivityRef | null>(null);
  const [visible, setVisible] = useState(false);

  const open = useCallback((tapped: WithheldActivityRef) => {
    setActivity(tapped);
    setVisible(true);
  }, []);
  const close = useCallback(() => setVisible(false), []);

  return { visible, activity, open, close };
}
