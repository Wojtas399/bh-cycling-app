import { useState } from 'react';

import { lockSideways, lockUpright } from '@/lib/screenOrientation';

export type Turn = 'portrait' | 'landscape';

type Phase = 'closed' | 'turningSideways' | 'open' | 'turningUpright';

const LONGEST_TURN_MS = 600;

export interface LandscapeViewToggle {
  isOpen: boolean;
  showsChart: boolean;
  open: () => void;
  close: () => void;
  onTurned: (turn: Turn) => void;
}

export function useLandscapeView(): LandscapeViewToggle {
  const [phase, setPhase] = useState<Phase>('closed');

  function settle(turn: Turn) {
    setPhase(current => {
      if (current === 'turningSideways' && turn === 'landscape') return 'open';

      if (current === 'turningUpright' && turn === 'portrait') return 'closed';

      return current;
    });
  }

  return {
    isOpen: phase !== 'closed',
    showsChart: phase === 'open',
    open() {
      lockSideways();
      setPhase('turningSideways');
      setTimeout(() => settle('landscape'), LONGEST_TURN_MS);
    },
    close() {
      lockUpright();
      setPhase('turningUpright');
      setTimeout(() => settle('portrait'), LONGEST_TURN_MS);
    },
    onTurned: settle,
  };
}
