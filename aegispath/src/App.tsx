import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AlertCircle, Loader2, Shield } from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext.js';
import { Layout } from './components/Layout.js';
import { DashboardPage } from './pages/DashboardPage.js';
import { LearnPage } from './pages/LearnPage.js';
import { DomainDetailPage } from './pages/DomainDetailPage.js';
import { CrosswalkPage } from './pages/CrosswalkPage.js';
import { PracticePage } from './pages/PracticePage.js';
import { FlashcardsPage } from './pages/FlashcardsPage.js';
import { LabsPage } from './pages/LabsPage.js';
import { TutorPage } from './pages/TutorPage.js';
import { StudyPlanPage } from './pages/StudyPlanPage.js';

const AppRoutes: React.FC = () => {
  const { loading, error, refreshState } = useApp();

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 text-ink">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-cissp to-cism text-white shadow-md">
          <Shield className="h-6 w-6" />
        </div>
        <div className="mt-4 flex items-center gap-2 text-sm font-medium text-ink-secondary">
          <Loader2 className="h-4 w-4 animate-spin text-cissp" />
          Loading AegisPath workspace…
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 text-center text-ink">
        <AlertCircle className="h-10 w-10 text-rose-500" />
        <h1 className="mt-3 font-display text-lg font-bold">Could not connect to AegisPath API</h1>
        <p className="mt-1 max-w-md text-sm text-ink-secondary">{error}</p>
        <p className="mt-2 text-xs text-ink-muted">
          Make sure the backend server is running (<code className="font-mono">npm run dev</code> or{' '}
          <code className="font-mono">npm start</code>).
        </p>
        <button
          type="button"
          onClick={() => void refreshState()}
          className="mt-5 cursor-pointer rounded-xl bg-cissp px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          Retry Connection
        </button>
      </div>
    );
  }

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/learn" element={<LearnPage />} />
        <Route path="/learn/:cert/:domainId" element={<DomainDetailPage />} />
        <Route path="/crosswalk" element={<CrosswalkPage />} />
        <Route path="/practice" element={<PracticePage />} />
        <Route path="/flashcards" element={<FlashcardsPage />} />
        <Route path="/labs" element={<LabsPage />} />
        <Route path="/tutor" element={<TutorPage />} />
        <Route path="/study-plan" element={<StudyPlanPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
};

export function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <AppRoutes />
      </AppProvider>
    </BrowserRouter>
  );
}

export default App;
