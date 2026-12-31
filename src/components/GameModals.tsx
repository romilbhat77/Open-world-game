import { HudSnapshot } from '../game/types';

interface GameModalsProps {
  snap: HudSnapshot;
  onResume: () => void;
  onNextStage: () => void;
  onRestart: () => void;
  onRespawnHome: () => void;
}

/**
 * Pause, streak, cleared-percentage, and Restart District popups have been removed
 * so exploration stays completely uninterrupted.
 */
export function GameModals(_props: GameModalsProps) {
  return null;
}
