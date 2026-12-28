import { useCallback, useState } from 'react';
import type { NavRoute, QuizTopic } from './types/models';
import { useAppState } from './hooks/useAppState';
import { useFocusTimerSync } from './hooks/useFocusTimer';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { AppShell } from './components/AppShell';
import { EffectBurst } from './components/EffectBurst';
import { OnboardingModal } from './components/OnboardingModal';
import { RoseExperience } from './components/RoseExperience';
import { ToastRegion } from './components/ToastRegion';
import { WallpaperLayer } from './components/WallpaperLayer';
import { TodayView } from './views/TodayView';
import { QuestsView } from './views/QuestsView';
import { CalendarView } from './views/CalendarView';
import { PracticeJournalView } from './views/PracticeJournalView';
import { ManualsView } from './views/ManualsView';
import { QuizzesView } from './views/QuizzesView';
import { GalleryView } from './views/GalleryView';
import { StudyView } from './views/StudyView';
import { HobbiesView } from './views/HobbiesView';
import { MovementView } from './views/MovementView';
import { SkinView } from './views/SkinView';
import { FoodView } from './views/FoodView';
import { ReflectionView } from './views/ReflectionView';
import { ProgressView } from './views/ProgressView';
import { MemoryView } from './views/MemoryView';
import { ResourcesView } from './views/ResourcesView';
import { SettingsView } from './views/SettingsView';
import { WellnessView } from './views/WellnessView';

export function App() {
  const app = useAppState();
  const isOnline = useOnlineStatus();
  const [route, setRoute] = useState<NavRoute>('today');
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [quizTopic, setQuizTopic] = useState<QuizTopic | undefined>(undefined);
  const [tutorialActivityId, setTutorialActivityId] = useState<string | undefined>(undefined);

  const handleTimerSync = useCallback(
    (synced: typeof app.state.timer) => {
      app.setTimerState(synced);
    },
    [app],
  );

  useFocusTimerSync(
    app.state.timer,
    app.state.preferences.quietTimerAlerts,
    handleTimerSync,
    app.announce,
  );

  const openVoice = useCallback(() => setVoiceOpen(true), []);

  const handleNavigate = useCallback(
    (next: NavRoute, options?: { quizTopic?: QuizTopic; tutorialActivityId?: string }) => {
      if (options?.quizTopic) {
        setQuizTopic(options.quizTopic);
        app.recordLastOpened({
          kind: 'quiz',
          id: options.quizTopic,
          title: `Quiz: ${options.quizTopic}`,
          route: 'quizzes',
        });
      }
      if (options?.tutorialActivityId !== undefined) {
        setTutorialActivityId(options.tutorialActivityId);
        if (options.tutorialActivityId) {
          app.recordLastOpened({
            kind: 'tutorial',
            id: options.tutorialActivityId,
            title: options.tutorialActivityId.replace(/-/g, ' '),
            route: 'movement',
          });
        }
      }
      if (next === 'manuals') {
        app.recordLastOpened({
          kind: 'manual',
          id: 'manuals',
          title: 'Library of Manuals',
          route: 'manuals',
        });
      }
      setRoute(next);
    },
    [app],
  );

  const renderView = () => {
    switch (route) {
      case 'today':
        return <TodayView app={app} onNavigate={handleNavigate} onOpenVoice={openVoice} />;
      case 'journal30':
        return <PracticeJournalView app={app} />;
      case 'quests':
        return <QuestsView app={app} />;
      case 'calendar':
        return <CalendarView app={app} onNavigate={handleNavigate} />;
      case 'manuals':
        return <ManualsView app={app} />;
      case 'quizzes':
        return <QuizzesView app={app} initialTopic={quizTopic} onOpenRose={openVoice} />;
      case 'gallery':
        return <GalleryView app={app} onOpenRose={openVoice} />;
      case 'study':
        return <StudyView app={app} />;
      case 'hobbies':
        return <HobbiesView app={app} />;
      case 'movement':
        return (
          <MovementView
            app={app}
            initialTutorialId={tutorialActivityId}
            onNavigate={handleNavigate}
          />
        );
      case 'wellness':
        return (
          <WellnessView
            app={app}
            onNavigate={handleNavigate}
            onOpenRose={openVoice}
          />
        );
      case 'skin':
        return <SkinView app={app} />;
      case 'food':
        return <FoodView app={app} />;
      case 'reflect':
        return <ReflectionView app={app} />;
      case 'progress':
        return <ProgressView app={app} onNavigate={handleNavigate} />;
      case 'memory':
        return <MemoryView app={app} />;
      case 'resources':
        return <ResourcesView />;
      case 'settings':
        return <SettingsView app={app} onNavigate={handleNavigate} onOpenRose={openVoice} />;
      default:
        return <TodayView app={app} onNavigate={handleNavigate} onOpenVoice={openVoice} />;
    }
  };

  return (
    <>
      <WallpaperLayer
        wallpaper={app.state.wallpaper}
        theme={app.state.preferences.theme}
        surface="dashboard"
      />

      <AppShell
        route={route}
        onNavigate={handleNavigate}
        onOpenVoice={openVoice}
        showXpAndLevels={app.state.preferences.showXpAndLevels}
        levelSummary={app.levelSummary}
        isOnline={isOnline}
        displayName={app.state.preferences.displayName}
      >
        {app.storageSaveError ? (
          <div className="status-banner card-caution" role="alert">
            <span>
              <strong>Saving warning:</strong> {app.storageSaveError}
            </span>
          </div>
        ) : null}
        {renderView()}
      </AppShell>

      <EffectBurst
        triggerKey={app.effectBurstKey}
        enabled={
          app.state.preferences.visualEffectsEnabled &&
          app.state.preferences.reducedMotion !== 'reduce'
        }
      />

      <RoseExperience
        open={voiceOpen}
        app={app}
        onClose={() => setVoiceOpen(false)}
        onNavigate={handleNavigate}
      />

      <OnboardingModal
        open={!app.state.meta.onboardingCompleted}
        initialPreferences={app.state.preferences}
        onComplete={app.completeOnboarding}
      />

      <ToastRegion
        toasts={app.toasts}
        liveAnnouncement={app.liveAnnouncement}
        onDismiss={app.dismissToast}
      />
    </>
  );
}

export default App;
