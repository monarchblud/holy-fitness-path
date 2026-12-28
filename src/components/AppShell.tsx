import { useState, type ReactNode } from 'react';
import {
  Activity,
  Award,
  BookOpen,
  Brain,
  Calendar,
  CalendarCheck,
  ChevronDown,
  ChevronRight,
  Compass,
  Droplets,
  ExternalLink,
  Gamepad2,
  Heart,
  HelpCircle,
  Image as ImageIcon,
  Library,
  Menu,
  ScrollText,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  Utensils,
  WifiOff,
  X,
} from 'lucide-react';
import type { NavRoute } from '../types/models';
import { APP_INFO } from '../domain/appInfo';
import type { LevelSummary } from '../domain/leveling';

interface NavItem {
  id: NavRoute;
  label: string;
  group: 'daily' | 'explore' | 'care' | 'you';
  icon: typeof Sun;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'today', label: 'Today', group: 'daily', icon: Sun },
  { id: 'journal30', label: '30-Day Journal', group: 'daily', icon: CalendarCheck },
  { id: 'quests', label: 'Quests', group: 'daily', icon: Library },
  { id: 'calendar', label: 'Calendar', group: 'daily', icon: Calendar },
  { id: 'manuals', label: 'Manuals', group: 'explore', icon: ScrollText },
  { id: 'quizzes', label: 'Quizzes', group: 'explore', icon: HelpCircle },
  { id: 'study', label: 'Study', group: 'explore', icon: BookOpen },
  { id: 'hobbies', label: 'Hobbies', group: 'explore', icon: Gamepad2 },
  { id: 'movement', label: 'Movement', group: 'explore', icon: Activity },
  { id: 'wellness', label: 'Private Wellness', group: 'care', icon: ShieldCheck },
  { id: 'skin', label: 'Skin Care', group: 'care', icon: Droplets },
  { id: 'food', label: 'Food Ideas', group: 'care', icon: Utensils },
  { id: 'reflect', label: 'Reflect', group: 'care', icon: Heart },
  { id: 'gallery', label: 'Gallery', group: 'you', icon: ImageIcon },
  { id: 'progress', label: 'Progress', group: 'you', icon: Award },
  { id: 'memory', label: 'Memory', group: 'you', icon: Brain },
  { id: 'resources', label: 'Resources', group: 'you', icon: ExternalLink },
  { id: 'settings', label: 'Settings', group: 'you', icon: Settings },
];

const NAV_GROUPS: Array<{ id: NavItem['group']; label: string }> = [
  { id: 'daily', label: 'Daily Path' },
  { id: 'explore', label: 'Archive & Study' },
  { id: 'care', label: 'Care & Reflection' },
  { id: 'you', label: 'Sanctuary' },
];

const MOBILE_PRIMARY: NavRoute[] = ['today', 'journal30', 'movement', 'quests'];

interface AppShellProps {
  route: NavRoute;
  onNavigate: (route: NavRoute) => void;
  onOpenVoice: () => void;
  showXpAndLevels: boolean;
  levelSummary: LevelSummary;
  isOnline: boolean;
  displayName: string;
  children: ReactNode;
}

export function AppShell({
  route,
  onNavigate,
  onOpenVoice,
  showXpAndLevels,
  levelSummary,
  isOnline,
  displayName,
  children,
}: AppShellProps) {
  const [moreOpen, setMoreOpen] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>(() => {
    try {
      const raw = window.localStorage.getItem('daily-path:ui:collapsed-groups');
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });

  const toggleGroup = (groupId: string) => {
    setCollapsedGroups((prev) => {
      const next = { ...prev, [groupId]: !prev[groupId] };
      try {
        window.localStorage.setItem('daily-path:ui:collapsed-groups', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const navigate = (next: NavRoute) => {
    setMoreOpen(false);
    onNavigate(next);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Desktop Sidebar */}
      <aside className="sidebar" aria-label="Primary navigation">
        <button type="button" className="brand" onClick={() => navigate('today')}>
          <img src="./icon.svg" alt="" className="brand-mark" />
          <span>
            <span className="brand-title">Daily Path</span>
            <span className="brand-sub">
              {displayName ? `Hi, ${displayName}` : 'Quiet progression journal'}
            </span>
          </span>
        </button>

        {showXpAndLevels ? (
          <div className="card-subtle stack-xs" aria-label="Fictional rank and level summary">
            <div className="row-between">
              <strong style={{ fontSize: '0.88rem', color: 'var(--gold)' }}>
                {levelSummary.rankTitle}
              </strong>
              <span className="muted" style={{ fontSize: '0.78rem' }}>
                Lv {levelSummary.level} • {levelSummary.totalXp} XP
              </span>
            </div>
            <div
              className="progress-track"
              role="progressbar"
              aria-label={`Progress to level ${levelSummary.level + 1}`}
              aria-valuemin={0}
              aria-valuemax={levelSummary.xpPerLevel}
              aria-valuenow={levelSummary.xpIntoLevel}
            >
              <div
                className="progress-fill"
                style={{ width: `${Math.round(levelSummary.progressFraction * 100)}%` }}
              />
            </div>
            <span className="field-hint">Fictional rank • hide in Settings</span>
          </div>
        ) : null}

        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={onOpenVoice}
          aria-label="Open Rose AI Assistant"
          style={{ boxShadow: 'var(--glow-rank)' }}
        >
          <Sparkles size={16} aria-hidden="true" />
          <span>Talk to Rose</span>
        </button>

        <nav className="stack-sm">
          {NAV_GROUPS.map((group) => {
            const isCollapsed = Boolean(collapsedGroups[group.id]);
            const groupItems = NAV_ITEMS.filter((item) => item.group === group.id);
            const hasActiveRoute = groupItems.some((item) => item.id === route);
            return (
              <div key={group.id} className="nav-group">
                <button
                  type="button"
                  className="nav-group-label"
                  aria-expanded={!isCollapsed || hasActiveRoute}
                  onClick={() => toggleGroup(group.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    width: '100%',
                    background: 'transparent',
                    border: 0,
                    padding: '0.2rem 0.35rem',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <span>{group.label}</span>
                  {isCollapsed && !hasActiveRoute ? (
                    <ChevronRight size={13} aria-hidden="true" />
                  ) : (
                    <ChevronDown size={13} aria-hidden="true" />
                  )}
                </button>
                {!isCollapsed || hasActiveRoute
                  ? groupItems.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          className="nav-btn"
                          aria-current={route === item.id ? 'page' : undefined}
                          onClick={() => navigate(item.id)}
                        >
                          <Icon size={18} aria-hidden="true" />
                          <span>{item.label}</span>
                        </button>
                      );
                    })
                  : null}
              </div>
            );
          })}
        </nav>

        <div
          className="field-hint"
          style={{
            marginTop: 'auto',
            paddingTop: '0.75rem',
            borderTop: '1px solid var(--border)',
            fontSize: '0.72rem',
          }}
        >
          {APP_INFO.name} v{APP_INFO.version} • Local-first
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="mobile-header">
        <button type="button" className="brand" onClick={() => navigate('today')}>
          <img src="./icon.svg" alt="" className="brand-mark" />
          <span>
            <span className="brand-title">Daily Path</span>
          </span>
        </button>
        <div className="row" style={{ gap: '0.35rem' }}>
          {showXpAndLevels ? (
            <span
              className="pill pill-accent mobile-header-xp"
              style={{ whiteSpace: 'nowrap' }}
              aria-label={`${levelSummary.rankTitle}, Level ${levelSummary.level}, ${levelSummary.totalXp} XP`}
            >
              <Compass size={14} aria-hidden="true" />
              <span>{levelSummary.rankTitle} • Lv {levelSummary.level}</span>
            </span>
          ) : null}
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={onOpenVoice}
            aria-label="Open Rose AI Assistant"
          >
            <Sparkles size={15} aria-hidden="true" />
            <span>Rose</span>
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setMoreOpen(true)}
            aria-label="Open all sections menu"
          >
            <Menu size={19} aria-hidden="true" />
            <span>Menu</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main id="main-content" className="main-area" tabIndex={-1}>
        {!isOnline ? (
          <div className="status-banner card-warm" role="status">
            <div className="row">
              <WifiOff size={18} aria-hidden="true" />
              <span>
                <strong>Offline mode active.</strong> Quests, manuals, memories, and saved guidance
                stay available locally. Remote AI, weather, and external links return when online.
              </span>
            </div>
          </div>
        ) : null}
        {children}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="mobile-nav" aria-label="Quick navigation">
        {MOBILE_PRIMARY.map((id) => {
          const item = NAV_ITEMS.find((entry) => entry.id === id)!;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              className="mobile-nav-btn"
              aria-current={route === item.id ? 'page' : undefined}
              onClick={() => navigate(item.id)}
            >
              <Icon size={20} aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          className="mobile-nav-btn"
          aria-current={!MOBILE_PRIMARY.includes(route) ? 'page' : undefined}
          onClick={() => setMoreOpen(true)}
        >
          <Menu size={20} aria-hidden="true" />
          <span>More</span>
        </button>
      </nav>

      {/* Mobile "More" Drawer */}
      {moreOpen ? (
        <div
          className="drawer-backdrop"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget) setMoreOpen(false);
          }}
        >
          <div className="drawer-sheet" role="dialog" aria-modal="true" aria-label="All sections">
            <div className="row-between">
              <h2>All sections</h2>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setMoreOpen(false)}
                aria-label="Close sections menu"
              >
                <X size={18} aria-hidden="true" />
                <span>Close</span>
              </button>
            </div>
            <div className="drawer-grid">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className="drawer-item"
                    aria-current={route === item.id ? 'page' : undefined}
                    onClick={() => navigate(item.id)}
                  >
                    <Icon size={18} aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
