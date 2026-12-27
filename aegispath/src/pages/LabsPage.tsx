import React, { useState } from 'react';
import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  Clock,
  Loader2,
  Shield,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { EXECUTIVE_SCENARIOS } from '../data/index.js';
import { api } from '../lib/api.js';
import { useApp } from '../context/AppContext.js';
import type { ScenarioEvaluation } from '../types/index.js';
import { MarkdownContent } from '../components/MarkdownContent.js';
import { Button, Card, CertBadge, DifficultyBadge, SectionHeader } from '../components/Ui.js';

type LabTab = 'scenarios' | 'risk' | 'bcdr' | 'models';

const LEVELS = ['Unclassified', 'Confidential', 'Secret', 'Top Secret'] as const;

export const LabsPage: React.FC = () => {
  const { state, aiConfig, setScenarioEvaluations, setDashboard, toast } = useApp();
  const [tab, setTab] = useState<LabTab>('scenarios');

  // Lab 1: ALE / SLE / ARO Calculator
  const [av, setAv] = useState(500000);
  const [ef, setEf] = useState(30);
  const [aroBefore, setAroBefore] = useState(0.5);
  const [aroAfter, setAroAfter] = useState(0.05);
  const [acs, setAcs] = useState(25000);

  // Lab 2: BCP / DRP Visualizer
  const [rpo, setRpo] = useState(2);
  const [rto, setRto] = useState(6);
  const [wrt, setWrt] = useState(3);
  const [mtd, setMtd] = useState(8);

  // Lab 3: Bell-LaPadula / Biba Simulator
  const [modelType, setModelType] = useState<'BLP' | 'BIBA'>('BLP');
  const [subjLevel, setSubjLevel] = useState(2); // Secret
  const [objLevel, setObjLevel] = useState(1); // Confidential

  // Lab 4: Executive AI Scenario Lab
  const [selectedScenarioId, setSelectedScenarioId] = useState(EXECUTIVE_SCENARIOS[0].id);
  const [draftResponse, setDraftResponse] = useState('');
  const [grading, setGrading] = useState(false);
  const [activeEval, setActiveEval] = useState<ScenarioEvaluation | null>(null);
  const [showModelAnswer, setShowModelAnswer] = useState(false);

  if (!state) return null;

  // Risk math
  const sle = av * (ef / 100);
  const aleBefore = sle * aroBefore;
  const aleAfter = sle * aroAfter;
  const grossBenefit = aleBefore - aleAfter;
  const safeguardValue = grossBenefit - acs;
  const justified = safeguardValue > 0;

  // BCP math
  const totalOutage = rto + wrt;
  const bcdrOk = totalOutage <= mtd;

  // Security models logic
  const canRead =
    modelType === 'BLP'
      ? subjLevel >= objLevel // No Read Up
      : subjLevel <= objLevel; // No Read Down
  const canWrite =
    modelType === 'BLP'
      ? subjLevel <= objLevel // No Write Down
      : subjLevel >= objLevel; // No Write Up

  const scenario =
    EXECUTIVE_SCENARIOS.find((s) => s.id === selectedScenarioId) ?? EXECUTIVE_SCENARIOS[0];

  const previousEvals = state.scenarioEvaluations.filter((e) => e.scenarioId === scenario.id);
  const displayedEval = activeEval?.scenarioId === scenario.id ? activeEval : previousEvals[0] ?? null;

  const handleGrade = async () => {
    if (draftResponse.trim().length < 25) {
      toast('Write at least a few sentences (~25+ chars) to receive an executive rubric score.', 'error');
      return;
    }
    setGrading(true);
    try {
      const res = await api.aiGradeScenario(scenario.id, draftResponse.trim(), aiConfig);
      setActiveEval(res.evaluation);
      setScenarioEvaluations(res.scenarioEvaluations);
      setDashboard(res.dashboard);
      toast(`Graded: ${res.evaluation.totalScore}/100 (${res.evaluation.readinessBand})`, 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Grading failed.', 'error');
    } finally {
      setGrading(false);
    }
  };

  const fmtUsd = (n: number) =>
    new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(n);

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Interactive Labs & AI Scenario Cases"
        subtitle="Build intuition hands-on with CISSP/CISM calculators, formal security model simulators, and AI-graded CISO written defenses."
      />

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            ['scenarios', 'AI Executive Cases (6)', Sparkles],
            ['risk', 'ALE / SLE / ROI Calculator', Calculator],
            ['bcdr', 'BCP / DRP Timeline', Clock],
            ['models', 'BLP vs Biba Matrix', Shield],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition ${
              tab === id
                ? 'border-ink bg-ink text-canvas'
                : 'border-border bg-surface text-ink-secondary hover:bg-surface-muted hover:text-ink'
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      {/* ── LAB 1: AI EXECUTIVE SCENARIO GRADER ────────────────────── */}
      {tab === 'scenarios' && (
        <div className="grid gap-5 lg:grid-cols-[310px_1fr]">
          <div className="space-y-2.5">
            {EXECUTIVE_SCENARIOS.map((s) => {
              const active = s.id === scenario.id;
              const best = state.scenarioEvaluations
                .filter((e) => e.scenarioId === s.id)
                .sort((a, b) => b.totalScore - a.totalScore)[0];
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setSelectedScenarioId(s.id);
                    setActiveEval(null);
                    setShowModelAnswer(false);
                    setDraftResponse('');
                  }}
                  className={`w-full cursor-pointer rounded-xl border p-3.5 text-left transition ${
                    active
                      ? 'border-cissp bg-cissp-soft/60 shadow-xs'
                      : 'border-border bg-surface hover:bg-surface-muted'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <CertBadge cert={s.cert} />
                    {best ? (
                      <span className="font-mono text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                        Best: {best.totalScore}/100
                      </span>
                    ) : (
                      <DifficultyBadge difficulty={s.difficulty} />
                    )}
                  </div>
                  <p className="mt-2 text-sm font-bold leading-snug text-ink">{s.title}</p>
                  <p className="mt-1 text-[11px] text-ink-muted">
                    {s.role} · {s.estimatedMinutes} min
                  </p>
                </button>
              );
            })}
          </div>

          <div className="space-y-5">
            <Card className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <CertBadge cert={scenario.cert} />
                <DifficultyBadge difficulty={scenario.difficulty} />
                <span className="text-xs text-ink-muted">{scenario.role}</span>
              </div>
              <h2 className="font-display text-xl font-bold text-ink">{scenario.title}</h2>
              <div className="rounded-xl border border-border bg-surface-muted/50 p-4 text-sm leading-relaxed text-ink-secondary">
                {scenario.context}
              </div>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                  Your Executive Assignment
                </h3>
                <p className="mt-1 text-sm font-medium text-ink">{scenario.prompt}</p>
              </div>
              <div className="space-y-1">
                <h4 className="text-xs font-semibold text-ink-muted">Constraints to Honor</h4>
                <ul className="space-y-1 text-xs text-ink-secondary">
                  {scenario.constraints.map((c, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cissp" />
                      <span>{c}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-2">
                <label className="mb-1.5 block text-xs font-semibold text-ink">
                  Draft Your Response (graded by {state.aiStatus.label})
                </label>
                <textarea
                  rows={7}
                  value={draftResponse}
                  onChange={(e) => setDraftResponse(e.target.value)}
                  placeholder="Structure your answer clearly: Immediate priorities & life safety, containment/risk controls, legal/communications/governance, recovery & metrics…"
                  className="w-full rounded-xl border border-border bg-surface p-3.5 text-sm leading-relaxed text-ink outline-none focus:border-cissp"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowModelAnswer((v) => !v)}
                >
                  {showModelAnswer ? 'Hide Model Answer' : 'Peek Model Executive Answer'}
                </Button>
                <Button
                  variant={scenario.cert === 'CISSP' ? 'cissp' : 'cism'}
                  onClick={() => void handleGrade()}
                  disabled={grading}
                >
                  {grading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                  Grade My Defense with AI
                </Button>
              </div>
            </Card>

            {displayedEval && (
              <Card className="space-y-4 border-emerald-500/30">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                      AI Rubric Evaluation
                    </p>
                    <h3 className="font-display text-lg font-bold text-ink">
                      {displayedEval.readinessBand}
                    </h3>
                  </div>
                  <div className="rounded-2xl bg-emerald-500/10 px-4 py-2 text-center">
                    <span className="font-display text-3xl font-extrabold tabular-nums text-emerald-700 dark:text-emerald-400">
                      {displayedEval.totalScore}
                    </span>
                    <span className="text-xs text-ink-muted"> /100</span>
                  </div>
                </div>

                <p className="text-sm text-ink-secondary">{displayedEval.executiveSummary}</p>

                <div className="grid gap-3 sm:grid-cols-2">
                  {displayedEval.pillars.map((p) => (
                    <div
                      key={p.pillar}
                      className="rounded-xl border border-border bg-surface-muted/45 p-3"
                    >
                      <div className="flex items-center justify-between text-xs font-semibold text-ink">
                        <span>{p.pillar} ({p.weight}%)</span>
                        <span className="font-mono tabular-nums">{p.score}/100</span>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-border">
                        <div
                          className={`h-full rounded-full ${
                            p.score >= 75 ? 'bg-emerald-500' : p.score >= 55 ? 'bg-amber-500' : 'bg-rose-500'
                          }`}
                          style={{ width: `${p.score}%` }}
                        />
                      </div>
                      <p className="mt-1.5 text-[11px] leading-relaxed text-ink-muted">
                        {p.feedback}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3.5 text-xs">
                    <p className="font-bold text-emerald-700 dark:text-emerald-400">Strengths</p>
                    <ul className="mt-1.5 space-y-1 text-ink-secondary">
                      {displayedEval.strengths.map((s, i) => (
                        <li key={i}>• {s.replace(/\*\*/g, '')}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3.5 text-xs">
                    <p className="font-bold text-amber-700 dark:text-amber-400">
                      Gaps to Strengthen
                    </p>
                    <ul className="mt-1.5 space-y-1 text-ink-secondary">
                      {displayedEval.gaps.map((g, i) => (
                        <li key={i}>• {g.replace(/\*\*|\*/g, '')}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </Card>
            )}

            {(showModelAnswer || displayedEval) && (
              <Card className="bg-surface-muted/40">
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-cissp">
                  Gold-Standard Model Executive Answer
                </p>
                <MarkdownContent content={scenario.modelAnswer} />
              </Card>
            )}
          </div>
        </div>
      )}

      {/* ── LAB 2: ALE / SLE / ARO CALCULATOR ─────────────────────── */}
      {tab === 'risk' && (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card className="space-y-5">
            <h2 className="font-display text-lg font-bold text-ink">
              Quantitative Risk Inputs
            </h2>

            {[
              {
                label: 'Asset Value (AV)',
                val: fmtUsd(av),
                min: 50000,
                max: 2000000,
                step: 25000,
                num: av,
                set: setAv,
              },
              {
                label: 'Exposure Factor (EF %)',
                val: `${ef}%`,
                min: 5,
                max: 100,
                step: 5,
                num: ef,
                set: setEf,
              },
              {
                label: 'ARO Before Control (events / yr)',
                val: `${aroBefore}× / yr`,
                min: 0.05,
                max: 4,
                step: 0.05,
                num: aroBefore,
                set: setAroBefore,
              },
              {
                label: 'ARO After Control (events / yr)',
                val: `${aroAfter}× / yr`,
                min: 0,
                max: 2,
                step: 0.01,
                num: aroAfter,
                set: setAroAfter,
              },
              {
                label: 'Annual Cost of Safeguard (ACS)',
                val: fmtUsd(acs),
                min: 1000,
                max: 250000,
                step: 1000,
                num: acs,
                set: setAcs,
              },
            ].map((item) => (
              <div key={item.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-medium">
                  <span className="text-ink-secondary">{item.label}</span>
                  <span className="font-mono font-bold text-ink tabular-nums">{item.val}</span>
                </div>
                <input
                  type="range"
                  min={item.min}
                  max={item.max}
                  step={item.step}
                  value={item.num}
                  onChange={(e) => item.set(Number(e.target.value))}
                  className="w-full accent-cissp"
                />
              </div>
            ))}
          </Card>

          <Card className="flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <h2 className="font-display text-lg font-bold text-ink">
                Live Cost-Benefit Output
              </h2>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-surface-muted p-4">
                  <p className="text-[11px] font-medium text-ink-muted">SLE (AV × EF)</p>
                  <p className="mt-1 font-mono text-xl font-bold text-ink tabular-nums">
                    {fmtUsd(sle)}
                  </p>
                </div>
                <div className="rounded-xl bg-surface-muted p-4">
                  <p className="text-[11px] font-medium text-ink-muted">ALE Before (SLE × ARO₁)</p>
                  <p className="mt-1 font-mono text-xl font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                    {fmtUsd(aleBefore)}
                  </p>
                </div>
                <div className="rounded-xl bg-surface-muted p-4">
                  <p className="text-[11px] font-medium text-ink-muted">ALE After (SLE × ARO₂)</p>
                  <p className="mt-1 font-mono text-xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {fmtUsd(aleAfter)}
                  </p>
                </div>
                <div className="rounded-xl bg-surface-muted p-4">
                  <p className="text-[11px] font-medium text-ink-muted">Gross Loss Reduction</p>
                  <p className="mt-1 font-mono text-xl font-bold text-ink tabular-nums">
                    {fmtUsd(grossBenefit)}
                  </p>
                </div>
              </div>
            </div>

            <div
              className={`rounded-2xl border p-5 ${
                justified
                  ? 'border-emerald-500/30 bg-emerald-500/10'
                  : 'border-amber-500/30 bg-amber-500/10'
              }`}
            >
              <div className="flex items-center gap-2">
                {justified ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                ) : (
                  <AlertTriangle className="h-5 w-5 text-amber-600" />
                )}
                <p className="text-sm font-bold text-ink">
                  {justified
                    ? 'Control IS Financially Justified'
                    : 'Control Cost Exceeds Expected Savings'}
                </p>
              </div>
              <p className="mt-2 font-mono text-3xl font-extrabold tabular-nums text-ink">
                {safeguardValue >= 0 ? '+' : ''}
                {fmtUsd(safeguardValue)} / yr
              </p>
              <p className="mt-1.5 text-xs text-ink-secondary">
                Formula: <code>(ALE_before − ALE_after) − ACS</code>. On CISSP/CISM, remember
                exceptions apply when human safety or mandatory law overrides pure ROI.
              </p>
            </div>
          </Card>
        </div>
      )}

      {/* ── LAB 3: BCP / DRP TIMELINE ─────────────────────────────── */}
      {tab === 'bcdr' && (
        <Card className="space-y-6">
          <div>
            <h2 className="font-display text-lg font-bold text-ink">
              BCP / DRP Recovery Timeline Simulator
            </h2>
            <p className="text-xs text-ink-muted">
              Adjust RPO, RTO, WRT, and MTD to verify the golden inequality:{' '}
              <strong className="font-mono text-ink">RTO + WRT ≤ MTD</strong>
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'RPO (Max Data Loss)', val: rpo, set: setRpo, max: 24, color: 'accent-violet-600' },
              { label: 'RTO (IT Restore)', val: rto, set: setRto, max: 24, color: 'accent-cissp' },
              { label: 'WRT (Work Verify)', val: wrt, set: setWrt, max: 12, color: 'accent-amber-500' },
              { label: 'MTD (Max Outage)', val: mtd, set: setMtd, max: 30, color: 'accent-emerald-600' },
            ].map((s) => (
              <div key={s.label} className="rounded-xl border border-border bg-surface-muted/40 p-4">
                <div className="flex justify-between text-xs font-medium">
                  <span className="text-ink-secondary">{s.label}</span>
                  <span className="font-mono font-bold text-ink">{s.val}h</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={s.max}
                  value={s.val}
                  onChange={(e) => s.set(Number(e.target.value))}
                  className={`mt-2 w-full ${s.color}`}
                />
              </div>
            ))}
          </div>

          {/* Visual Timeline Bar */}
          <div className="rounded-2xl border border-border bg-surface-muted/40 p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-ink">Incident Timeline (T = 0)</span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-bold ${
                  bcdrOk
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                }`}
              >
                {bcdrOk ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
                RTO ({rto}h) + WRT ({wrt}h) = {totalOutage}h vs MTD ({mtd}h)
              </span>
            </div>

            <div className="flex h-12 w-full overflow-hidden rounded-xl border border-border text-[11px] font-bold text-white">
              <div
                style={{ width: `${Math.max(10, (rpo / (rpo + Math.max(totalOutage, mtd) + 2)) * 100)}%` }}
                className="flex items-center justify-center bg-violet-600 px-2"
              >
                RPO -{rpo}h
              </div>
              <div className="flex w-1 items-center justify-center bg-rose-600" title="Disaster Occurs" />
              <div
                style={{ width: `${Math.max(10, (rto / (rpo + Math.max(totalOutage, mtd) + 2)) * 100)}%` }}
                className="flex items-center justify-center bg-cissp px-2"
              >
                RTO +{rto}h
              </div>
              <div
                style={{ width: `${Math.max(8, (wrt / (rpo + Math.max(totalOutage, mtd) + 2)) * 100)}%` }}
                className="flex items-center justify-center bg-amber-500 px-2"
              >
                WRT +{wrt}h
              </div>
              <div className="flex flex-1 items-center justify-center bg-slate-300/60 text-ink-muted dark:bg-slate-800">
                {bcdrOk ? `Buffer: ${mtd - totalOutage}h` : `BREACH by ${totalOutage - mtd}h!`}
              </div>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-ink-secondary">
              {bcdrOk
                ? `Valid recovery design: Systems return in ${rto}h and business teams validate/reconcile within ${wrt}h, beating the ${mtd}h MTD limit with ${mtd - totalOutage}h safety buffer. Replicate data at least every ${rpo || '<1'}h to meet RPO.`
                : `Invalid recovery plan! Total business outage (${totalOutage}h) exceeds Maximum Tolerable Downtime (${mtd}h). Lowering RPO alone will NOT fix this—you must invest in faster failover (lower RTO) or streamlined data validation (lower WRT).`}
            </p>
          </div>
        </Card>
      )}

      {/* ── LAB 4: BELL-LAPADULA vs BIBA SIMULATOR ────────────────── */}
      {tab === 'models' && (
        <Card className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-ink">
                Bell-LaPadula vs Biba Access Matrix Simulator
              </h2>
              <p className="text-xs text-ink-muted">
                Test whether a Subject clearance can Read or Write an Object classification.
              </p>
            </div>
            <div className="flex rounded-xl border border-border bg-surface-muted p-1">
              <button
                type="button"
                onClick={() => setModelType('BLP')}
                className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
                  modelType === 'BLP' ? 'bg-cissp text-white' : 'text-ink-muted'
                }`}
              >
                Bell-LaPadula (Confidentiality)
              </button>
              <button
                type="button"
                onClick={() => setModelType('BIBA')}
                className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
                  modelType === 'BIBA' ? 'bg-cism text-white' : 'text-ink-muted'
                }`}
              >
                Biba (Integrity)
              </button>
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Subject Clearance / Integrity Level
              </label>
              <div className="grid grid-cols-2 gap-2">
                {LEVELS.map((lvl, idx) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setSubjLevel(idx)}
                    className={`cursor-pointer rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                      subjLevel === idx
                        ? 'border-ink bg-ink text-canvas'
                        : 'border-border bg-surface text-ink-secondary hover:bg-surface-muted'
                    }`}
                  >
                    {idx}: {lvl}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Object Classification / Integrity Level
              </label>
              <div className="grid grid-cols-2 gap-2">
                {LEVELS.map((lvl, idx) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setObjLevel(idx)}
                    className={`cursor-pointer rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                      objLevel === idx
                        ? 'border-cissp bg-cissp text-white'
                        : 'border-border bg-surface text-ink-secondary hover:bg-surface-muted'
                    }`}
                  >
                    {idx}: {lvl}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div
              className={`rounded-2xl border p-5 ${
                canRead
                  ? 'border-emerald-500/30 bg-emerald-500/10'
                  : 'border-rose-500/30 bg-rose-500/10'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                  READ Access ({LEVELS[subjLevel]} → {LEVELS[objLevel]})
                </span>
                {canRead ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                ) : (
                  <XCircle className="h-5 w-5 text-rose-600" />
                )}
              </div>
              <p className="mt-2 font-display text-2xl font-extrabold text-ink">
                {canRead ? 'ALLOWED' : 'DENIED'}
              </p>
              <p className="mt-1 text-xs text-ink-secondary">
                {modelType === 'BLP'
                  ? 'Simple Security Property: NO READ UP (prevents leaking higher secrets).'
                  : 'Simple Integrity Property: NO READ DOWN (prevents consuming untrusted data).'}
              </p>
            </div>

            <div
              className={`rounded-2xl border p-5 ${
                canWrite
                  ? 'border-emerald-500/30 bg-emerald-500/10'
                  : 'border-rose-500/30 bg-rose-500/10'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                  WRITE Access ({LEVELS[subjLevel]} → {LEVELS[objLevel]})
                </span>
                {canWrite ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                ) : (
                  <XCircle className="h-5 w-5 text-rose-600" />
                )}
              </div>
              <p className="mt-2 font-display text-2xl font-extrabold text-ink">
                {canWrite ? 'ALLOWED' : 'DENIED'}
              </p>
              <p className="mt-1 text-xs text-ink-secondary">
                {modelType === 'BLP'
                  ? '*-Property (Star): NO WRITE DOWN (stops classified leakage into lower tiers).'
                  : '*-Integrity Property: NO WRITE UP (stops low-integrity contamination of higher tiers).'}
              </p>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
};
