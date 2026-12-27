import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Bookmark,
  Bot,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Loader2,
  Play,
  RotateCcw,
  Sparkles,
  TrendingUp,
  Wand2,
  XCircle,
} from 'lucide-react';
import {
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ALL_DOMAINS, ALL_QUESTIONS, getDomainById } from '../data/index.js';
import {
  accuracyToCismScaled,
  createInitialCatState,
  selectNextCatQuestion,
  thetaToCisspScaled,
  updateCatState,
  type CatState,
} from '../lib/cat.js';
import { api } from '../lib/api.js';
import { formatDuration, uid } from '../lib/utils.js';
import { useApp } from '../context/AppContext.js';
import type {
  CertTrack,
  Difficulty,
  Question,
  QuizAttempt,
  QuizSessionAnswer,
} from '../types/index.js';
import { MarkdownContent } from '../components/MarkdownContent.js';
import { Button, Card, CertBadge, DifficultyBadge, SectionHeader } from '../components/Ui.js';

type QuizMode = 'study' | 'cat' | 'timed';

export const PracticePage: React.FC = () => {
  const {
    state,
    aiConfig,
    setDashboard,
    setCustomQuestions,
    toggleBookmark,
    openTutorDrawer,
    toast,
  } = useApp();
  const [searchParams] = useSearchParams();

  // Config state
  const initCert = searchParams.get('cert')?.toUpperCase() === 'CISM' ? 'CISM' : 'CISSP';
  const initModeRaw = searchParams.get('mode');
  const initMode: QuizMode =
    initModeRaw === 'cat' || initModeRaw === 'timed' ? initModeRaw : 'study';
  const initDomain = searchParams.get('domain') ?? 'ALL';

  const [cert, setCert] = useState<CertTrack>(initCert);
  const [mode, setMode] = useState<QuizMode>(initMode);
  const [domainFilter, setDomainFilter] = useState<string>(initDomain);
  const [difficultyFilter, setDifficultyFilter] = useState<'ALL' | Difficulty>('ALL');
  const [questionCount, setQuestionCount] = useState<number>(8);
  const [showAiGenerator, setShowAiGenerator] = useState(false);

  // AI Question Generator state
  const [genDomain, setGenDomain] = useState<string>(
    initCert === 'CISM' ? 'cism-d3' : 'cissp-d1'
  );
  const [genDifficulty, setGenDifficulty] = useState<Difficulty>('medium');
  const [genTopic, setGenTopic] = useState('');
  const [generating, setGenerating] = useState(false);
  const [lastGenerated, setLastGenerated] = useState<Question | null>(null);

  // Active Session state
  const [phase, setPhase] = useState<'setup' | 'active' | 'results'>('setup');
  const [sessionQuestions, setSessionQuestions] = useState<Question[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [flagged, setFlagged] = useState<Set<string>>(new Set());
  const [catState, setCatState] = useState<CatState | null>(null);
  const [catUsedIds, setCatUsedIds] = useState<Set<string>>(new Set());
  const [catDomainCounts, setCatDomainCounts] = useState<Record<string, number>>({});
  const [aiExplanations, setAiExplanations] = useState<Record<string, string>>({});
  const [loadingExplain, setLoadingExplain] = useState<string | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [timeLimitSeconds, setTimeLimitSeconds] = useState(0);
  const [finalAttempt, setFinalAttempt] = useState<QuizAttempt | null>(null);

  useEffect(() => {
    if (cert === 'CISM' && !genDomain.startsWith('cism-')) setGenDomain('cism-d3');
    if (cert === 'CISSP' && !genDomain.startsWith('cissp-')) setGenDomain('cissp-d1');
  }, [cert, genDomain]);

  useEffect(() => {
    if (phase !== 'active') return;
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [phase]);

  const certDomains = useMemo(
    () => ALL_DOMAINS.filter((d) => d.cert === cert),
    [cert]
  );

  const combinedPool = useMemo(() => {
    if (!state) return ALL_QUESTIONS;
    return [...state.customQuestions, ...ALL_QUESTIONS];
  }, [state]);

  const availableQuestions = useMemo(() => {
    return combinedPool.filter((q) => {
      if (q.cert !== cert) return false;
      if (mode !== 'cat' && domainFilter !== 'ALL' && q.domainId !== domainFilter) return false;
      if (mode !== 'cat' && difficultyFilter !== 'ALL' && q.difficulty !== difficultyFilter)
        return false;
      return true;
    });
  }, [combinedPool, cert, mode, domainFilter, difficultyFilter]);

  if (!state) return null;

  const startSession = (seedQuestion?: Question) => {
    const pool = seedQuestion
      ? [seedQuestion, ...combinedPool.filter((q) => q.cert === seedQuestion.cert && q.id !== seedQuestion.id)]
      : availableQuestions;

    if (pool.length === 0) {
      toast('No questions match those filters. Try widening domain or difficulty.', 'error');
      return;
    }

    setAnswers({});
    setRevealed({});
    setFlagged(new Set());
    setAiExplanations({});
    setElapsedSeconds(0);
    setFinalAttempt(null);
    setCurrentIdx(0);

    if (mode === 'cat') {
      const initialCat = createInitialCatState();
      const firstQ =
        seedQuestion ??
        selectNextCatQuestion(
          combinedPool.filter((q) => q.cert === cert),
          new Set(),
          initialCat.theta,
          {}
        );
      if (!firstQ) return;
      setCatState(initialCat);
      setCatUsedIds(new Set([firstQ.id]));
      setCatDomainCounts({ [firstQ.domainId]: 1 });
      setSessionQuestions([firstQ]);
      setTimeLimitSeconds(1800);
    } else {
      const shuffled = seedQuestion
        ? [seedQuestion, ...pool.slice(1).sort(() => Math.random() - 0.5)]
        : [...pool].sort(() => Math.random() - 0.5);
      const selected = shuffled.slice(0, Math.min(questionCount, shuffled.length));
      setSessionQuestions(selected);
      setCatState(null);
      setTimeLimitSeconds(mode === 'timed' ? selected.length * 90 : 0);
    }

    setPhase('active');
  };

  const finishSession = async (
    qs: Question[],
    ansMap: Record<string, number>,
    catOverride?: CatState | null
  ) => {
    const sessionAnswers: QuizSessionAnswer[] = qs
      .filter((q) => ansMap[q.id] !== undefined)
      .map((q) => ({
        questionId: q.id,
        domainId: q.domainId,
        difficulty: q.difficulty,
        selectedIndex: ansMap[q.id],
        correctIndex: q.correctIndex,
        isCorrect: ansMap[q.id] === q.correctIndex,
        timeSeconds: Math.max(5, Math.round(elapsedSeconds / Math.max(1, qs.length))),
      }));

    if (sessionAnswers.length === 0) {
      setPhase('setup');
      return;
    }

    const correctCount = sessionAnswers.filter((a) => a.isCorrect).length;
    const accuracy = Math.round((correctCount / sessionAnswers.length) * 100);

    const activeCat = catOverride ?? catState;
    const scaledScore =
      cert === 'CISSP'
        ? activeCat
          ? thetaToCisspScaled(activeCat.theta)
          : Math.round(200 + (accuracy / 100) * 800)
        : accuracyToCismScaled(accuracy);

    const passed = cert === 'CISSP' ? scaledScore >= 700 : scaledScore >= 450;

    // Domain breakdown
    const domMap = new Map<string, { total: number; correct: number }>();
    for (const a of sessionAnswers) {
      const prev = domMap.get(a.domainId) ?? { total: 0, correct: 0 };
      prev.total += 1;
      if (a.isCorrect) prev.correct += 1;
      domMap.set(a.domainId, prev);
    }

    const attempt: QuizAttempt = {
      id: uid('quiz'),
      cert,
      mode,
      totalQuestions: sessionAnswers.length,
      correctCount,
      accuracy,
      scaledScore,
      passed,
      durationSeconds: elapsedSeconds,
      domainBreakdown: Array.from(domMap.entries()).map(([domainId, v]) => ({
        domainId,
        total: v.total,
        correct: v.correct,
        accuracy: Math.round((v.correct / v.total) * 100),
      })),
      answers: sessionAnswers,
      createdAt: new Date().toISOString(),
    };

    setFinalAttempt(attempt);
    setPhase('results');
    try {
      const res = await api.submitQuizAttempt(attempt);
      setDashboard(res.dashboard);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not save quiz attempt.', 'error');
    }
  };

  const currentQuestion = sessionQuestions[currentIdx];

  const handleSelectOption = (optionIdx: number) => {
    if (!currentQuestion) return;
    if (mode !== 'timed' && revealed[currentQuestion.id]) return;

    const updatedAnswers = { ...answers, [currentQuestion.id]: optionIdx };
    setAnswers(updatedAnswers);

    if (mode === 'study') {
      setRevealed((prev) => ({ ...prev, [currentQuestion.id]: true }));
    }
  };

  const handleCatSubmitNext = () => {
    if (!currentQuestion || !catState) return;
    const picked = answers[currentQuestion.id];
    if (picked === undefined) {
      toast('In CAT mode, you must answer before moving forward.', 'error');
      return;
    }

    const isCorrect = picked === currentQuestion.correctIndex;
    const nextCat = updateCatState(catState, currentQuestion, isCorrect, 8, 16);
    setCatState(nextCat);

    if (nextCat.stopped) {
      void finishSession(sessionQuestions, answers, nextCat);
      return;
    }

    const pool = combinedPool.filter((q) => q.cert === cert);
    const nextQ = selectNextCatQuestion(pool, catUsedIds, nextCat.theta, catDomainCounts);
    if (!nextQ) {
      void finishSession(sessionQuestions, answers, {
        ...nextCat,
        stopped: true,
        stopReason: 'pool_exhausted',
      });
      return;
    }

    setCatUsedIds((prev) => new Set([...prev, nextQ.id]));
    setCatDomainCounts((prev) => ({
      ...prev,
      [nextQ.domainId]: (prev[nextQ.domainId] ?? 0) + 1,
    }));
    setSessionQuestions((prev) => [...prev, nextQ]);
    setCurrentIdx((prev) => prev + 1);
  };

  const handleAskDeepExplain = async (q: Question) => {
    if (loadingExplain) return;
    setLoadingExplain(q.id);
    try {
      const selected = answers[q.id] ?? null;
      const res = await api.aiExplainQuestion(q.id, selected, aiConfig);
      setAiExplanations((prev) => ({ ...prev, [q.id]: res.explanation }));
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to generate explanation.', 'error');
    } finally {
      setLoadingExplain(null);
    }
  };

  const handleGenerateQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    try {
      const res = await api.aiGenerateQuestion(
        {
          cert,
          domainId: genDomain,
          difficulty: genDifficulty,
          focusTopic: genTopic.trim() || undefined,
        },
        aiConfig
      );
      setCustomQuestions(res.customQuestions);
      setLastGenerated(res.question);
      toast(`Generated & saved new ${cert} question!`, 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Question generation failed.', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const toggleFlag = (qId: string) => {
    setFlagged((prev) => {
      const next = new Set(prev);
      if (next.has(qId)) next.delete(qId);
      else next.add(qId);
      return next;
    });
  };

  // ── SETUP VIEW ──────────────────────────────────────────────────────
  if (phase === 'setup') {
    return (
      <div className="space-y-6">
        <SectionHeader
          title="Exam Simulator & AI Practice"
          subtitle={`Train on ${combinedPool.length} original scenario questions across Study Mode, CISSP CAT Adaptive Engine, and CISM Timed Exams.`}
          action={
            <Button
              variant="secondary"
              onClick={() => setShowAiGenerator((v) => !v)}
            >
              <Wand2 className="h-4 w-4 text-cissp" />
              {showAiGenerator ? 'Hide AI Generator' : 'AI Question Generator'}
            </Button>
          }
        />

        {showAiGenerator && (
          <Card className="border-cissp/30 bg-cissp-soft/30">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-cissp" />
              <h2 className="font-display text-base font-bold text-ink">
                Generate Fresh Scenario Question ({state.aiStatus.label})
              </h2>
            </div>
            <form
              onSubmit={(e) => void handleGenerateQuestion(e)}
              className="mt-4 grid gap-3 sm:grid-cols-4"
            >
              <div>
                <label className="mb-1 block text-xs font-medium text-ink">Domain</label>
                <select
                  value={genDomain}
                  onChange={(e) => setGenDomain(e.target.value)}
                  className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-xs text-ink"
                >
                  {certDomains.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.code}: {d.shortTitle} ({d.weight}%)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-ink">Difficulty</label>
                <select
                  value={genDifficulty}
                  onChange={(e) => setGenDifficulty(e.target.value as Difficulty)}
                  className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-xs text-ink"
                >
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-ink">
                  Focus Topic (optional)
                </label>
                <input
                  value={genTopic}
                  onChange={(e) => setGenTopic(e.target.value)}
                  placeholder="e.g., Zero Trust, ransomware…"
                  className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-xs text-ink outline-none focus:border-cissp"
                />
              </div>
              <div className="flex items-end">
                <Button
                  type="submit"
                  variant={cert === 'CISSP' ? 'cissp' : 'cism'}
                  className="w-full"
                  disabled={generating}
                >
                  {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
                  Generate &amp; Save
                </Button>
              </div>
            </form>

            {lastGenerated && (
              <div className="mt-4 flex flex-col justify-between gap-3 rounded-xl border border-border bg-surface p-4 sm:flex-row sm:items-center">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <CertBadge cert={lastGenerated.cert} />
                    <DifficultyBadge difficulty={lastGenerated.difficulty} />
                    <span className="text-[11px] font-medium text-emerald-600">Saved to bank</span>
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-xs text-ink-secondary">
                    {lastGenerated.stem}
                  </p>
                </div>
                <Button size="sm" onClick={() => startSession(lastGenerated)}>
                  Practice Now
                </Button>
              </div>
            )}
          </Card>
        )}

        <div className="grid gap-5 lg:grid-cols-3">
          {/* Cert & Mode Config */}
          <Card className="space-y-5 lg:col-span-2">
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-ink-muted">
                1. Certification Track
              </label>
              <div className="grid grid-cols-2 gap-3">
                {(['CISSP', 'CISM'] as CertTrack[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setCert(t);
                      setDomainFilter('ALL');
                      if (t === 'CISM' && mode === 'cat') setMode('timed');
                    }}
                    className={`cursor-pointer rounded-xl border p-4 text-left transition ${
                      cert === t
                        ? t === 'CISSP'
                          ? 'border-cissp bg-cissp-soft/60 ring-1 ring-cissp/30'
                          : 'border-cism bg-cism-soft/60 ring-1 ring-cism/30'
                        : 'border-border bg-surface hover:bg-surface-muted'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <CertBadge cert={t} />
                      <span className="font-mono text-xs text-ink-muted">
                        {combinedPool.filter((q) => q.cert === t).length} Qs
                      </span>
                    </div>
                    <p className="mt-2 font-display text-sm font-bold text-ink">
                      {t === 'CISSP' ? 'ISC2 CISSP (8 Domains)' : 'ISACA CISM (4 Domains)'}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      {t === 'CISSP' ? 'Pass: 700 / 1000 · CAT Adaptive' : 'Pass: 450 / 800 · Nov 2026 ECO'}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-ink-muted">
                2. Exam Simulation Mode
              </label>
              <div className="grid gap-3 sm:grid-cols-3">
                {(
                  [
                    {
                      id: 'study',
                      title: 'Study Quiz',
                      desc: 'Instant feedback, AI distractor breakdowns & explanations.',
                    },
                    {
                      id: 'cat',
                      title: 'CAT Adaptive',
                      desc: 'IRT ability engine adjusts difficulty dynamically; no going back.',
                    },
                    {
                      id: 'timed',
                      title: 'Timed Exam',
                      desc: 'Flag & revisit items under countdown clock; score at end.',
                    },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMode(m.id)}
                    className={`cursor-pointer rounded-xl border p-3.5 text-left transition ${
                      mode === m.id
                        ? 'border-ink bg-surface-muted ring-1 ring-ink/15'
                        : 'border-border bg-surface hover:bg-surface-muted/60'
                    }`}
                  >
                    <p className="text-sm font-bold text-ink">{m.title}</p>
                    <p className="mt-1 text-xs leading-relaxed text-ink-muted">{m.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            {mode !== 'cat' && (
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-ink">Domain Filter</label>
                  <select
                    value={domainFilter}
                    onChange={(e) => setDomainFilter(e.target.value)}
                    className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-xs text-ink"
                  >
                    <option value="ALL">All {cert} Domains</option>
                    {certDomains.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.code}: {d.shortTitle} ({d.weight}%)
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-ink">Difficulty</label>
                  <select
                    value={difficultyFilter}
                    onChange={(e) => setDifficultyFilter(e.target.value as 'ALL' | Difficulty)}
                    className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-xs text-ink"
                  >
                    <option value="ALL">All Levels</option>
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-ink">Question Count</label>
                  <select
                    value={questionCount}
                    onChange={(e) => setQuestionCount(Number(e.target.value))}
                    className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-xs text-ink"
                  >
                    {[5, 8, 12, 20, 32].map((n) => (
                      <option key={n} value={n}>
                        {n} questions
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
              <p className="text-xs text-ink-muted">
                {mode === 'cat'
                  ? `CAT engine pulls adaptively from all ${combinedPool.filter((q) => q.cert === cert).length} ${cert} questions (stops in 8–16 items once confident).`
                  : `${availableQuestions.length} matching questions available.`}
              </p>
              <Button
                variant={cert === 'CISSP' ? 'cissp' : 'cism'}
                size="lg"
                onClick={() => startSession()}
              >
                <Play className="h-4 w-4" /> Launch {mode === 'cat' ? 'CAT Simulator' : mode === 'timed' ? 'Timed Exam' : 'Study Quiz'}
              </Button>
            </div>
          </Card>

          {/* Recent Attempts Sidebar */}
          <Card>
            <h3 className="font-display text-base font-bold text-ink">Recent Sessions</h3>
            <p className="text-xs text-ink-muted">Saved automatically to SQLite</p>
            <div className="mt-4 space-y-2.5">
              {state.dashboard.recentAttempts.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border p-5 text-center text-xs text-ink-muted">
                  Complete your first session to see scaled scores &amp; trends.
                </p>
              ) : (
                state.dashboard.recentAttempts.map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center justify-between rounded-xl border border-border bg-surface-muted/45 px-3.5 py-2.5"
                  >
                    <div>
                      <div className="flex items-center gap-1.5">
                        <CertBadge cert={a.cert} />
                        <span className="text-[11px] uppercase text-ink-muted">{a.mode}</span>
                      </div>
                      <p className="mt-0.5 text-xs text-ink-secondary tabular-nums">
                        {a.correctCount}/{a.totalQuestions} · {a.accuracy}%
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono text-sm font-bold text-ink tabular-nums">
                        {a.scaledScore}
                      </p>
                      <span
                        className={`text-[10px] font-semibold ${
                          a.passed ? 'text-emerald-600' : 'text-amber-600'
                        }`}
                      >
                        {a.passed ? 'PASS EST.' : 'REVIEW'}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      </div>
    );
  }

  // ── RESULTS VIEW ────────────────────────────────────────────────────
  if (phase === 'results' && finalAttempt) {
    const catChart = catState?.history.map((h, i) => ({
      item: `Q${i + 1}`,
      score: h.scaledScoreAfter,
    }));

    return (
      <div className="space-y-6">
        <SectionHeader
          title="Exam Simulation Report"
          subtitle={`${finalAttempt.cert} · ${finalAttempt.mode.toUpperCase()} Mode · Completed in ${formatDuration(finalAttempt.durationSeconds)}`}
          action={
            <Button variant="cissp" onClick={() => setPhase('setup')}>
              <RotateCcw className="h-4 w-4" /> New Session
            </Button>
          }
        />

        <div className="grid gap-5 md:grid-cols-3">
          <Card className="flex flex-col items-center justify-center py-8 text-center">
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${
                finalAttempt.passed
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
              }`}
            >
              {finalAttempt.passed ? 'Above Passing Standard' : 'Below Passing Standard'}
            </span>
            <p className="mt-3 font-display text-5xl font-extrabold tabular-nums text-ink">
              {finalAttempt.scaledScore}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              Estimated Scaled Score (Pass: {finalAttempt.cert === 'CISSP' ? '700/1000' : '450/800'})
            </p>
            <p className="mt-3 text-sm font-semibold text-ink-secondary tabular-nums">
              {finalAttempt.correctCount} / {finalAttempt.totalQuestions} correct ({finalAttempt.accuracy}%)
            </p>
          </Card>

          <Card className="md:col-span-2">
            <h3 className="font-display text-base font-bold text-ink">
              Domain Accuracy Breakdown
            </h3>
            <div className="mt-4 space-y-3">
              {finalAttempt.domainBreakdown.map((db) => {
                const info = getDomainById(db.domainId);
                return (
                  <div key={db.domainId}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-medium text-ink">
                        {info ? `${info.code}: ${info.shortTitle}` : db.domainId}
                      </span>
                      <span className="font-mono font-semibold text-ink-secondary tabular-nums">
                        {db.correct}/{db.total} ({db.accuracy}%)
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-surface-muted">
                      <div
                        className={`h-full rounded-full ${
                          db.accuracy >= 75 ? 'bg-emerald-500' : db.accuracy >= 50 ? 'bg-amber-500' : 'bg-rose-500'
                        }`}
                        style={{ width: `${db.accuracy}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>

        {catChart && catChart.length > 1 && (
          <Card>
            <h3 className="mb-3 flex items-center gap-2 font-display text-base font-bold text-ink">
              <TrendingUp className="h-4 w-4 text-cissp" /> CAT Adaptive Ability Trajectory
            </h3>
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={catChart}>
                  <XAxis dataKey="item" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                  <YAxis domain={[200, 1000]} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 10,
                    }}
                  />
                  <ReferenceLine
                    y={700}
                    stroke="#059669"
                    strokeDasharray="5 5"
                    label={{ value: 'Pass 700', fill: '#059669', fontSize: 11 }}
                  />
                  <Line type="monotone" dataKey="score" stroke="#2563eb" strokeWidth={2.5} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>
        )}

        {/* Question Review List */}
        <div className="space-y-3">
          <h3 className="font-display text-lg font-bold text-ink">Detailed Answer Review</h3>
          {sessionQuestions.map((q, idx) => {
            const picked = answers[q.id];
            const isCorrect = picked === q.correctIndex;
            const letters = ['A', 'B', 'C', 'D'];
            return (
              <Card key={q.id} className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {isCorrect ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    ) : (
                      <XCircle className="h-4 w-4 text-rose-500" />
                    )}
                    <span className="text-xs font-bold text-ink">Q{idx + 1}</span>
                    <DifficultyBadge difficulty={q.difficulty} />
                    <span className="text-xs text-ink-muted">{q.subtopic}</span>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => void handleAskDeepExplain(q)}
                    disabled={loadingExplain === q.id}
                  >
                    {loadingExplain === q.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5 text-cissp" />
                    )}
                    AI Deep Breakdown
                  </Button>
                </div>
                <p className="text-sm font-medium text-ink">{q.stem}</p>
                <div className="grid gap-1.5 text-xs sm:grid-cols-2">
                  <div className="rounded-lg bg-emerald-500/10 px-3 py-2 text-emerald-800 dark:text-emerald-300">
                    <strong>Best ({letters[q.correctIndex]}):</strong> {q.options[q.correctIndex]}
                  </div>
                  {picked !== undefined && !isCorrect && (
                    <div className="rounded-lg bg-rose-500/10 px-3 py-2 text-rose-800 dark:text-rose-300">
                      <strong>Your Pick ({letters[picked]}):</strong> {q.options[picked]}
                    </div>
                  )}
                </div>
                <p className="text-xs leading-relaxed text-ink-secondary">{q.explanation}</p>
                {aiExplanations[q.id] && (
                  <div className="rounded-xl border border-cissp/25 bg-cissp-soft/40 p-4">
                    <MarkdownContent content={aiExplanations[q.id]} />
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </div>
    );
  }

  // ── ACTIVE QUESTION VIEW ────────────────────────────────────────────
  if (!currentQuestion) return null;
  const domain = getDomainById(currentQuestion.domainId);
  const picked = answers[currentQuestion.id];
  const isRevealed = mode === 'study' && revealed[currentQuestion.id];
  const isBookmarked = state.bookmarkedQuestionIds.includes(currentQuestion.id);
  const letters = ['A', 'B', 'C', 'D'];
  const remaining = timeLimitSeconds > 0 ? Math.max(0, timeLimitSeconds - elapsedSeconds) : null;

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      {/* Top Status Bar */}
      <Card padded={false} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <CertBadge cert={currentQuestion.cert} />
          <span className="text-xs font-bold uppercase tracking-wide text-ink-muted">
            {mode === 'cat' ? 'CAT Adaptive' : mode === 'timed' ? 'Timed Exam' : 'Study Quiz'}
          </span>
          <span className="font-mono text-xs font-semibold text-ink tabular-nums">
            {mode === 'cat'
              ? `Item ${currentIdx + 1}`
              : `${currentIdx + 1} / ${sessionQuestions.length}`}
          </span>
        </div>

        <div className="flex items-center gap-3">
          {catState && (
            <span className="rounded-lg bg-cissp-soft px-2.5 py-1 font-mono text-xs font-semibold text-cissp tabular-nums">
              Est. {thetaToCisspScaled(catState.theta)} / 1000
            </span>
          )}
          <span className="inline-flex items-center gap-1 font-mono text-xs text-ink-secondary tabular-nums">
            <Clock className="h-3.5 w-3.5" />
            {remaining !== null ? formatDuration(remaining) : formatDuration(elapsedSeconds)}
          </span>
          <Button variant="ghost" size="sm" onClick={() => setPhase('setup')}>
            Exit
          </Button>
        </div>
      </Card>

      {/* Question Card */}
      <Card className="p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {domain && (
              <span className="rounded-md bg-surface-muted px-2 py-0.5 text-xs font-semibold text-ink-secondary">
                {domain.code}: {domain.shortTitle}
              </span>
            )}
            <DifficultyBadge difficulty={currentQuestion.difficulty} />
            <span className="rounded-md bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-ink-muted">
              {currentQuestion.cognitiveTag}
            </span>
          </div>
          <div className="flex items-center gap-1">
            {mode === 'timed' && (
              <button
                type="button"
                onClick={() => toggleFlag(currentQuestion.id)}
                className={`cursor-pointer rounded-lg p-1.5 transition ${
                  flagged.has(currentQuestion.id)
                    ? 'bg-amber-500/15 text-amber-600'
                    : 'text-ink-muted hover:bg-surface-muted'
                }`}
                title="Flag for review"
              >
                <Flag className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => void toggleBookmark(currentQuestion.id, !isBookmarked)}
              className={`cursor-pointer rounded-lg p-1.5 transition ${
                isBookmarked
                  ? 'bg-cissp-soft text-cissp'
                  : 'text-ink-muted hover:bg-surface-muted'
              }`}
              title="Bookmark question"
            >
              <Bookmark className="h-4 w-4" />
            </button>
          </div>
        </div>

        <p className="mt-4 text-base font-medium leading-relaxed text-ink sm:text-[17px]">
          {currentQuestion.stem}
        </p>

        {/* Options */}
        <div className="mt-6 space-y-2.5">
          {currentQuestion.options.map((opt, idx) => {
            const selected = picked === idx;
            const correct = idx === currentQuestion.correctIndex;
            let optStyle =
              'border-border bg-surface hover:border-border-strong hover:bg-surface-muted/60';
            if (isRevealed) {
              if (correct) {
                optStyle = 'border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500/30';
              } else if (selected && !correct) {
                optStyle = 'border-rose-500 bg-rose-500/10 ring-1 ring-rose-500/30';
              } else {
                optStyle = 'border-border bg-surface opacity-70';
              }
            } else if (selected) {
              optStyle = 'border-cissp bg-cissp-soft/70 ring-1 ring-cissp/40';
            }

            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleSelectOption(idx)}
                className={`flex w-full cursor-pointer items-start gap-3 rounded-xl border p-4 text-left transition-all ${optStyle}`}
              >
                <span
                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold ${
                    isRevealed && correct
                      ? 'bg-emerald-500 text-white'
                      : isRevealed && selected && !correct
                        ? 'bg-rose-500 text-white'
                        : selected
                          ? 'bg-cissp text-white'
                          : 'bg-surface-muted text-ink-secondary'
                  }`}
                >
                  {letters[idx]}
                </span>
                <div className="flex-1 text-sm leading-relaxed text-ink">{opt}</div>
              </button>
            );
          })}
        </div>

        {/* Instant Study Explanation */}
        {isRevealed && (
          <div className="mt-6 space-y-3 rounded-xl border border-border bg-surface-muted/50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold">
                {picked === currentQuestion.correctIndex ? (
                  <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="h-4 w-4" /> Correct! Strong managerial judgment.
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-rose-600 dark:text-rose-400">
                    <XCircle className="h-4 w-4" /> Best answer is {letters[currentQuestion.correctIndex]}.
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => void handleAskDeepExplain(currentQuestion)}
                  disabled={loadingExplain === currentQuestion.id}
                >
                  {loadingExplain === currentQuestion.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5 text-cissp" />
                  )}
                  Explain Why Not Others
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    openTutorDrawer({
                      label: `${currentQuestion.cert} Question: ${currentQuestion.subtopic}`,
                      body: `${currentQuestion.stem} Correct answer: ${currentQuestion.options[currentQuestion.correctIndex]}`,
                      suggestedPrompt: 'Coach me on the exact exam mindset trap in this question.',
                    })
                  }
                >
                  <Bot className="h-3.5 w-3.5" /> Ask AI
                </Button>
              </div>
            </div>
            <p className="text-sm leading-relaxed text-ink-secondary">
              {currentQuestion.explanation}
            </p>
            <p className="text-xs font-medium text-cissp">
              Manager Tip: {currentQuestion.managerTip}
            </p>

            {aiExplanations[currentQuestion.id] && (
              <div className="mt-3 rounded-xl border border-cissp/25 bg-surface p-4">
                <MarkdownContent content={aiExplanations[currentQuestion.id]} />
              </div>
            )}
          </div>
        )}

        {/* Footer Controls */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          {mode !== 'cat' ? (
            <Button
              variant="secondary"
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
            >
              <ChevronLeft className="h-4 w-4" /> Previous
            </Button>
          ) : (
            <span className="text-xs text-ink-muted">
              CAT rule: no skipping or returning to previous items
            </span>
          )}

          {mode === 'cat' ? (
            <Button
              variant="cissp"
              onClick={handleCatSubmitNext}
              disabled={picked === undefined}
            >
              Submit &amp; Next <ChevronRight className="h-4 w-4" />
            </Button>
          ) : currentIdx < sessionQuestions.length - 1 ? (
            <Button
              variant={cert === 'CISSP' ? 'cissp' : 'cism'}
              onClick={() => setCurrentIdx((i) => i + 1)}
            >
              Next Question <ChevronRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button
              variant="primary"
              onClick={() => void finishSession(sessionQuestions, answers)}
            >
              Finish &amp; Score Exam
            </Button>
          )}
        </div>
      </Card>

      {/* Timed Navigator Dots */}
      {mode === 'timed' && (
        <div className="flex flex-wrap gap-1.5">
          {sessionQuestions.map((q, idx) => (
            <button
              key={q.id}
              type="button"
              onClick={() => setCurrentIdx(idx)}
              className={`h-8 w-8 cursor-pointer rounded-lg border font-mono text-xs font-semibold transition ${
                idx === currentIdx
                  ? 'border-cissp bg-cissp text-white'
                  : flagged.has(q.id)
                    ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    : answers[q.id] !== undefined
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                      : 'border-border bg-surface text-ink-muted'
              }`}
            >
              {idx + 1}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
