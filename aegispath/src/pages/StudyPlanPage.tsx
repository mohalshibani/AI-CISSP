import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  FlaskConical,
  Layers,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { api } from '../lib/api.js';
import { useApp } from '../context/AppContext.js';
import type { CertTrack, StudyPlanMilestone } from '../types/index.js';
import { Button, Card, CertBadge, SectionHeader } from '../components/Ui.js';

export const StudyPlanPage: React.FC = () => {
  const { state, aiConfig, setStudyPlan, toast } = useApp();

  const [targetCert, setTargetCert] = useState<CertTrack | 'BOTH'>(
    state?.preferences.activeTrack === 'CISSP'
      ? 'CISSP'
      : state?.preferences.activeTrack === 'CISM'
        ? 'CISM'
        : 'BOTH'
  );
  const [examDate, setExamDate] = useState(
    state?.preferences.cisspExamDate || '2027-03-15'
  );
  const [hoursPerWeek, setHoursPerWeek] = useState(10);
  const [experienceLevel, setExperienceLevel] = useState('Security Analyst / Engineer (3–5 yrs)');
  const [generating, setGenerating] = useState(false);

  if (!state) return null;

  const plan = state.studyPlan;

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    try {
      const res = await api.aiGenerateStudyPlan(
        { targetCert, examDate, hoursPerWeek, experienceLevel },
        aiConfig
      );
      setStudyPlan(res.studyPlan);
      toast('Personalized study roadmap generated & saved!', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to generate study plan.', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleToggleMilestone = async (milestone: StudyPlanMilestone) => {
    try {
      const res = await api.toggleMilestone(milestone.id, !milestone.completed);
      setStudyPlan(res.studyPlan);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not update milestone.', 'error');
    }
  };

  const totalMilestones = plan
    ? plan.weeks.reduce((sum, w) => sum + w.milestones.length, 0)
    : 0;
  const completedMilestones = plan
    ? plan.weeks.reduce(
        (sum, w) => sum + w.milestones.filter((m) => m.completed).length,
        0
      )
    : 0;
  const progressPct =
    totalMilestones > 0 ? Math.round((completedMilestones / totalMilestones) * 100) : 0;

  const typeIcon = (t: StudyPlanMilestone['type']) => {
    if (t === 'lesson') return BookOpen;
    if (t === 'quiz') return ClipboardCheck;
    if (t === 'flashcards') return Layers;
    if (t === 'lab') return FlaskConical;
    return CalendarCheck;
  };

  const milestoneLink = (m: StudyPlanMilestone) => {
    if (m.type === 'lesson' && m.domainId && m.cert !== 'BOTH') {
      return `/learn/${m.cert.toLowerCase()}/${m.domainId}`;
    }
    if (m.type === 'quiz') {
      return m.domainId && m.cert !== 'BOTH'
        ? `/practice?cert=${m.cert}&domain=${m.domainId}`
        : '/practice';
    }
    if (m.type === 'flashcards') return '/flashcards';
    if (m.type === 'lab') return '/labs';
    return '/practice';
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="AI Personalized Study Plan"
        subtitle="Tailored week-by-week roadmap prioritizing your weakest domains and official ISC2 CISSP / ISACA CISM exam weights."
      />

      {/* Generator Form */}
      <Card>
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-cissp" />
          <h2 className="font-display text-base font-bold text-ink">
            {plan ? 'Regenerate Roadmap' : 'Build Your Custom Study Plan'}
          </h2>
        </div>
        <form onSubmit={(e) => void handleGenerate(e)} className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="mb-1 block text-xs font-medium text-ink">Target Certification</label>
            <select
              value={targetCert}
              onChange={(e) => setTargetCert(e.target.value as CertTrack | 'BOTH')}
              className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-xs text-ink"
            >
              <option value="BOTH">Both CISSP + CISM</option>
              <option value="CISSP">CISSP Only (ISC2)</option>
              <option value="CISM">CISM Only (ISACA)</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-ink">Target Exam Date</label>
            <input
              type="date"
              required
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
              className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-xs text-ink"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-ink">
              Hours / Week ({hoursPerWeek}h)
            </label>
            <input
              type="range"
              min={4}
              max={30}
              value={hoursPerWeek}
              onChange={(e) => setHoursPerWeek(Number(e.target.value))}
              className="mt-2 w-full accent-cissp"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-ink">Background</label>
            <select
              value={experienceLevel}
              onChange={(e) => setExperienceLevel(e.target.value)}
              className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-xs text-ink"
            >
              <option>Career Switcher / New to Security</option>
              <option>SysAdmin / Network Engineer</option>
              <option>Security Analyst / Engineer (3–5 yrs)</option>
              <option>Security Manager / Director (5+ yrs)</option>
            </select>
          </div>
          <div className="flex items-end">
            <Button type="submit" variant="cissp" className="w-full" disabled={generating}>
              {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              Generate Plan
            </Button>
          </div>
        </form>
      </Card>

      {/* Active Plan */}
      {plan ? (
        <div className="space-y-4">
          <Card className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <CertBadge cert={plan.targetCert} />
                <span className="text-xs text-ink-muted">
                  Exam target: <strong className="text-ink">{plan.examDate}</strong> ·{' '}
                  {plan.hoursPerWeek} hrs/week
                </span>
              </div>
              <h2 className="mt-1.5 font-display text-xl font-bold text-ink">{plan.title}</h2>
              <p className="text-xs text-ink-muted">
                Generated by{' '}
                {plan.aiMeta.mode === 'live'
                  ? `Live ${plan.aiMeta.provider} (${plan.aiMeta.model})`
                  : 'Built-in Adaptive Study Planner'}
              </p>
            </div>
            <div className="w-full sm:w-56">
              <div className="mb-1 flex justify-between text-xs font-semibold tabular-nums">
                <span className="text-ink-secondary">Roadmap Progress</span>
                <span className="text-cissp">
                  {completedMilestones}/{totalMilestones} ({progressPct}%)
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-surface-muted">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-cissp to-cism transition-all"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            {plan.weeks.map((week) => {
              const wDone = week.milestones.filter((m) => m.completed).length;
              return (
                <Card key={week.weekNumber} className="flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-xs font-bold uppercase tracking-wider text-cissp">
                        Week {week.weekNumber} · {week.focusHours} hrs
                      </span>
                      <h3 className="mt-0.5 font-display text-base font-bold text-ink">
                        {week.theme}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                        {week.summary}
                      </p>
                    </div>
                    <span className="rounded-full bg-surface-muted px-2.5 py-0.5 font-mono text-xs font-semibold text-ink-muted tabular-nums">
                      {wDone}/{week.milestones.length}
                    </span>
                  </div>

                  <div className="space-y-2 border-t border-border pt-3">
                    {week.milestones.map((m) => {
                      const Icon = typeIcon(m.type);
                      return (
                        <div
                          key={m.id}
                          className={`flex items-start gap-2.5 rounded-xl border p-2.5 transition ${
                            m.completed
                              ? 'border-emerald-500/25 bg-emerald-500/5'
                              : 'border-border bg-surface-muted/35'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => void handleToggleMilestone(m)}
                            className="mt-0.5 shrink-0 cursor-pointer"
                            aria-label="Toggle milestone"
                          >
                            {m.completed ? (
                              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                            ) : (
                              <Circle className="h-4 w-4 text-ink-muted hover:text-cissp" />
                            )}
                          </button>
                          <div className="min-w-0 flex-1">
                            <p
                              className={`text-xs font-medium leading-snug ${
                                m.completed ? 'line-through text-ink-muted' : 'text-ink'
                              }`}
                            >
                              {m.title}
                            </p>
                            <div className="mt-1 flex items-center gap-2 text-[10px] text-ink-muted">
                              <span className="inline-flex items-center gap-1 capitalize">
                                <Icon className="h-3 w-3" /> {m.type}
                              </span>
                              <span>· ~{m.estimatedMinutes} min</span>
                            </div>
                          </div>
                          <Link
                            to={milestoneLink(m)}
                            className="shrink-0 rounded-lg border border-border bg-surface px-2 py-1 text-[10px] font-semibold text-cissp hover:bg-cissp-soft"
                          >
                            Open
                          </Link>
                        </div>
                      );
                    })}
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      ) : (
        <Card className="py-12 text-center">
          <CalendarCheck className="mx-auto h-10 w-10 text-cissp/60" />
          <h3 className="mt-3 font-display text-lg font-bold text-ink">
            No study roadmap yet
          </h3>
          <p className="mx-auto mt-1 max-w-md text-sm text-ink-secondary">
            Pick your target exam date and weekly hours above—AegisPath will generate an adaptive
            week-by-week schedule weighted toward your weakest high-value domains.
          </p>
        </Card>
      )}
    </div>
  );
};
