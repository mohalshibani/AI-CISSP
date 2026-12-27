import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  ArrowLeftRight,
  BookOpen,
  Bot,
  CalendarCheck,
  ClipboardCheck,
  Flame,
  FlaskConical,
  Layers,
  LayoutDashboard,
  Menu,
  Moon,
  Settings,
  Shield,
  Sun,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext.js';
import type { TrackFilter } from '../types/index.js';
import { cn } from '../lib/utils.js';
import { AiModePill } from './Ui.js';
import { AiSettingsModal } from './AiSettingsModal.js';
import { AiTutorDrawer } from './AiTutorDrawer.js';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/learn', label: 'Curriculum', icon: BookOpen },
  { to: '/crosswalk', label: 'CISSP ↔ CISM', icon: ArrowLeftRight },
  { to: '/practice', label: 'Exam Simulator', icon: ClipboardCheck },
  { to: '/flashcards', label: 'Flashcards', icon: Layers },
  { to: '/labs', label: 'Interactive Labs', icon: FlaskConical },
  { to: '/tutor', label: 'AI Mentor', icon: Bot },
  { to: '/study-plan', label: 'Study Plan', icon: CalendarCheck },
];

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { state, updatePreferences, setSettingsOpen, openTutorDrawer } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  if (!state) return null;

  const { preferences, dashboard, aiStatus } = state;

  const handleTrack = (track: TrackFilter) => {
    void updatePreferences({ activeTrack: track });
  };

  const toggleTheme = () => {
    void updatePreferences({ theme: preferences.theme === 'dark' ? 'light' : 'dark' });
  };

  const sidebarContent = (
    <div className="flex h-full flex-col">
      {/* Brand */}
      <div className="flex h-16 items-center justify-between border-b border-border px-5">
        <NavLink
          to="/"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-2.5"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cissp to-cism text-white shadow-sm">
            <Shield className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <span className="font-display text-base font-extrabold tracking-tight text-ink">
              AegisPath
            </span>
            <p className="text-[10px] font-medium tracking-wide text-ink-muted">
              CISSP &amp; CISM AI
            </p>
          </div>
        </NavLink>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="cursor-pointer rounded-lg p-1 text-ink-muted hover:bg-surface-muted lg:hidden"
          aria-label="Close menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
          Study Workspace
        </p>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.to === '/'
              ? location.pathname === '/'
              : location.pathname.startsWith(item.to);
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={cn(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all',
                isActive
                  ? 'bg-cissp-soft text-cissp shadow-xs'
                  : 'text-ink-secondary hover:bg-surface-muted hover:text-ink'
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="flex-1">{item.label}</span>
              {item.to === '/flashcards' && dashboard.totalFlashcardsDue > 0 && (
                <span className="rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-amber-700 dark:text-amber-300">
                  {dashboard.totalFlashcardsDue}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Footer mini stats + settings */}
      <div className="space-y-3 border-t border-border p-4">
        <div className="rounded-xl bg-surface-muted/80 p-3">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1 font-medium text-ink-secondary">
              <Flame className="h-3.5 w-3.5 text-amber-500" /> Streak
            </span>
            <span className="font-semibold tabular-nums text-ink">
              {dashboard.studyStreakDays} {dashboard.studyStreakDays === 1 ? 'day' : 'days'}
            </span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-border">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cissp to-cism transition-all"
              style={{
                width: `${Math.min(100, Math.round((dashboard.todayMinutes / preferences.dailyGoalMinutes) * 100))}%`,
              }}
            />
          </div>
          <p className="mt-1.5 text-[11px] text-ink-muted tabular-nums">
            {dashboard.todayMinutes} / {preferences.dailyGoalMinutes} min today · {dashboard.xpPoints} XP
          </p>
        </div>

        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl border border-border bg-surface px-3 py-2 text-xs font-medium text-ink-secondary transition hover:bg-surface-muted hover:text-ink"
        >
          <Settings className="h-4 w-4" />
          <span>AI Provider &amp; Backup</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas text-ink">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-border bg-surface lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full w-64 border-r border-border bg-surface shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-h-screen flex-col lg:pl-64">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-border bg-surface/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="cursor-pointer rounded-lg p-2 text-ink-secondary hover:bg-surface-muted lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Track Switcher */}
            <div className="flex items-center rounded-xl border border-border bg-surface-muted p-0.5">
              {(['ALL', 'CISSP', 'CISM'] as TrackFilter[]).map((track) => (
                <button
                  key={track}
                  type="button"
                  onClick={() => handleTrack(track)}
                  className={cn(
                    'cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold transition-all sm:px-3',
                    preferences.activeTrack === track
                      ? track === 'CISSP'
                        ? 'bg-cissp text-white shadow-xs'
                        : track === 'CISM'
                          ? 'bg-cism text-white shadow-xs'
                          : 'bg-surface text-ink shadow-xs'
                      : 'text-ink-muted hover:text-ink'
                  )}
                >
                  {track === 'ALL' ? 'Both' : track}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden sm:block">
              <AiModePill status={aiStatus} onClick={() => setSettingsOpen(true)} />
            </div>
            <div className="sm:hidden">
              <AiModePill status={aiStatus} compact onClick={() => setSettingsOpen(true)} />
            </div>

            <button
              type="button"
              onClick={() =>
                openTutorDrawer({
                  label: 'Quick CISSP / CISM Coach',
                  suggestedPrompt: '',
                })
              }
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-cissp-soft px-3 py-1.5 text-xs font-semibold text-cissp transition hover:opacity-90"
              title="Open contextual AI Tutor"
            >
              <Bot className="h-4 w-4" />
              <span className="hidden md:inline">Ask AI</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className="cursor-pointer rounded-xl border border-border bg-surface p-2 text-ink-secondary transition hover:bg-surface-muted hover:text-ink"
              aria-label="Toggle color theme"
            >
              {preferences.theme === 'dark' ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>

      <AiSettingsModal />
      <AiTutorDrawer />
    </div>
  );
};
