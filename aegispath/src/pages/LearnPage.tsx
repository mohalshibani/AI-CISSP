import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeftRight, ArrowRight, BookOpen, CheckCircle2, Info, Search } from 'lucide-react';
import { ALL_DOMAINS, ALL_LESSONS } from '../data/index.js';
import { useApp } from '../context/AppContext.js';
import type { TrackFilter } from '../types/index.js';
import { Button, Card, CertBadge, SectionHeader } from '../components/Ui.js';

export const LearnPage: React.FC = () => {
  const { state } = useApp();
  const [searchParams] = useSearchParams();
  const initialCert = (searchParams.get('cert')?.toUpperCase() as TrackFilter) || state?.preferences.activeTrack || 'ALL';
  const [filter, setFilter] = useState<TrackFilter>(
    initialCert === 'CISSP' || initialCert === 'CISM' ? initialCert : 'ALL'
  );
  const [query, setQuery] = useState('');

  if (!state) return null;

  const filteredDomains = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_DOMAINS.filter((d) => {
      if (filter !== 'ALL' && d.cert !== filter) return false;
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        d.description.toLowerCase().includes(q) ||
        d.keyTopics.some((t) => t.toLowerCase().includes(q)) ||
        d.glossary.some((g) => g.term.toLowerCase().includes(q))
      );
    });
  }, [filter, query]);

  return (
    <div className="space-y-6">
      <SectionHeader
        title="CISSP & CISM Curriculum"
        subtitle="Explore all 12 official domains with structured executive lessons, comparison tables, glossaries, and exam mnemonics."
        action={
          <Link to="/crosswalk">
            <Button variant="secondary">
              <ArrowLeftRight className="h-4 w-4" /> CISSP ↔ CISM Crosswalk
            </Button>
          </Link>
        }
      />

      {/* Exam Outline Alert Banner */}
      <div className="grid gap-3 md:grid-cols-2">
        <div className="flex items-start gap-2.5 rounded-xl border border-blue-500/20 bg-cissp-soft/60 px-4 py-3 text-xs text-ink-secondary">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-cissp" />
          <div>
            <strong className="text-ink">CISSP Outline (April 15, 2024):</strong> 8 domains · CAT
            adaptive (100–150 items, 3 hrs, 700/1000 pass). ISC2 announced a future JTA refresh
            effective April 15, 2027.
          </div>
        </div>
        <div className="flex items-start gap-2.5 rounded-xl border border-teal-500/20 bg-cism-soft/60 px-4 py-3 text-xs text-ink-secondary">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-cism" />
          <div>
            <strong className="text-ink">CISM ECO (Effective Nov 3, 2026):</strong> D1 Governance
            18% (+1%, adds Enterprise Architecture), D2 Risk 20%, D3 Program 33% (adds InfoSec
            Architecture), D4 Incident 29%.
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-1.5 rounded-xl border border-border bg-surface p-1">
          {(['ALL', 'CISSP', 'CISM'] as TrackFilter[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setFilter(t)}
              className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                filter === t
                  ? t === 'CISSP'
                    ? 'bg-cissp text-white'
                    : t === 'CISM'
                      ? 'bg-cism text-white'
                      : 'bg-ink text-canvas'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              {t === 'ALL' ? 'All 12 Domains' : t === 'CISSP' ? 'CISSP (8)' : 'CISM (4)'}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search topics, terms, frameworks…"
            className="w-full rounded-xl border border-border bg-surface py-2 pl-9 pr-3 text-sm text-ink outline-none focus:border-cissp"
          />
        </div>
      </div>

      {/* Domain Cards Grid */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filteredDomains.map((domain) => {
          const domLessons = ALL_LESSONS.filter((l) => l.domainId === domain.id);
          const completedCount = domLessons.filter((l) =>
            state.completedLessonIds.includes(l.id)
          ).length;
          const pct = domLessons.length > 0 ? Math.round((completedCount / domLessons.length) * 100) : 0;

          return (
            <Link
              key={domain.id}
              to={`/learn/${domain.cert.toLowerCase()}/${domain.id}`}
              className="group block"
            >
              <Card className="flex h-full flex-col justify-between transition-all hover:border-border-strong hover:shadow-md">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CertBadge cert={domain.cert} />
                      <span className="font-mono text-xs font-semibold text-ink-muted">
                        {domain.code}
                      </span>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-mono text-xs font-bold tabular-nums ${
                        domain.cert === 'CISSP'
                          ? 'bg-cissp-soft text-cissp'
                          : 'bg-cism-soft text-cism'
                      }`}
                    >
                      {domain.weight}% weight
                    </span>
                  </div>

                  <h3 className="mt-3 font-display text-base font-bold text-ink group-hover:text-cissp">
                    {domain.title}
                  </h3>
                  <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-ink-secondary">
                    {domain.description}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {domain.keyTopics.slice(0, 3).map((topic) => (
                      <span
                        key={topic}
                        className="rounded-md bg-surface-muted px-2 py-0.5 text-[10px] font-medium text-ink-muted"
                      >
                        {topic}
                      </span>
                    ))}
                    {domain.keyTopics.length > 3 && (
                      <span className="rounded-md bg-surface-muted px-2 py-0.5 text-[10px] font-medium text-ink-muted">
                        +{domain.keyTopics.length - 3} more
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-5 border-t border-border pt-3">
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1 text-ink-muted">
                      {pct === 100 ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                      ) : (
                        <BookOpen className="h-3.5 w-3.5" />
                      )}
                      {completedCount}/{domLessons.length} lessons
                    </span>
                    <span className="font-semibold text-ink tabular-nums">{pct}%</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-surface-muted">
                    <div
                      className={`h-full rounded-full transition-all ${
                        domain.cert === 'CISSP' ? 'bg-cissp' : 'bg-cism'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="mt-2.5 flex items-center justify-between text-xs font-semibold text-ink-secondary group-hover:text-ink">
                    <span>Open Domain Module</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </div>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
};
