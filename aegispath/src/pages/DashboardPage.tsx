import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  BookOpen,
  Bot,
  Calendar,
  ClipboardCheck,
  Flame,
  FlaskConical,
  Layers,
  Target,
  TrendingUp,
} from 'lucide-react';
import { useApp } from '../context/AppContext.js';
import { formatDaysUntil, getReadinessLabel } from '../lib/utils.js';
import { OnboardingBanner } from '../components/OnboardingBanner.js';
import { Button, Card, CertBadge, ProgressRing, SectionHeader } from '../components/Ui.js';

export const DashboardPage: React.FC = () => {
  const { state, updatePreferences, openTutorDrawer } = useApp();
  const navigate = useNavigate();
  const [editingDate, setEditingDate] = useState<'CISSP' | 'CISM' | null>(null);

  if (!state) return null;
  const { dashboard, preferences } = state;
  const track = preferences.activeTrack;

  const cisspDays = formatDaysUntil(preferences.cisspExamDate);
  const cismDays = formatDaysUntil(preferences.cismExamDate);

  const cisspDomains = dashboard.domainReadiness.filter((d) => d.cert === 'CISSP');
  const cismDomains = dashboard.domainReadiness.filter((d) => d.cert === 'CISM');

  const visibleWeak = dashboard.weakestDomains
    .filter((d) => track === 'ALL' || d.cert === track)
    .slice(0, 3);

  const cisspBand = getReadinessLabel(dashboard.cisspReadiness);
  const cismBand = getReadinessLabel(dashboard.cismReadiness);

  const barColor = (score: number, fallback: string) => {
    if (score >= 75) return '#059669';
    if (score >= 45) return fallback;
    return '#d97706';
  };

  return (
    <div className="space-y-6">
      <OnboardingBanner />

      <SectionHeader
        title="Executive Readiness Dashboard"
        subtitle="Track domain mastery weighted by official ISC2 CISSP (Apr 2024) and ISACA CISM (Nov 3, 2026) exam blueprints."
        action={
          <>
            <Button variant="secondary" onClick={() => navigate('/practice')}>
              <ClipboardCheck className="h-4 w-4" /> Start Practice Exam
            </Button>
            <Button
              variant="cissp"
              onClick={() =>
                openTutorDrawer({
                  label: 'Study Strategy Coach',
                  suggestedPrompt: 'Where should I focus my study time this week?',
                })
              }
            >
              <Bot className="h-4 w-4" /> Ask AI Where to Focus
            </Button>
          </>
        }
      />

      {/* Readiness Hero Cards */}
      <div className="grid gap-5 lg:grid-cols-2">
        {(track === 'ALL' || track === 'CISSP') && (
          <Card className="relative overflow-hidden">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <CertBadge cert="CISSP" />
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${cisspBand.bgClass} ${cisspBand.colorClass}`}
                  >
                    {cisspBand.label}
                  </span>
                </div>
                <h2 className="font-display text-xl font-bold text-ink">
                  ISC2 CISSP Readiness
                </h2>
                <p className="text-xs text-ink-secondary">
                  Projected CAT Score:{' '}
                  <strong className="font-mono text-sm text-ink tabular-nums">
                    {dashboard.cisspProjectedScore}
                  </strong>{' '}
                  <span className="text-ink-muted">/ 1000 (Pass: 700)</span>
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-ink-muted">
                  {editingDate === 'CISSP' ? (
                    <input
                      type="date"
                      autoFocus
                      defaultValue={preferences.cisspExamDate}
                      onBlur={(e) => {
                        if (e.target.value) {
                          void updatePreferences({ cisspExamDate: e.target.value });
                        }
                        setEditingDate(null);
                      }}
                      className="rounded-lg border border-border bg-surface px-2 py-1 text-xs text-ink"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => setEditingDate('CISSP')}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-surface-muted px-2.5 py-1 font-medium text-ink-secondary hover:text-ink"
                    >
                      <Calendar className="h-3.5 w-3.5 text-cissp" />
                      {cisspDays > 0 ? `${cisspDays} days left` : 'Exam date passed'} · edit
                    </button>
                  )}
                  <Link
                    to="/practice?cert=CISSP&mode=cat"
                    className="inline-flex items-center gap-1 font-semibold text-cissp hover:underline"
                  >
                    Launch CAT Sim <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>

              <ProgressRing
                value={dashboard.cisspReadiness}
                color="#2563eb"
                sublabel="READINESS"
              />
            </div>
          </Card>
        )}

        {(track === 'ALL' || track === 'CISM') && (
          <Card className="relative overflow-hidden">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <CertBadge cert="CISM" />
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${cismBand.bgClass} ${cismBand.colorClass}`}
                  >
                    {cismBand.label}
                  </span>
                </div>
                <h2 className="font-display text-xl font-bold text-ink">
                  ISACA CISM Readiness
                </h2>
                <p className="text-xs text-ink-secondary">
                  Projected Scaled Score:{' '}
                  <strong className="font-mono text-sm text-ink tabular-nums">
                    {dashboard.cismProjectedScore}
                  </strong>{' '}
                  <span className="text-ink-muted">/ 800 (Pass: 450)</span>
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-ink-muted">
                  {editingDate === 'CISM' ? (
                    <input
                      type="date"
                      autoFocus
                      defaultValue={preferences.cismExamDate}
                      onBlur={(e) => {
                        if (e.target.value) {
                          void updatePreferences({ cismExamDate: e.target.value });
                        }
                        setEditingDate(null);
                      }}
                      className="rounded-lg border border-border bg-surface px-2 py-1 text-xs text-ink"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => setEditingDate('CISM')}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-surface-muted px-2.5 py-1 font-medium text-ink-secondary hover:text-ink"
                    >
                      <Calendar className="h-3.5 w-3.5 text-cism" />
                      {cismDays > 0 ? `${cismDays} days left` : 'Exam date passed'} · edit
                    </button>
                  )}
                  <Link
                    to="/practice?cert=CISM&mode=timed"
                    className="inline-flex items-center gap-1 font-semibold text-cism hover:underline"
                  >
                    Timed Exam <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>

              <ProgressRing
                value={dashboard.cismReadiness}
                color="#0d9488"
                sublabel="READINESS"
              />
            </div>
          </Card>
        )}
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-cissp">
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-ink-muted">Lessons Complete</p>
            <p className="font-display text-xl font-bold tabular-nums text-ink">
              {dashboard.totalLessonsCompleted}
              <span className="text-sm font-normal text-ink-muted">/{dashboard.totalLessons}</span>
            </p>
          </div>
        </Card>

        <Card className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <Target className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-ink-muted">Quiz Accuracy</p>
            <p className="font-display text-xl font-bold tabular-nums text-ink">
              {dashboard.totalQuestionsAnswered > 0 ? `${dashboard.overallAccuracy}%` : '—'}
              <span className="ml-1 text-xs font-normal text-ink-muted">
                ({dashboard.totalQuestionsAnswered} Qs)
              </span>
            </p>
          </div>
        </Card>

        <Card className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-ink-muted">Cards Due Today</p>
            <p className="font-display text-xl font-bold tabular-nums text-ink">
              {dashboard.totalFlashcardsDue}
              <span className="ml-1 text-xs font-normal text-ink-muted">
                ({dashboard.totalFlashcardsMastered} mastered)
              </span>
            </p>
          </div>
        </Card>

        <Card className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-500/10 text-cism">
            <Flame className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-ink-muted">XP &amp; Scenarios</p>
            <p className="font-display text-xl font-bold tabular-nums text-ink">
              {dashboard.xpPoints}
              <span className="ml-1 text-xs font-normal text-ink-muted">
                XP · {dashboard.scenariosCompleted} labs
              </span>
            </p>
          </div>
        </Card>
      </div>

      {/* Domain Mastery Charts */}
      <div className="grid gap-5 lg:grid-cols-2">
        {(track === 'ALL' || track === 'CISSP') && (
          <Card>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-bold text-ink">
                  CISSP Domain Mastery
                </h3>
                <p className="text-xs text-ink-muted">8 Domains · April 2024 Official Weights</p>
              </div>
              <Link
                to="/learn?cert=CISSP"
                className="text-xs font-semibold text-cissp hover:underline"
              >
                Explore all →
              </Link>
            </div>
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={cisspDomains.map((d) => ({
                    name: `${d.code} (${d.weight}%)`,
                    score: d.masteryScore,
                    full: d.shortTitle,
                  }))}
                  layout="vertical"
                  margin={{ top: 0, right: 20, left: 6, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" horizontal={false} />
                  <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} unit="%" />
                  <YAxis dataKey="name" type="category" width={72} tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                  <Tooltip
                    formatter={(val: number, _n, item: { payload?: { full?: string } }) => [
                      `${val}% mastery`,
                      item.payload?.full ?? 'Domain',
                    ]}
                    contentStyle={{
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 10,
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="score" radius={[0, 6, 6, 0]} barSize={18}>
                    {cisspDomains.map((d) => (
                      <Cell key={d.domainId} fill={barColor(d.masteryScore, '#2563eb')} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        )}

        {(track === 'ALL' || track === 'CISM') && (
          <Card>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-bold text-ink">
                  CISM Domain Mastery
                </h3>
                <p className="text-xs text-ink-muted">4 Domains · Nov 3, 2026 ECO Weights</p>
              </div>
              <Link
                to="/learn?cert=CISM"
                className="text-xs font-semibold text-cism hover:underline"
              >
                Explore all →
              </Link>
            </div>
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={cismDomains.map((d) => ({
                    name: `${d.code} (${d.weight}%)`,
                    score: d.masteryScore,
                    full: d.shortTitle,
                  }))}
                  layout="vertical"
                  margin={{ top: 0, right: 20, left: 6, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" horizontal={false} />
                  <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} unit="%" />
                  <YAxis dataKey="name" type="category" width={72} tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                  <Tooltip
                    formatter={(val: number, _n, item: { payload?: { full?: string } }) => [
                      `${val}% mastery`,
                      item.payload?.full ?? 'Domain',
                    ]}
                    contentStyle={{
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 10,
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="score" radius={[0, 6, 6, 0]} barSize={28}>
                    {cismDomains.map((d) => (
                      <Cell key={d.domainId} fill={barColor(d.masteryScore, '#0d9488')} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        )}
      </div>

      {/* Bottom Row: Priority Weak Domains + Score Trend */}
      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-ink">
                Highest-Impact Priority Domains
              </h3>
              <p className="text-xs text-ink-muted">
                Ranked by exam weight × mastery gap for fastest readiness gain
              </p>
            </div>
            <Link to="/labs" className="inline-flex items-center gap-1 text-xs font-semibold text-cissp hover:underline">
              <FlaskConical className="h-3.5 w-3.5" /> Open Labs
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {visibleWeak.map((dom) => (
              <div
                key={dom.domainId}
                className="flex flex-col justify-between rounded-xl border border-border bg-surface-muted/45 p-4 transition hover:border-border-strong"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <CertBadge cert={dom.cert} />
                    <span className="font-mono text-xs font-semibold text-ink-muted">
                      {dom.weight}%
                    </span>
                  </div>
                  <h4 className="mt-2.5 text-sm font-bold text-ink">
                    {dom.code}: {dom.shortTitle}
                  </h4>
                  <p className="mt-1 text-xs text-ink-muted tabular-nums">
                    {dom.masteryScore}% mastery · {dom.lessonsCompleted}/{dom.lessonsTotal} lessons
                  </p>
                </div>
                <div className="mt-4 flex gap-2">
                  <Link
                    to={`/learn/${dom.cert.toLowerCase()}/${dom.domainId}`}
                    className="flex-1 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-center text-xs font-medium text-ink hover:bg-surface-muted"
                  >
                    Study
                  </Link>
                  <Link
                    to={`/practice?cert=${dom.cert}&domain=${dom.domainId}`}
                    className="flex-1 rounded-lg bg-ink px-2.5 py-1.5 text-center text-xs font-medium text-canvas hover:opacity-90"
                  >
                    Drill
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 font-display text-base font-bold text-ink">
              <TrendingUp className="h-4 w-4 text-emerald-600" /> Score Trend
            </h3>
            <span className="text-[11px] text-ink-muted">Recent attempts</span>
          </div>
          {dashboard.scoreTrend.length > 0 ? (
            <div className="h-[190px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dashboard.scoreTrend}>
                  <defs>
                    <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                  <XAxis dataKey="label" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: 'var(--text-muted)' }} unit="%" />
                  <Tooltip
                    formatter={(val: number) => [`${val}%`, 'Accuracy']}
                    contentStyle={{
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 10,
                      fontSize: 12,
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="accuracy"
                    stroke="#2563eb"
                    strokeWidth={2.5}
                    fill="url(#scoreGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex h-[190px] flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface-muted/40 px-4 text-center">
              <ClipboardCheck className="h-6 w-6 text-ink-muted" />
              <p className="mt-2 text-xs font-medium text-ink-secondary">
                No quiz attempts logged yet
              </p>
              <Link
                to="/practice"
                className="mt-2 text-xs font-semibold text-cissp hover:underline"
              >
                Take your first diagnostic →
              </Link>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};
