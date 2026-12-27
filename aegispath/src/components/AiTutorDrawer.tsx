import React, { useEffect, useRef, useState } from 'react';
import { Bot, Send, Sparkles, X, ExternalLink } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext.js';
import { api } from '../lib/api.js';
import type { ChatMessage, TutorPersona } from '../types/index.js';
import { MarkdownContent } from './MarkdownContent.js';
import { AiModePill, Button } from './Ui.js';

export const AiTutorDrawer: React.FC = () => {
  const {
    tutorDrawerOpen,
    closeTutorDrawer,
    tutorContext,
    state,
    aiConfig,
    setSettingsOpen,
    appendChatMessages,
    toast,
  } = useApp();
  const navigate = useNavigate();

  const [input, setInput] = useState('');
  const [persona, setPersona] = useState<TutorPersona>('manager');
  const [sending, setSending] = useState(false);
  const [localMessages, setLocalMessages] = useState<ChatMessage[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (tutorDrawerOpen) {
      if (tutorContext?.persona) setPersona(tutorContext.persona);
      if (tutorContext?.suggestedPrompt) setInput(tutorContext.suggestedPrompt);
      else setInput('');
      setLocalMessages([]);
    }
  }, [tutorDrawerOpen, tutorContext]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [localMessages, sending]);

  if (!tutorDrawerOpen || !state) return null;

  const sendPrompt = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    setSending(true);
    setInput('');
    const tempUser: ChatMessage = {
      id: `tmp_${Date.now()}`,
      role: 'user',
      content: trimmed,
      persona,
      contextLabel: tutorContext?.label,
      createdAt: new Date().toISOString(),
    };
    setLocalMessages((prev) => [...prev, tempUser]);

    try {
      const res = await api.aiChat(
        {
          message: trimmed,
          persona,
          contextLabel: tutorContext?.label,
          contextBody: tutorContext?.body,
          persist: true,
        },
        aiConfig
      );
      setLocalMessages((prev) => [...prev.slice(0, -1), res.userMsg, res.assistantMsg]);
      appendChatMessages([res.userMsg, res.assistantMsg]);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'AI Tutor request failed.', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex justify-end bg-slate-950/35 backdrop-blur-[1px]">
      <div className="flex h-full w-full max-w-md flex-col border-l border-border bg-surface shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-border p-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cissp-soft text-cissp">
                <Bot className="h-4 w-4" />
              </div>
              <div>
                <h3 className="font-display text-sm font-bold text-ink">AI Mentor Assistant</h3>
                <p className="text-[11px] text-ink-muted">Context-aware CISSP &amp; CISM coaching</p>
              </div>
            </div>
            <AiModePill
              status={state.aiStatus}
              compact
              onClick={() => setSettingsOpen(true)}
            />
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                closeTutorDrawer();
                navigate('/tutor');
              }}
              className="cursor-pointer rounded-lg p-1.5 text-ink-muted hover:bg-surface-muted hover:text-ink"
              title="Open full AI Mentor workspace"
            >
              <ExternalLink className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={closeTutorDrawer}
              className="cursor-pointer rounded-lg p-1.5 text-ink-muted hover:bg-surface-muted hover:text-ink"
              aria-label="Close AI Mentor"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Context banner */}
        {tutorContext && (
          <div className="border-b border-border bg-cissp-soft/45 px-4 py-2 text-xs text-ink-secondary">
            <span className="font-semibold text-cissp">Active Context:</span> {tutorContext.label}
          </div>
        )}

        {/* Persona strip */}
        <div className="flex gap-1.5 border-b border-border px-4 py-2">
          {(
            [
              ['manager', 'Manager'],
              ['socratic', 'Socratic'],
              ['comparator', 'Compare'],
              ['bridge', 'Bridge'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setPersona(id)}
              className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                persona === id
                  ? 'bg-ink text-canvas'
                  : 'bg-surface-muted text-ink-secondary hover:text-ink'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Messages */}
        <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto p-4">
          {localMessages.length === 0 && (
            <div className="space-y-3 py-6 text-center">
              <Sparkles className="mx-auto h-7 w-7 text-cissp/70" />
              <p className="text-sm font-medium text-ink">
                Ask anything about {tutorContext?.label ?? 'CISSP or CISM'}.
              </p>
              <div className="flex flex-wrap justify-center gap-1.5">
                {[
                  'Give me an exam trap to watch for here',
                  'Compare the CISSP vs CISM angle',
                  'Quiz me with a quick Socratic scenario',
                ].map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => void sendPrompt(chip)}
                    className="cursor-pointer rounded-full border border-border bg-surface-muted px-3 py-1 text-xs text-ink-secondary hover:border-cissp/40 hover:text-ink"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </div>
          )}

          {localMessages.map((m) => (
            <div
              key={m.id}
              className={`rounded-2xl px-3.5 py-2.5 ${
                m.role === 'user'
                  ? 'ml-8 bg-ink text-canvas'
                  : 'mr-3 border border-border bg-surface-muted/60 text-ink'
              }`}
            >
              {m.role === 'user' ? (
                <p className="text-sm whitespace-pre-wrap">{m.content}</p>
              ) : (
                <>
                  <MarkdownContent content={m.content} />
                  {m.aiMeta && (
                    <div className="mt-2 border-t border-border/60 pt-1.5 text-[10px] text-ink-muted">
                      {m.aiMeta.mode === 'live'
                        ? `Live ${m.aiMeta.provider} · ${m.aiMeta.model}${m.aiMeta.latencyMs ? ` (${m.aiMeta.latencyMs}ms)` : ''}`
                        : 'Built-in Local Study Engine'}
                    </div>
                  )}
                </>
              )}
            </div>
          ))}

          {sending && (
            <div className="mr-8 flex items-center gap-1.5 rounded-2xl border border-border bg-surface-muted/60 px-4 py-3">
              <span className="typing-dot h-2 w-2 rounded-full bg-cissp" />
              <span className="typing-dot h-2 w-2 rounded-full bg-cissp" />
              <span className="typing-dot h-2 w-2 rounded-full bg-cissp" />
            </div>
          )}
        </div>

        {/* Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendPrompt(input);
          }}
          className="border-t border-border p-3"
        >
          <div className="flex items-end gap-2">
            <textarea
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void sendPrompt(input);
                }
              }}
              placeholder="Ask your AI mentor…"
              className="flex-1 resize-none rounded-xl border border-border bg-surface-muted/60 px-3 py-2 text-sm text-ink outline-none focus:border-cissp"
            />
            <Button
              type="submit"
              variant="cissp"
              size="md"
              disabled={!input.trim() || sending}
              className="h-10 w-10 shrink-0 p-0"
              aria-label="Send message"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
