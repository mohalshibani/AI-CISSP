import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bot } from 'lucide-react';
import { CROSSWALK_MAPPINGS } from '../data/index.js';
import { useApp } from '../context/AppContext.js';
import { Button, Card, CertBadge, SectionHeader } from '../components/Ui.js';

export const CrosswalkPage: React.FC = () => {
  const { openTutorDrawer } = useApp();

  return (
    <div className="space-y-6">
      <SectionHeader
        title="CISSP ↔ CISM Crosswalk"
        subtitle="Many candidates earn both certifications within 60 days. See exact domain overlap and the mindset shift required moving from ISC2 to ISACA."
        action={
          <Button
            variant="cism"
            onClick={() =>
              openTutorDrawer({
                label: 'CISSP ↔ CISM Bridge Coach',
                persona: 'bridge',
                suggestedPrompt:
                  'I know CISSP well—what are the biggest mindset traps I must avoid on CISM?',
              })
            }
          >
            <Bot className="h-4 w-4" /> Ask Bridge Tutor
          </Button>
        }
      />

      {/* Side-by-side Exam Snapshot */}
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs uppercase tracking-wider text-ink-muted">
                <th className="py-2.5 pr-4">Dimension</th>
                <th className="px-4 py-2.5 text-cissp">ISC2 CISSP (Apr 2024 Outline)</th>
                <th className="px-4 py-2.5 text-cism">ISACA CISM (Nov 3, 2026 ECO)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-ink-secondary">
              <tr>
                <td className="py-3 pr-4 font-semibold text-ink">Primary Role Focus</td>
                <td className="px-4 py-3">Broad enterprise security architect &amp; risk advisor ("mile wide, inch deep")</td>
                <td className="px-4 py-3">Executive information security manager &amp; CISO reporting to the Board</td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-semibold text-ink">Exam Delivery</td>
                <td className="px-4 py-3">CAT Adaptive · 100–150 items · 3 hours · no going back</td>
                <td className="px-4 py-3">Linear CBT · 150 items · 4 hours · flag &amp; revisit allowed</td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-semibold text-ink">Scoring &amp; Pass Line</td>
                <td className="px-4 py-3 font-mono text-xs">200–1000 scale · Pass: <strong>700</strong></td>
                <td className="px-4 py-3 font-mono text-xs">200–800 scale · Pass: <strong>450</strong></td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-semibold text-ink">Domain Structure</td>
                <td className="px-4 py-3">8 domains (D1 16%, D2 10%, D3 13%, D4 13%, D5 13%, D6 12%, D7 13%, D8 10%)</td>
                <td className="px-4 py-3">4 domains (D1 18%, D2 20%, <strong>D3 33%</strong>, D4 29%)</td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-semibold text-ink">Biggest Gotcha</td>
                <td className="px-4 py-3">Deep technical breath (crypto, protocols, models, SDLC) paired with manager instinct</td>
                <td className="px-4 py-3">Pure governance ordering ("FIRST / BEST"), risk registers, TCO/budgets, Enterprise Architecture</td>
              </tr>
            </tbody>
          </table>
        </div>
      </Card>

      {/* Mapping Cards */}
      <div className="space-y-4">
        {CROSSWALK_MAPPINGS.map((row) => (
          <Card key={row.cismDomainId} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <CertBadge cert="CISM" />
                <h2 className="font-display text-lg font-bold text-ink">{row.cismTitle}</h2>
                <span className="rounded-full bg-cism-soft px-2.5 py-0.5 font-mono text-xs font-bold text-cism">
                  {row.cismWeight}%
                </span>
              </div>
              <Link
                to={`/learn/cism/${row.cismDomainId}`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-cism hover:underline"
              >
                Open CISM Domain <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              {row.cisspMappings.map((m) => (
                <div
                  key={m.domainId}
                  className="rounded-xl border border-border bg-surface-muted/45 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CertBadge cert="CISSP" />
                      <Link
                        to={`/learn/cissp/${m.domainId}`}
                        className="text-sm font-bold text-ink hover:text-cissp hover:underline"
                      >
                        {m.domainCode}: {m.title}
                      </Link>
                    </div>
                    <span className="font-mono text-xs font-bold text-cissp">
                      {m.overlapPercent}% overlap
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-border">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-cissp to-cism"
                      style={{ width: `${m.overlapPercent}%` }}
                    />
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed text-ink-secondary">
                    <strong className="text-ink">Mindset shift:</strong> {m.focusShift}
                  </p>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-teal-500/20 bg-cism-soft/50 px-4 py-2.5 text-xs text-ink-secondary">
              <strong className="text-cism">Fast-Track Tip:</strong> {row.transitionTip}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};
