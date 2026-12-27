import React, { useState } from 'react';
import { Sparkles, X, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext.js';
import type { TrackFilter } from '../types/index.js';
import { Button } from './Ui.js';

export const OnboardingBanner: React.FC = () => {
  const { state, updatePreferences, setSettingsOpen } = useApp();
  const navigate = useNavigate();
  const [selected, setSelected] = useState<TrackFilter>(
    state?.preferences.activeTrack ?? 'ALL'
  );

  if (!state || state.preferences.onboardingDismissed) return null;

  const finish = async (goPlan = false) => {
    await updatePreferences({ activeTrack: selected, onboardingDismissed: true });
    if (goPlan) navigate('/study-plan');
  };

  return (
    <div className="relative overflow-hidden rounded-2xl border border-cissp/20 bg-gradient-to-br from-slate-900 via-[#152847] to-[#0f3d3e] p-6 text-white shadow-lg">
      <button
        type="button"
        onClick={() => void finish(false)}
        className="absolute right-4 top-4 cursor-pointer rounded-lg p-1 text-white/60 hover:bg-white/10 hover:text-white"
        aria-label="Dismiss welcome banner"
      >
        <X className="h-4 w-4" />
      </button>

      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-blue-200">
            <Sparkles className="h-3 w-3" /> Welcome to AegisPath
          </div>
          <h2 className="mt-3 font-display text-2xl font-bold tracking-tight">
            Master CISSP &amp; CISM with an Executive AI Mentor
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-200/90">
            Aligned to the <strong>April 2024 CISSP CAT</strong> outline (8 domains) and the{' '}
            <strong>November 3, 2026 CISM ECO</strong> (4 domains). Works immediately offline with
            our built-in study engine—or plug in Gemini, OpenAI/Ollama, or Claude in AI Settings.
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            {(
              [
                ['ALL', 'Both CISSP & CISM'],
                ['CISSP', 'CISSP Track (ISC2)'],
                ['CISM', 'CISM Track (ISACA)'],
              ] as const
            ).map(([track, label]) => (
              <button
                key={track}
                type="button"
                onClick={() => setSelected(track)}
                className={`cursor-pointer rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition ${
                  selected === track
                    ? 'border-white bg-white text-slate-900'
                    : 'border-white/25 bg-white/5 text-white hover:bg-white/15'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex shrink-0 flex-col gap-2 sm:flex-row lg:flex-col">
          <Button
            variant="cissp"
            onClick={() => void finish(true)}
            className="bg-white text-slate-900 hover:bg-slate-100"
          >
            Build AI Study Plan <ArrowRight className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            onClick={() => setSettingsOpen(true)}
            className="border-white/20 text-white hover:bg-white/10 hover:text-white"
          >
            Connect Live AI Key
          </Button>
        </div>
      </div>
    </div>
  );
};
