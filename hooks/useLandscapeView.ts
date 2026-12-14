import { useState } from 'react';

import { lockSideways, lockUpright } from '@/lib/screenOrientation';

export interface LandscapeViewToggle {
  isOpen: boolean;
  open: () => void;
  close: () => void;
}

export function useLandscapeView(): LandscapeViewToggle {
  const [isOpen, setOpen] = useState(false);

  return {
    isOpen,
    open() {
      lockSideways();
      setOpen(true);
    },
    close() {
      lockUpright();
      setOpen(false);
    },
  };
}
