import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  Plus,
  RotateCw,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import { ALL_DOMAINS, BUILTIN_FLASHCARDS, getDomainById } from '../data/index.js';
import { formatIntervalPreview, isCardDue, isCardMastered } from '../lib/sm2.js';
import { api } from '../lib/api.js';
import { useApp } from '../context/AppContext.js';
import type { CertTrack, Sm2Rating, TrackFilter } from '../types/index.js';
import { Button, Card, CertBadge, SectionHeader } from '../components/Ui.js';

export const FlashcardsPage: React.FC = () => {
  const {
    state,
    aiConfig,
    reviewFlashcard,
    setCustomFlashcards,
    setDashboard,
    toast,
  } = useApp();

  const [trackFilter, setTrackFilter] = useState<TrackFilter>('ALL');
  const [dueOnly, setDueOnly] = useState(true);
  const [flipped, setFlipped] = useState(false);
  const [index, setIndex] = useState(0);
  const [showAdd, setShowAdd] = useState(false);
  const [showAiGen, setShowAiGen] = useState(false);

  // Manual create state
  const [newCert, setNewCert] = useState<CertTrack>('CISSP');
  const [newDomain, setNewDomain] = useState('cissp-d1');
  const [newDeck, setNewDeck] = useState('Custom Notes');
  const [newFront, setNewFront] = useState('');
  const [newBack, setNewBack] = useState('');
  const [newMnemonic, setNewMnemonic] = useState('');

  // AI card gen state
  const [aiCert, setAiCert] = useState<CertTrack>('CISM');
  const [aiDomain, setAiDomain] = useState('cism-d3');
  const [aiTopic, setAiTopic] = useState('');
  const [aiCount, setAiCount] = useState(4);
  const [generating, setGenerating] = useState(false);

  const allCards = useMemo(() => {
    if (!state) return BUILTIN_FLASHCARDS;
    return [...state.customFlashcards, ...BUILTIN_FLASHCARDS];
  }, [state]);

  const deckCards = useMemo(() => {
    if (!state) return [];
    return allCards.filter((c) => {
      if (trackFilter !== 'ALL' && c.cert !== trackFilter) return false;
      if (dueOnly && !isCardDue(state.flashcardProgress[c.id])) return false;
      return true;
    });
  }, [allCards, state, trackFilter, dueOnly]);

  const safeIndex = deckCards.length > 0 ? index % deckCards.length : 0;
  const activeCard = deckCards[safeIndex];

  const handleRate = async (rating: Sm2Rating) => {
    if (!activeCard) return;
    setFlipped(false);
    await reviewFlashcard(activeCard.id, rating);
    if (!dueOnly) {
      setIndex((i) => i + 1);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (!activeCard) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (flipped && ['1', '2', '3', '4'].includes(e.key)) {
        void handleRate(Number(e.key) as Sm2Rating);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!state) return null;

  const masteredCount = allCards.filter((c) =>
    isCardMastered(state.flashcardProgress[c.id])
  ).length;
  const dueCount = allCards.filter((c) =>
    isCardDue(state.flashcardProgress[c.id])
  ).length;

  const handleCreateCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.createFlashcard({
        cert: newCert,
        domainId: newDomain,
        deck: newDeck.trim() || 'Custom Notes',
        front: newFront.trim(),
        back: newBack.trim(),
        mnemonic: newMnemonic.trim() || undefined,
      });
      setCustomFlashcards(res.customFlashcards);
      setDashboard(res.dashboard);
      setNewFront('');
      setNewBack('');
      setNewMnemonic('');
      setShowAdd(false);
      toast('Flashcard added to SM-2 deck!', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to create card.', 'error');
    }
  };

  const handleAiGen = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    try {
      const res = await api.aiGenerateFlashcards(
        {
          cert: aiCert,
          domainId: aiDomain,
          topic: aiTopic.trim() || undefined,
          count: aiCount,
        },
        aiConfig
      );
      setCustomFlashcards(res.customFlashcards);
      setDashboard(res.dashboard);
      setShowAiGen(false);
      toast(`Added ${res.cards.length} AI flashcards to your deck!`, 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'AI generation failed.', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleDeleteCustom = async (cardId: string) => {
    const res = await api.deleteFlashcard(cardId);
    setCustomFlashcards(res.customFlashcards);
    setDashboard(res.dashboard);
    toast('Custom card deleted.', 'info');
  };

  const domainInfo = activeCard ? getDomainById(activeCard.domainId) : undefined;
  const activeProg = activeCard ? state.flashcardProgress[activeCard.id] : undefined;

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Spaced-Repetition Flashcards (SM-2)"
        subtitle="Real SuperMemo-2 scheduling locks in formulas, security models, acronyms, and governance rules. Press Space to flip, 1–4 to rate."
        action={
          <>
            <Button variant="secondary" size="sm" onClick={() => setShowAdd((v) => !v)}>
              <Plus className="h-4 w-4" /> Custom Card
            </Button>
            <Button variant="cissp" size="sm" onClick={() => setShowAiGen((v) => !v)}>
              <Wand2 className="h-4 w-4" /> AI Generate Deck
            </Button>
          </>
        }
      />

      {/* AI Generator Panel */}
      {showAiGen && (
        <Card className="border-cissp/30 bg-cissp-soft/30">
          <h3 className="flex items-center gap-2 font-display text-sm font-bold text-ink">
            <Sparkles className="h-4 w-4 text-cissp" /> Generate AI Flashcards
          </h3>
          <form onSubmit={(e) => void handleAiGen(e)} className="mt-3 grid gap-3 sm:grid-cols-5">
            <select
              value={aiCert}
              onChange={(e) => {
                const c = e.target.value as CertTrack;
                setAiCert(c);
                setAiDomain(c === 'CISSP' ? 'cissp-d1' : 'cism-d3');
              }}
              className="rounded-xl border border-border bg-surface px-3 py-2 text-xs text-ink"
            >
              <option value="CISSP">CISSP</option>
              <option value="CISM">CISM</option>
            </select>
            <select
              value={aiDomain}
              onChange={(e) => setAiDomain(e.target.value)}
              className="rounded-xl border border-border bg-surface px-3 py-2 text-xs text-ink"
            >
              {ALL_DOMAINS.filter((d) => d.cert === aiCert).map((d) => (
                <option key={d.id} value={d.id}>
                  {d.code}: {d.shortTitle}
                </option>
              ))}
            </select>
            <input
              value={aiTopic}
              onChange={(e) => setAiTopic(e.target.value)}
              placeholder="Topic focus (optional)"
              className="rounded-xl border border-border bg-surface px-3 py-2 text-xs text-ink"
            />
            <select
              value={aiCount}
              onChange={(e) => setAiCount(Number(e.target.value))}
              className="rounded-xl border border-border bg-surface px-3 py-2 text-xs text-ink"
            >
              {[3, 4, 6, 8].map((n) => (
                <option key={n} value={n}>
                  {n} cards
                </option>
              ))}
            </select>
            <Button type="submit" variant="cissp" size="sm" disabled={generating}>
              {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Generate'}
            </Button>
          </form>
        </Card>
      )}

      {/* Custom Create Panel */}
      {showAdd && (
        <Card>
          <h3 className="font-display text-sm font-bold text-ink">Create Custom Flashcard</h3>
          <form onSubmit={(e) => void handleCreateCustom(e)} className="mt-3 space-y-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <select
                value={newCert}
                onChange={(e) => {
                  const c = e.target.value as CertTrack;
                  setNewCert(c);
                  setNewDomain(c === 'CISSP' ? 'cissp-d1' : 'cism-d1');
                }}
                className="rounded-xl border border-border bg-surface px-3 py-2 text-xs text-ink"
              >
                <option value="CISSP">CISSP</option>
                <option value="CISM">CISM</option>
              </select>
              <select
                value={newDomain}
                onChange={(e) => setNewDomain(e.target.value)}
                className="rounded-xl border border-border bg-surface px-3 py-2 text-xs text-ink"
              >
                {ALL_DOMAINS.filter((d) => d.cert === newCert).map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.code}: {d.shortTitle}
                  </option>
                ))}
              </select>
              <input
                value={newDeck}
                onChange={(e) => setNewDeck(e.target.value)}
                placeholder="Deck name"
                className="rounded-xl border border-border bg-surface px-3 py-2 text-xs text-ink"
              />
            </div>
            <input
              required
              value={newFront}
              onChange={(e) => setNewFront(e.target.value)}
              placeholder="Front prompt / question"
              className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-ink"
            />
            <textarea
              required
              rows={2}
              value={newBack}
              onChange={(e) => setNewBack(e.target.value)}
              placeholder="Back answer / concise explanation"
              className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-ink"
            />
            <input
              value={newMnemonic}
              onChange={(e) => setNewMnemonic(e.target.value)}
              placeholder="Optional memory hook / mnemonic"
              className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-xs text-ink"
            />
            <div className="flex justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => setShowAdd(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm">
                Save Card
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Filter & Stats Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-border bg-surface p-1">
            {(['ALL', 'CISSP', 'CISM'] as TrackFilter[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setTrackFilter(t);
                  setIndex(0);
                  setFlipped(false);
                }}
                className={`cursor-pointer rounded-lg px-3 py-1 text-xs font-semibold transition ${
                  trackFilter === t ? 'bg-ink text-canvas' : 'text-ink-muted hover:text-ink'
                }`}
              >
                {t === 'ALL' ? 'All Cards' : t}
              </button>
            ))}
          </div>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-border bg-surface px-3 py-1.5 text-xs font-medium text-ink-secondary">
            <input
              type="checkbox"
              checked={dueOnly}
              onChange={(e) => {
                setDueOnly(e.target.checked);
                setIndex(0);
                setFlipped(false);
              }}
              className="accent-cissp"
            />
            Due only ({dueCount})
          </label>
        </div>

        <div className="flex items-center gap-3 text-xs text-ink-muted tabular-nums">
          <span>
            Total: <strong className="text-ink">{allCards.length}</strong>
          </span>
          <span>
            Due: <strong className="text-amber-600 dark:text-amber-400">{dueCount}</strong>
          </span>
          <span>
            Mastered: <strong className="text-emerald-600 dark:text-emerald-400">{masteredCount}</strong>
          </span>
        </div>
      </div>

      {/* 3D Flip Card Stage */}
      {activeCard ? (
        <div className="mx-auto max-w-2xl space-y-5">
          <div className="flex items-center justify-between text-xs text-ink-muted">
            <span>
              Card {safeIndex + 1} of {deckCards.length} · <strong>{activeCard.deck}</strong>
            </span>
            {activeCard.source && activeCard.source !== 'curated' && (
              <button
                type="button"
                onClick={() => void handleDeleteCustom(activeCard.id)}
                className="inline-flex cursor-pointer items-center gap-1 text-rose-500 hover:underline"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete custom
              </button>
            )}
          </div>

          <div className="flip-scene min-h-[300px]">
            <div
              onClick={() => setFlipped((f) => !f)}
              className={`flip-card min-h-[300px] cursor-pointer ${flipped ? 'is-flipped' : ''}`}
            >
              {/* Front */}
              <div className="flip-face card-elevated flex min-h-[300px] flex-col justify-between rounded-2xl p-7">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CertBadge cert={activeCard.cert} />
                    {domainInfo && (
                      <span className="font-mono text-xs font-semibold text-ink-muted">
                        {domainInfo.code} · {domainInfo.shortTitle}
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] font-medium text-ink-muted">PROMPT</span>
                </div>

                <p className="py-8 text-center font-display text-lg font-bold leading-snug text-ink sm:text-xl">
                  {activeCard.front}
                </p>

                <div className="flex items-center justify-center gap-1.5 text-xs text-ink-muted">
                  <RotateCw className="h-3.5 w-3.5" /> Click card or press Space to reveal answer
                </div>
              </div>

              {/* Back */}
              <div className="flip-face flip-face-back card-elevated flex min-h-[300px] flex-col justify-between rounded-2xl border-cissp/40 p-7">
                <div className="flex items-center justify-between">
                  <CertBadge cert={activeCard.cert} />
                  <span className="text-[11px] font-bold uppercase tracking-wider text-cissp">
                    ANSWER
                  </span>
                </div>

                <div className="my-4 space-y-3">
                  <p className="whitespace-pre-line text-sm leading-relaxed text-ink sm:text-base">
                    {activeCard.back}
                  </p>
                  {activeCard.mnemonic && (
                    <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-900 dark:text-amber-200">
                      <strong>Memory Hook:</strong> {activeCard.mnemonic}
                    </div>
                  )}
                </div>

                <div className="text-center text-[11px] text-ink-muted">
                  Rate recall honestly below to schedule next SM-2 review
                </div>
              </div>
            </div>
          </div>

          {/* SM-2 Rating Buttons */}
          {flipped ? (
            <div className="grid grid-cols-4 gap-2.5">
              {(
                [
                  [1, 'Again', 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300'],
                  [2, 'Hard', 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300'],
                  [3, 'Good', 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'],
                  [4, 'Easy', 'bg-blue-500/10 border-blue-500/30 text-blue-700 dark:text-blue-300'],
                ] as const
              ).map(([rating, label, cls]) => (
                <button
                  key={rating}
                  type="button"
                  onClick={() => void handleRate(rating)}
                  className={`cursor-pointer rounded-xl border px-2 py-3 text-center transition hover:scale-[1.02] ${cls}`}
                >
                  <p className="text-xs font-bold sm:text-sm">
                    {rating}. {label}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] opacity-80">
                    {formatIntervalPreview(activeProg, rating)}
                  </p>
                </button>
              ))}
            </div>
          ) : (
            <div className="flex justify-center">
              <Button variant="primary" size="lg" onClick={() => setFlipped(true)}>
                <RotateCw className="h-4 w-4" /> Show Answer
              </Button>
            </div>
          )}
        </div>
      ) : (
        <Card className="mx-auto max-w-xl py-12 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
          <h3 className="mt-3 font-display text-lg font-bold text-ink">
            All due flashcards reviewed!
          </h3>
          <p className="mt-1 text-sm text-ink-secondary">
            Great retention work. Switch off &ldquo;Due only&rdquo; to browse all {allCards.length}{' '}
            cards or generate more with AI.
          </p>
          <div className="mt-4 flex justify-center gap-2">
            <Button variant="secondary" onClick={() => setDueOnly(false)}>
              Browse Full Deck
            </Button>
            <Button variant="cissp" onClick={() => setShowAiGen(true)}>
              Generate New Cards
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
};
