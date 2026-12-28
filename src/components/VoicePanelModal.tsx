import type { NavRoute, QuizTopic } from '../types/models';
import type { AppController } from '../hooks/useAppState';
import { RoseExperience } from './RoseExperience';

interface VoicePanelModalProps {
  open: boolean;
  app: AppController;
  onClose: () => void;
  onNavigate: (
    route: NavRoute,
    options?: { quizTopic?: QuizTopic; tutorialActivityId?: string },
  ) => void;
}

/**
 * Legacy import wrapper — clicking Rose always launches the dedicated full-screen
 * RoseExperience orb screen with live audio visualization and holographic search panels.
 */
export function VoicePanelModal({ open, app, onClose, onNavigate }: VoicePanelModalProps) {
  return <RoseExperience open={open} app={app} onClose={onClose} onNavigate={onNavigate} />;
}
