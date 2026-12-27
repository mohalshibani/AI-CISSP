import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { loadAiConfig, saveAiConfig } from '../lib/aiSettings.js';
import type {
  AiClientConfig,
  AppBootstrapState,
  ChatMessage,
  DashboardSummary,
  Flashcard,
  FlashcardProgress,
  Question,
  ScenarioEvaluation,
  Sm2Rating,
  StudyPlan,
  TutorPersona,
  UserPreferences,
} from '../types/index.js';

export interface TutorContextPayload {
  label: string;
  body?: string;
  suggestedPrompt?: string;
  persona?: TutorPersona;
}

interface ToastItem {
  id: string;
  message: string;
  tone: 'info' | 'success' | 'error';
}

interface AppContextValue {
  loading: boolean;
  error: string | null;
  state: AppBootstrapState | null;
  aiConfig: AiClientConfig;
  settingsOpen: boolean;
  setSettingsOpen: (open: boolean) => void;
  tutorDrawerOpen: boolean;
  tutorContext: TutorContextPayload | null;
  openTutorDrawer: (ctx?: TutorContextPayload) => void;
  closeTutorDrawer: () => void;
  updateAiConfig: (cfg: AiClientConfig) => Promise<void>;
  refreshState: () => Promise<void>;
  updatePreferences: (patch: Partial<UserPreferences>) => Promise<void>;
  toggleLesson: (lessonId: string, completed: boolean) => Promise<void>;
  toggleBookmark: (questionId: string, bookmarked: boolean) => Promise<void>;
  setDashboard: (dash: DashboardSummary) => void;
  setCustomQuestions: (qs: Question[]) => void;
  setCustomFlashcards: (cs: Flashcard[]) => void;
  reviewFlashcard: (cardId: string, rating: Sm2Rating) => Promise<FlashcardProgress>;
  setStudyPlan: (plan: StudyPlan | null) => void;
  setScenarioEvaluations: (evals: ScenarioEvaluation[]) => void;
  appendChatMessages: (msgs: ChatMessage[]) => void;
  clearChatHistory: () => Promise<void>;
  toast: (message: string, tone?: ToastItem['tone']) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [state, setState] = useState<AppBootstrapState | null>(null);
  const [aiConfig, setAiConfig] = useState<AiClientConfig>(() => loadAiConfig());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [tutorDrawerOpen, setTutorDrawerOpen] = useState(false);
  const [tutorContext, setTutorContext] = useState<TutorContextPayload | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const toast = useCallback((message: string, tone: ToastItem['tone'] = 'info') => {
    const id = `t_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3400);
  }, []);

  const applyTheme = useCallback((theme: 'light' | 'dark') => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, []);

  const refreshState = useCallback(
    async (cfgOverride?: AiClientConfig) => {
      try {
        setError(null);
        const data = await api.getState(cfgOverride ?? aiConfig);
        setState(data);
        applyTheme(data.preferences.theme);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to reach AegisPath API server.');
      } finally {
        setLoading(false);
      }
    },
    [aiConfig, applyTheme]
  );

  useEffect(() => {
    void refreshState();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateAiConfig = useCallback(
    async (cfg: AiClientConfig) => {
      saveAiConfig(cfg);
      setAiConfig(cfg);
      await refreshState(cfg);
    },
    [refreshState]
  );

  const updatePreferences = useCallback(
    async (patch: Partial<UserPreferences>) => {
      if (patch.theme) applyTheme(patch.theme);
      setState((prev) =>
        prev ? { ...prev, preferences: { ...prev.preferences, ...patch } } : prev
      );
      try {
        const res = await api.updatePreferences(patch);
        setState((prev) => (prev ? { ...prev, preferences: res.preferences } : prev));
      } catch (err) {
        toast(err instanceof Error ? err.message : 'Failed to save preference.', 'error');
      }
    },
    [applyTheme, toast]
  );

  const toggleLesson = useCallback(
    async (lessonId: string, completed: boolean) => {
      const res = await api.toggleLesson(lessonId, completed);
      setState((prev) =>
        prev
          ? {
              ...prev,
              completedLessonIds: res.completedLessonIds,
              dashboard: res.dashboard,
            }
          : prev
      );
      toast(completed ? 'Lesson marked complete (+40 XP)' : 'Lesson marked incomplete', 'success');
    },
    [toast]
  );

  const toggleBookmark = useCallback(async (questionId: string, bookmarked: boolean) => {
    const res = await api.toggleBookmark(questionId, bookmarked);
    setState((prev) =>
      prev ? { ...prev, bookmarkedQuestionIds: res.bookmarkedQuestionIds } : prev
    );
  }, []);

  const reviewFlashcard = useCallback(async (cardId: string, rating: Sm2Rating) => {
    const res = await api.reviewFlashcard(cardId, rating);
    setState((prev) =>
      prev
        ? {
            ...prev,
            flashcardProgress: {
              ...prev.flashcardProgress,
              [cardId]: res.progress,
            },
            dashboard: res.dashboard,
          }
        : prev
    );
    return res.progress;
  }, []);

  const openTutorDrawer = useCallback((ctx?: TutorContextPayload) => {
    setTutorContext(ctx ?? null);
    setTutorDrawerOpen(true);
  }, []);

  const closeTutorDrawer = useCallback(() => {
    setTutorDrawerOpen(false);
  }, []);

  const setDashboard = useCallback((dashboard: DashboardSummary) => {
    setState((prev) => (prev ? { ...prev, dashboard } : prev));
  }, []);

  const setCustomQuestions = useCallback((customQuestions: Question[]) => {
    setState((prev) => (prev ? { ...prev, customQuestions } : prev));
  }, []);

  const setCustomFlashcards = useCallback((customFlashcards: Flashcard[]) => {
    setState((prev) => (prev ? { ...prev, customFlashcards } : prev));
  }, []);

  const setStudyPlan = useCallback((studyPlan: StudyPlan | null) => {
    setState((prev) => (prev ? { ...prev, studyPlan } : prev));
  }, []);

  const setScenarioEvaluations = useCallback((scenarioEvaluations: ScenarioEvaluation[]) => {
    setState((prev) => (prev ? { ...prev, scenarioEvaluations } : prev));
  }, []);

  const appendChatMessages = useCallback((msgs: ChatMessage[]) => {
    setState((prev) =>
      prev ? { ...prev, chatMessages: [...prev.chatMessages, ...msgs] } : prev
    );
  }, []);

  const clearChatHistory = useCallback(async () => {
    await api.clearChat();
    setState((prev) => (prev ? { ...prev, chatMessages: [] } : prev));
    toast('Conversation cleared', 'info');
  }, [toast]);

  return (
    <AppContext.Provider
      value={{
        loading,
        error,
        state,
        aiConfig,
        settingsOpen,
        setSettingsOpen,
        tutorDrawerOpen,
        tutorContext,
        openTutorDrawer,
        closeTutorDrawer,
        updateAiConfig,
        refreshState,
        updatePreferences,
        toggleLesson,
        toggleBookmark,
        setDashboard,
        setCustomQuestions,
        setCustomFlashcards,
        reviewFlashcard,
        setStudyPlan,
        setScenarioEvaluations,
        appendChatMessages,
        clearChatHistory,
        toast,
      }}
    >
      {children}
      {/* Subtle Toast Stack */}
      <div className="pointer-events-none fixed bottom-4 right-4 z-[90] flex flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto rounded-lg border px-4 py-2.5 text-sm font-medium shadow-lg transition-all ${
              t.tone === 'success'
                ? 'border-emerald-500/30 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/90 dark:text-emerald-200'
                : t.tone === 'error'
                  ? 'border-rose-500/30 bg-rose-50 text-rose-900 dark:bg-rose-950/90 dark:text-rose-200'
                  : 'border-border bg-surface text-ink'
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
