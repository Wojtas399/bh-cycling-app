import { useCallback, useState } from 'react';

import type { WellnessInfoSubject } from '@/lib/wellnessInfo';

export interface WellnessInfoSheetController {
  visible: boolean;
  subject: WellnessInfoSubject | null;
  open: (subject: WellnessInfoSubject) => void;
  close: () => void;
}

export function useWellnessInfoSheet(): WellnessInfoSheetController {
  const [subject, setSubject] = useState<WellnessInfoSubject | null>(null);
  const [visible, setVisible] = useState(false);

  const open = useCallback((tapped: WellnessInfoSubject) => {
    setSubject(tapped);
    setVisible(true);
  }, []);
  const close = useCallback(() => setVisible(false), []);

  return { visible, subject, open, close };
}
