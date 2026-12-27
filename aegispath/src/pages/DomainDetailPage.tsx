import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Bot,
  Calculator,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  Lightbulb,
  Sparkles,
} from 'lucide-react';
import { ALL_LESSONS, getDomainById } from '../data/index.js';
import { useApp } from '../context/AppContext.js';
import { Button, Card, CertBadge, DifficultyBadge } from '../components/Ui.js';

export const DomainDetailPage: React.FC = () => {
  const { domainId } = useParams<{ cert: string; domainId: string }>();
  const { state, toggleLesson, openTutorDrawer } = useApp();
  const domain = domainId ? getDomainById(domainId) : undefined;
  const lessons = useMemo(
    () => ALL_LESSONS.filter((l) => l.domainId === domainId).sort((a, b) => a.order - b.order),
    [domainId]
  );

  const [activeTab, setActiveTab] = useState<'lessons' | 'glossary' | 'mnemonics'>('lessons');
  const [selectedLessonId, setSelectedLessonId] = useState<string>(lessons[0]?.id ?? '');

  if (!state || !domain) {
    return (
      <Card className="py-16 text-center">
        <p className="text-sm text-ink-secondary">Domain not found.</p>
        <Link to="/learn" className="mt-3 inline-block text-sm font-semibold text-cissp">
          ← Back to Curriculum
        </Link>
      </Card>
    );
  }

  const currentLesson =
    lessons.find((l) => l.id === selectedLessonId) ?? lessons[0];
  const currentIdx = lessons.findIndex((l) => l.id === currentLesson?.id);
  const completedSet = new Set(state.completedLessonIds);
  const isCurrentDone = currentLesson ? completedSet.has(currentLesson.id) : false;

  const calloutStyle = (type: 'mindset' | 'trap' | 'formula' | 'note') => {
    if (type === 'trap') {
      return {
        cls: 'border-amber-500/30 bg-amber-500/10 text-amber-900 dark:text-amber-200',
        icon: AlertTriangle,
      };
    }
    if (type === 'formula') {
      return {
        cls: 'border-indigo-500/30 bg-indigo-500/10 text-indigo-950 dark:text-indigo-200',
        icon: Calculator,
      };
    }
    if (type === 'mindset') {
      return {
        cls: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-950 dark:text-emerald-200',
        icon: Lightbulb,
      };
    }
    return {
      cls: 'border-blue-500/30 bg-cissp-soft/80 text-ink',
      icon: Sparkles,
    };
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/learn"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" /> All Domains
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <Link to={`/practice?cert=${domain.cert}&domain=${domain.id}`}>
            <Button variant="secondary" size="sm">
              <ClipboardCheck className="h-3.5 w-3.5" /> Drill This Domain
            </Button>
          </Link>
          <Button
            variant={domain.cert === 'CISSP' ? 'cissp' : 'cism'}
            size="sm"
            onClick={() =>
              openTutorDrawer({
                label: `${domain.cert} ${domain.code}: ${currentLesson?.title ?? domain.shortTitle}`,
                body: currentLesson
                  ? `${currentLesson.summary} Exam tip: ${currentLesson.examTip}`
                  : domain.description,
                suggestedPrompt: `Quiz me on a realistic exam trap from ${currentLesson?.title ?? domain.shortTitle}`,
              })
            }
          >
            <Bot className="h-3.5 w-3.5" /> Ask AI Tutor
          </Button>
        </div>
      </div>

      {/* Domain Header */}
      <Card>
        <div className="flex flex-wrap items-center gap-2">
          <CertBadge cert={domain.cert} />
          <span className="font-mono text-xs font-bold text-ink-muted">{domain.code}</span>
          <span className="rounded-full bg-surface-muted px-2.5 py-0.5 font-mono text-xs font-semibold text-ink">
            {domain.weight}% Official Exam Weight
          </span>
        </div>
        <h1 className="mt-2 font-display text-2xl font-bold text-ink">{domain.title}</h1>
        <p className="mt-1.5 max-w-4xl text-sm leading-relaxed text-ink-secondary">
          {domain.description}
        </p>
        {domain.previousWeightNote && (
          <p className="mt-2 text-xs font-medium text-cissp">{domain.previousWeightNote}</p>
        )}
        <div className="mt-4 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-950 dark:text-emerald-200">
          <span className="font-semibold">Think Like a Manager:</span> {domain.mindsetSummary}
        </div>
      </Card>

      {/* Sub-navigation tabs */}
      <div className="flex gap-1.5 border-b border-border pb-2">
        {(
          [
            ['lessons', `Lessons (${lessons.length})`],
            ['glossary', `Key Terms (${domain.glossary.length})`],
            ['mnemonics', `Mnemonics & Hacks (${domain.mnemonics.length})`],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold transition ${
              activeTab === id
                ? 'bg-ink text-canvas'
                : 'text-ink-secondary hover:bg-surface-muted hover:text-ink'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {activeTab === 'lessons' && currentLesson && (
        <div className="grid gap-6 lg:grid-cols-[290px_1fr]">
          {/* Lesson Sidebar */}
          <div className="space-y-2">
            {lessons.map((l) => {
              const active = l.id === currentLesson.id;
              const done = completedSet.has(l.id);
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setSelectedLessonId(l.id)}
                  className={`flex w-full cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                    active
                      ? 'border-cissp bg-cissp-soft/60 shadow-xs'
                      : 'border-border bg-surface hover:bg-surface-muted'
                  }`}
                >
                  {done ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                  ) : (
                    <Circle className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                      Lesson {l.order} · {l.readMinutes} min
                    </p>
                    <p className="mt-0.5 text-sm font-semibold leading-snug text-ink">{l.title}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Lesson Body */}
          <Card className="p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <DifficultyBadge difficulty={currentLesson.difficulty} />
                  <span className="text-xs text-ink-muted">
                    {currentLesson.readMinutes} min read
                  </span>
                </div>
                <h2 className="font-display text-xl font-bold text-ink sm:text-2xl">
                  {currentLesson.title}
                </h2>
                <p className="text-sm text-ink-secondary">{currentLesson.summary}</p>
              </div>
              <Button
                variant={isCurrentDone ? 'secondary' : domain.cert === 'CISSP' ? 'cissp' : 'cism'}
                size="sm"
                onClick={() => void toggleLesson(currentLesson.id, !isCurrentDone)}
              >
                <CheckCircle2 className="h-4 w-4" />
                {isCurrentDone ? 'Completed' : 'Mark Complete (+40 XP)'}
              </Button>
            </div>

            <div className="mt-6 space-y-6">
              {currentLesson.sections.map((sec, si) => (
                <section key={si} className="space-y-3">
                  <h3 className="font-display text-base font-bold text-ink sm:text-lg">
                    {sec.heading}
                  </h3>
                  <p className="text-sm leading-relaxed text-ink-secondary">{sec.body}</p>

                  {sec.keyPoints && (
                    <ul className="space-y-1.5 rounded-xl border border-border bg-surface-muted/40 p-4 text-sm text-ink-secondary">
                      {sec.keyPoints.map((kp, ki) => (
                        <li key={ki} className="flex items-start gap-2.5">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cissp" />
                          <span className="leading-relaxed">{kp}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {sec.table && (
                    <div className="overflow-x-auto rounded-xl border border-border">
                      <table className="w-full text-left text-xs sm:text-sm">
                        <thead className="bg-surface-muted text-ink">
                          <tr>
                            {sec.table.headers.map((h, hi) => (
                              <th key={hi} className="border-b border-border px-4 py-2.5 font-semibold">
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border bg-surface text-ink-secondary">
                          {sec.table.rows.map((row, ri) => (
                            <tr key={ri}>
                              {row.map((cell, ci) => (
                                <td key={ci} className="px-4 py-2.5 align-top leading-relaxed">
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {sec.callout && (() => {
                    const style = calloutStyle(sec.callout.type);
                    const Icon = style.icon;
                    return (
                      <div className={`flex items-start gap-3 rounded-xl border p-4 text-sm ${style.cls}`}>
                        <Icon className="mt-0.5 h-4 w-4 shrink-0" />
                        <div>
                          <p className="font-semibold">{sec.callout.title}</p>
                          <p className="mt-1 leading-relaxed opacity-90">{sec.callout.content}</p>
                        </div>
                      </div>
                    );
                  })()}
                </section>
              ))}

              {/* Lesson Exam Tip Footer */}
              <div className="rounded-xl border border-cissp/25 bg-cissp-soft/60 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-cissp">
                  Key Exam Takeaway
                </p>
                <p className="mt-1 text-sm font-medium text-ink">{currentLesson.examTip}</p>
              </div>
            </div>

            {/* Navigation Footer */}
            <div className="mt-8 flex items-center justify-between border-t border-border pt-4">
              <Button
                variant="secondary"
                size="sm"
                disabled={currentIdx <= 0}
                onClick={() => setSelectedLessonId(lessons[currentIdx - 1].id)}
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Previous Lesson
              </Button>
              {currentIdx < lessons.length - 1 ? (
                <Button
                  variant={domain.cert === 'CISSP' ? 'cissp' : 'cism'}
                  size="sm"
                  onClick={() => setSelectedLessonId(lessons[currentIdx + 1].id)}
                >
                  Next Lesson <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              ) : (
                <Link to={`/practice?cert=${domain.cert}&domain=${domain.id}`}>
                  <Button variant="primary" size="sm">
                    <BookOpen className="h-3.5 w-3.5" /> Test Your Mastery
                  </Button>
                </Link>
              )}
            </div>
          </Card>
        </div>
      )}

      {activeTab === 'glossary' && (
        <div className="grid gap-3 md:grid-cols-2">
          {domain.glossary.map((g) => (
            <Card key={g.term} className="space-y-1.5">
              <h3 className="font-display text-sm font-bold text-ink">{g.term}</h3>
              <p className="text-sm leading-relaxed text-ink-secondary">{g.definition}</p>
            </Card>
          ))}
        </div>
      )}

      {activeTab === 'mnemonics' && (
        <div className="grid gap-4 md:grid-cols-2">
          {domain.mnemonics.map((m) => (
            <Card key={m.title} className="space-y-2.5">
              <span className="inline-block rounded-lg bg-amber-500/15 px-2.5 py-1 font-mono text-xs font-bold text-amber-700 dark:text-amber-300">
                {m.acronym}
              </span>
              <h3 className="font-display text-base font-bold text-ink">{m.title}</h3>
              <p className="text-sm leading-relaxed text-ink-secondary">{m.breakdown}</p>
              <p className="border-t border-border pt-2 text-xs font-medium text-cissp">
                Exam Tip: {m.examTip}
              </p>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
