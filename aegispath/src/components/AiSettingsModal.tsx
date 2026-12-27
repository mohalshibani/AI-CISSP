import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  Download,
  Loader2,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext.js';
import { DEFAULT_MODELS } from '../lib/aiSettings.js';
import { api } from '../lib/api.js';
import type { AiClientConfig, AiProvider } from '../types/index.js';
import { Button } from './Ui.js';

const PROVIDERS: {
  id: AiProvider;
  name: string;
  desc: string;
  keyHint?: string;
}[] = [
  {
    id: 'builtin',
    name: 'Built-in Local Study Engine',
    desc: 'Zero setup, works offline immediately using retrieval over AegisPath’s curated CISSP & CISM curriculum.',
  },
  {
    id: 'gemini',
    name: 'Google Gemini',
    desc: 'Fast, accurate tutoring & dynamic question generation via Gemini API.',
    keyHint: 'Get a key from Google AI Studio (aistudio.google.com).',
  },
  {
    id: 'openai',
    name: 'OpenAI / Compatible (or Ollama)',
    desc: 'Works with OpenAI, OpenRouter, Azure, LM Studio, or local Ollama (http://localhost:11434/v1).',
    keyHint: 'Leave API key blank when pointing at local Ollama.',
  },
  {
    id: 'anthropic',
    name: 'Anthropic Claude',
    desc: 'Strong nuanced reasoning for executive CISO cases & distractor breakdowns.',
    keyHint: 'Enter your Anthropic Console API key.',
  },
];

export const AiSettingsModal: React.FC = () => {
  const { settingsOpen, setSettingsOpen, aiConfig, updateAiConfig, state, refreshState, toast } =
    useApp();

  const [draft, setDraft] = useState<AiClientConfig>(aiConfig);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (settingsOpen) {
      setDraft(aiConfig);
      setTestResult(null);
      setConfirmReset(false);
    }
  }, [settingsOpen, aiConfig]);

  if (!settingsOpen) return null;

  const handleProviderPick = (provider: AiProvider) => {
    setDraft((prev) => ({
      provider,
      apiKey: prev.provider === provider ? prev.apiKey : '',
      model: DEFAULT_MODELS[provider],
      baseUrl: provider === 'openai' ? prev.baseUrl || 'https://api.openai.com/v1' : '',
    }));
    setTestResult(null);
  };

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await api.testAiConnection(draft);
      setTestResult({ ok: res.ok, message: res.message });
    } catch (err) {
      setTestResult({
        ok: false,
        message: err instanceof Error ? err.message : 'Connection test failed.',
      });
    } finally {
      setTesting(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateAiConfig(draft);
      toast('AI provider settings saved.', 'success');
      setSettingsOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      await api.importData(parsed);
      await refreshState();
      toast('Progress backup imported successfully.', 'success');
    } catch {
      toast('Invalid JSON backup file.', 'error');
    }
    e.target.value = '';
  };

  const handleReset = async () => {
    await api.resetData();
    await refreshState();
    setConfirmReset(false);
    toast('All local progress has been reset.', 'info');
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs">
      <div className="card-elevated relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl p-6">
        <button
          type="button"
          onClick={() => setSettingsOpen(false)}
          className="absolute right-4 top-4 cursor-pointer rounded-lg p-1.5 text-ink-muted hover:bg-surface-muted hover:text-ink"
          aria-label="Close settings"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cissp-soft text-cissp">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-ink">
              AI Provider &amp; Data Settings
            </h2>
            <p className="text-xs text-ink-muted">
              Active backend status: <strong className="text-ink">{state?.aiStatus.label}</strong>
            </p>
          </div>
        </div>

        {/* Provider grid */}
        <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
          {PROVIDERS.map((p) => {
            const active = draft.provider === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => handleProviderPick(p.id)}
                className={`cursor-pointer rounded-xl border p-3.5 text-left transition-all ${
                  active
                    ? 'border-cissp bg-cissp-soft/60 ring-1 ring-cissp/40'
                    : 'border-border bg-surface hover:bg-surface-muted'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-ink">{p.name}</span>
                  {active && <CheckCircle2 className="h-4 w-4 shrink-0 text-cissp" />}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-ink-secondary">{p.desc}</p>
              </button>
            );
          })}
        </div>

        {draft.provider !== 'builtin' && (
          <div className="mt-4 space-y-3 rounded-xl border border-border bg-surface-muted/60 p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-ink">Model ID</label>
                <input
                  value={draft.model ?? ''}
                  onChange={(e) => setDraft((d) => ({ ...d, model: e.target.value }))}
                  placeholder={DEFAULT_MODELS[draft.provider]}
                  className="w-full rounded-lg border border-border bg-surface px-3 py-2 font-mono text-xs text-ink outline-none focus:border-cissp"
                />
              </div>
              {draft.provider === 'openai' && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-ink">
                    Base URL (OpenAI / Ollama / OpenRouter)
                  </label>
                  <input
                    value={draft.baseUrl ?? ''}
                    onChange={(e) => setDraft((d) => ({ ...d, baseUrl: e.target.value }))}
                    placeholder="https://api.openai.com/v1"
                    className="w-full rounded-lg border border-border bg-surface px-3 py-2 font-mono text-xs text-ink outline-none focus:border-cissp"
                  />
                </div>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-ink">API Key (BYO Key)</label>
              <input
                type="password"
                value={draft.apiKey ?? ''}
                onChange={(e) => setDraft((d) => ({ ...d, apiKey: e.target.value }))}
                placeholder="Stored locally in your browser (or configure server .env)"
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 font-mono text-xs text-ink outline-none focus:border-cissp"
              />
              <p className="mt-1.5 flex items-start gap-1.5 text-[11px] text-ink-muted">
                <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                <span>
                  {PROVIDERS.find((p) => p.id === draft.provider)?.keyHint} Browser-entered keys stay in
                  your local storage and are sent to the local AegisPath proxy header per request—for
                  team deployments, set keys inside server <code className="font-mono">.env</code>.
                </span>
              </p>
            </div>
          </div>
        )}

        {state?.aiStatus.serverConfigured && (
          <div className="mt-3 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-800 dark:text-emerald-300">
            Server <code className="font-mono">.env</code> already has{' '}
            <strong>{state.aiStatus.serverProvider}</strong> configured ({state.aiStatus.serverModel}
            ). Leaving BYO key blank will use the server key automatically.
          </div>
        )}

        {/* Test Connection */}
        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <Button variant="secondary" size="sm" onClick={handleTest} disabled={testing}>
            {testing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            Test Connection
          </Button>
          {testResult && (
            <div
              className={`flex items-center gap-1.5 text-xs font-medium ${
                testResult.ok
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {testResult.ok ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0" />
              )}
              <span>{testResult.message}</span>
            </div>
          )}
        </div>

        <div className="mt-5 flex items-center justify-end gap-2 border-t border-border pt-4">
          <Button variant="ghost" onClick={() => setSettingsOpen(false)}>
            Cancel
          </Button>
          <Button variant="cissp" onClick={handleSave} disabled={saving}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Save Provider
          </Button>
        </div>

        {/* Data Backup & Reset */}
        <div className="mt-6 border-t border-border pt-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
            Study Progress &amp; Backup (SQLite)
          </h3>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <a
              href="/api/data/export"
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface-muted"
            >
              <Download className="h-3.5 w-3.5" /> Export JSON
            </a>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface-muted">
              <Upload className="h-3.5 w-3.5" /> Import JSON
              <input type="file" accept=".json,application/json" className="hidden" onChange={handleImportFile} />
            </label>
            {!confirmReset ? (
              <Button variant="ghost" size="sm" onClick={() => setConfirmReset(true)}>
                <RotateCcw className="h-3.5 w-3.5" /> Reset Progress
              </Button>
            ) : (
              <div className="flex items-center gap-1.5">
                <Button variant="danger" size="sm" onClick={handleReset}>
                  Confirm Erase All
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setConfirmReset(false)}>
                  Cancel
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
