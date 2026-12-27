import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Bot,
  Scale,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext.js';
import { api } from '../lib/api.js';
import type { ChatMessage, TutorPersona } from '../types/index.js';
import { MarkdownContent } from '../components/MarkdownContent.js';
import { AiModePill, Button, Card, SectionHeader } from '../components/Ui.js';

const PERSONAS: {
  id: TutorPersona;
  title: string;
  desc: string;
  icon: React.FC<{ className?: string }>;
  starters: string[];
}[] = [
  {
    id: 'manager',
    title: 'Think Like a Manager',
    desc: 'Executive risk framing, safety first, governance accountability & exam-elimination mindset.',
    icon: ShieldCheck,
    starters: [
      'How do I think like a manager instead of a sysadmin on CISSP?',
      'Walk me through quantitative risk formulas (SLE, ALE, ROI).',
      'What are the top reasons CISM D3 Security Program questions feel tricky?',
    ],
  },
  {
    id: 'socratic',
    title: 'Socratic Examiner',
    desc: 'Tests your reasoning one probing scenario question at a time instead of giving answers outright.',
    icon: Sparkles,
    starters: [
      'Quiz me on Bell-LaPadula vs Biba vs Clark-Wilson.',
      'Give me a CISM Incident Management governance scenario.',
      'Challenge me on GDPR Data Controller vs Processor accountability.',
    ],
  },
  {
    id: 'comparator',
    title: 'Concept Comparator',
    desc: 'Crisp side-by-side comparison tables for frequently confused CISSP & CISM pairs.',
    icon: Scale,
    starters: [
      'Compare SAML 2.0 vs OAuth 2.0 vs OIDC',
      'Compare KRI vs KCI vs KPI for the Board',
      'Compare SOC 1 vs SOC 2 Type I/II vs SOC 3',
    ],
  },
  {
    id: 'bridge',
    title: 'CISSP ↔ CISM Bridge',
    desc: 'Translates technical CISSP mastery into ISACA executive governance & Nov 2026 ECO language.',
    icon: ArrowLeftRight,
    starters: [
      'What changed in the November 3, 2026 CISM Exam Content Outline?',
      'I know CISSP D1 & D7—how do I map that to CISM D2 & D4?',
      'Compare Governance vs Management in ISACA terms.',
    ],
  },
];

export const TutorPage: React.FC = () => {
  const {
    state,
    aiConfig,
    setSettingsOpen,
    appendChatMessages,
    clearChatHistory,
    toast,
  } = useApp();

  const [persona, setPersona] = useState<TutorPersona>('manager');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [optimistic, setOptimistic] = useState<ChatMessage | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [state?.chatMessages.length, optimistic, sending]);

  if (!state) return null;

  const activePersona = PERSONAS.find((p) => p.id === persona) ?? PERSONAS[0];
  const messages = optimistic
    ? [...state.chatMessages, optimistic]
    : state.chatMessages;

  const send = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    setSending(true);
    setInput('');
    setOptimistic({
      id: `opt_${Date.now()}`,
      role: 'user',
      content: trimmed,
      persona,
      createdAt: new Date().toISOString(),
    });

    try {
      const res = await api.aiChat(
        { message: trimmed, persona, persist: true },
        aiConfig
      );
      setOptimistic(null);
      appendChatMessages([res.userMsg, res.assistantMsg]);
    } catch (err) {
      setOptimistic(null);
      toast(err instanceof Error ? err.message : 'AI Mentor request failed.', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-5">
      <SectionHeader
        title="AI Mentor Hub"
        subtitle="Personal CISSP & CISM executive coach aware of your weakest domains and active study track."
        action={
          <div className="flex items-center gap-2">
            <AiModePill status={state.aiStatus} onClick={() => setSettingsOpen(true)} />
            {state.chatMessages.length > 0 && (
              <Button variant="secondary" size="sm" onClick={() => void clearChatHistory()}>
                <Trash2 className="h-3.5 w-3.5" /> Clear Chat
              </Button>
            )}
          </div>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[290px_1fr]">
        {/* Persona selector */}
        <div className="space-y-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            Coaching Mode
          </p>
          {PERSONAS.map((p) => {
            const Icon = p.icon;
            const active = persona === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setPersona(p.id)}
                className={`w-full cursor-pointer rounded-xl border p-3.5 text-left transition ${
                  active
                    ? 'border-cissp bg-cissp-soft/60 shadow-xs'
                    : 'border-border bg-surface hover:bg-surface-muted'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Icon className={`h-4 w-4 ${active ? 'text-cissp' : 'text-ink-muted'}`} />
                  <span className="text-sm font-bold text-ink">{p.title}</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-ink-secondary">{p.desc}</p>
              </button>
            );
          })}

          <Card className="bg-surface-muted/50 p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Your Live Weakest Areas
            </p>
            <ul className="mt-2 space-y-1 text-xs text-ink-secondary">
              {state.dashboard.weakestDomains.slice(0, 3).map((d) => (
                <li key={d.domainId} className="flex items-center justify-between">
                  <span>
                    {d.cert} {d.code} · {d.shortTitle}
                  </span>
                  <span className="font-mono font-semibold text-amber-600 dark:text-amber-400">
                    {d.masteryScore}%
                  </span>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => void send('Where should I focus my study time based on my weak domains?')}
              className="mt-3 w-full cursor-pointer rounded-lg border border-border bg-surface py-1.5 text-xs font-semibold text-cissp hover:bg-cissp-soft/50"
            >
              Ask AI for Targeted Advice
            </button>
          </Card>
        </div>

        {/* Chat Workspace */}
        <Card padded={false} className="flex h-[640px] flex-col overflow-hidden">
          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-cissp to-cism text-white shadow-md">
                  <Bot className="h-7 w-7" />
                </div>
                <h2 className="mt-4 font-display text-lg font-bold text-ink">
                  {activePersona.title} Mode Ready
                </h2>
                <p className="mt-1 max-w-md text-sm text-ink-secondary">{activePersona.desc}</p>
                <div className="mt-5 flex max-w-xl flex-wrap justify-center gap-2">
                  {activePersona.starters.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => void send(s)}
                      className="cursor-pointer rounded-full border border-border bg-surface-muted px-3.5 py-2 text-xs font-medium text-ink-secondary transition hover:border-cissp/40 hover:text-ink"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-4 py-3 ${
                      m.role === 'user'
                        ? 'bg-ink text-canvas'
                        : 'border border-border bg-surface-muted/50 text-ink'
                    }`}
                  >
                    {m.role === 'user' ? (
                      <p className="whitespace-pre-wrap text-sm">{m.content}</p>
                    ) : (
                      <>
                        <MarkdownContent content={m.content} />
                        <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-border/60 pt-1.5 text-[10px] text-ink-muted">
                          <span className="capitalize">{m.persona} mode</span>
                          {m.aiMeta && (
                            <span>
                              ·{' '}
                              {m.aiMeta.mode === 'live'
                                ? `Live ${m.aiMeta.provider} (${m.aiMeta.model}${m.aiMeta.latencyMs ? `, ${m.aiMeta.latencyMs}ms` : ''})`
                                : 'Built-in Local Study Engine'}
                            </span>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                </div>
              ))
            )}

            {sending && (
              <div className="flex justify-start">
                <div className="flex items-center gap-1.5 rounded-2xl border border-border bg-surface-muted/60 px-4 py-3">
                  <span className="typing-dot h-2 w-2 rounded-full bg-cissp" />
                  <span className="typing-dot h-2 w-2 rounded-full bg-cissp" />
                  <span className="typing-dot h-2 w-2 rounded-full bg-cissp" />
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Prompt Bar */}
          <div className="border-t border-border bg-surface p-3.5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void send(input);
              }}
              className="flex items-end gap-2.5"
            >
              <textarea
                rows={2}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void send(input);
                  }
                }}
                placeholder={`Ask ${activePersona.title} anything about CISSP or CISM… (Enter to send)`}
                className="flex-1 resize-none rounded-xl border border-border bg-surface-muted/50 px-3.5 py-2.5 text-sm text-ink outline-none focus:border-cissp"
              />
              <Button
                type="submit"
                variant="cissp"
                disabled={!input.trim() || sending}
                className="h-11 px-4"
              >
                <Send className="h-4 w-4" /> Send
              </Button>
            </form>
          </div>
        </Card>
      </div>
    </div>
  );
};
