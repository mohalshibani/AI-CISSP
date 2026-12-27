import { getDomainById } from '../src/data/index.js';
import type {
  AiClientConfig,
  AiMeta,
  AiProvider,
  AiStatusResponse,
  CertTrack,
  Difficulty,
  Flashcard,
  Question,
  ScenarioEvaluation,
  StudyPlan,
  TutorPersona,
} from '../src/types/index.js';
import {
  builtInChatReply,
  builtInExplainQuestion,
  builtInGenerateFlashcards,
  builtInGenerateQuestion,
  builtInGenerateStudyPlan,
  builtInGradeScenario,
} from './builtInTutor.js';

interface ResolvedProvider {
  mode: 'live' | 'builtin';
  provider: AiProvider;
  apiKey?: string;
  model: string;
  baseUrl?: string;
}

const DEFAULT_MODELS: Record<AiProvider, string> = {
  builtin: 'aegispath-local-engine-v1',
  gemini: 'gemini-2.5-flash',
  openai: 'gpt-4o-mini',
  anthropic: 'claude-sonnet-4-20250514',
};

function getServerConfiguredProvider(): ResolvedProvider | null {
  const forced = process.env.AI_PROVIDER?.toLowerCase();

  if ((forced === 'gemini' || !forced) && process.env.GEMINI_API_KEY) {
    return {
      mode: 'live',
      provider: 'gemini',
      apiKey: process.env.GEMINI_API_KEY,
      model: process.env.GEMINI_MODEL || DEFAULT_MODELS.gemini,
    };
  }
  if ((forced === 'openai' || !forced) && process.env.OPENAI_API_KEY) {
    return {
      mode: 'live',
      provider: 'openai',
      apiKey: process.env.OPENAI_API_KEY,
      model: process.env.OPENAI_MODEL || DEFAULT_MODELS.openai,
      baseUrl: process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1',
    };
  }
  if ((forced === 'anthropic' || !forced) && process.env.ANTHROPIC_API_KEY) {
    return {
      mode: 'live',
      provider: 'anthropic',
      apiKey: process.env.ANTHROPIC_API_KEY,
      model: process.env.ANTHROPIC_MODEL || DEFAULT_MODELS.anthropic,
    };
  }
  return null;
}

export function resolveAiProvider(headerRaw?: string): ResolvedProvider {
  const serverCfg = getServerConfiguredProvider();

  if (headerRaw) {
    try {
      const parsed = JSON.parse(headerRaw) as Partial<AiClientConfig>;
      if (parsed.provider === 'builtin') {
        return { mode: 'builtin', provider: 'builtin', model: DEFAULT_MODELS.builtin };
      }
      if (
        parsed.provider === 'gemini' ||
        parsed.provider === 'openai' ||
        parsed.provider === 'anthropic'
      ) {
        const isLocalOllama =
          parsed.provider === 'openai' &&
          typeof parsed.baseUrl === 'string' &&
          (parsed.baseUrl.includes('localhost') || parsed.baseUrl.includes('127.0.0.1'));

        if (parsed.apiKey?.trim() || isLocalOllama) {
          return {
            mode: 'live',
            provider: parsed.provider,
            apiKey: parsed.apiKey?.trim() || (isLocalOllama ? 'ollama' : undefined),
            model: parsed.model?.trim() || DEFAULT_MODELS[parsed.provider],
            baseUrl: parsed.baseUrl?.trim() || undefined,
          };
        }
        if (serverCfg && serverCfg.provider === parsed.provider) {
          return {
            ...serverCfg,
            model: parsed.model?.trim() || serverCfg.model,
          };
        }
      }
    } catch {
      // ignore malformed client config header
    }
  }

  if (serverCfg) return serverCfg;

  return { mode: 'builtin', provider: 'builtin', model: DEFAULT_MODELS.builtin };
}

export function getAiStatus(headerRaw?: string): AiStatusResponse {
  const resolved = resolveAiProvider(headerRaw);
  const serverCfg = getServerConfiguredProvider();
  const providerLabelMap: Record<AiProvider, string> = {
    builtin: 'Built-in Engine · Local Mode',
    gemini: `Live AI · Gemini (${resolved.model})`,
    openai: resolved.baseUrl?.includes('localhost') || resolved.baseUrl?.includes('127.0.0.1')
      ? `Live AI · Local OpenAI/Ollama (${resolved.model})`
      : `Live AI · OpenAI (${resolved.model})`,
    anthropic: `Live AI · Claude (${resolved.model})`,
  };

  return {
    activeMode: resolved.mode,
    provider: resolved.provider,
    model: resolved.model,
    serverConfigured: Boolean(serverCfg),
    serverProvider: serverCfg?.provider ?? null,
    serverModel: serverCfg?.model ?? null,
    label: providerLabelMap[resolved.provider],
  };
}

async function callLiveLlm(
  cfg: ResolvedProvider,
  systemPrompt: string,
  userPrompt: string,
  options?: { jsonMode?: boolean; maxTokens?: number }
): Promise<{ text: string; latencyMs: number }> {
  const started = Date.now();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 35000);

  try {
    if (cfg.provider === 'gemini') {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        cfg.model
      )}:generateContent?key=${encodeURIComponent(cfg.apiKey ?? '')}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: options?.maxTokens ?? 1600,
            ...(options?.jsonMode ? { responseMimeType: 'application/json' } : {}),
          },
        }),
      });
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`Gemini API ${res.status}: ${errText.slice(0, 220)}`);
      }
      const data = (await res.json()) as {
        candidates?: { content?: { parts?: { text?: string }[] } }[];
      };
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
      if (!text) throw new Error('Gemini returned an empty response.');
      return { text, latencyMs: Date.now() - started };
    }

    if (cfg.provider === 'openai') {
      const base = (cfg.baseUrl || 'https://api.openai.com/v1').replace(/\/+$/, '');
      const url = `${base}/chat/completions`;
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(cfg.apiKey ? { Authorization: `Bearer ${cfg.apiKey}` } : {}),
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: cfg.model,
          temperature: 0.4,
          max_tokens: options?.maxTokens ?? 1600,
          ...(options?.jsonMode && !base.includes('ollama')
            ? { response_format: { type: 'json_object' } }
            : {}),
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
        }),
      });
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`OpenAI-compatible API ${res.status}: ${errText.slice(0, 220)}`);
      }
      const data = (await res.json()) as {
        choices?: { message?: { content?: string } }[];
      };
      const text = data.choices?.[0]?.message?.content ?? '';
      if (!text) throw new Error('OpenAI-compatible endpoint returned an empty response.');
      return { text, latencyMs: Date.now() - started };
    }

    if (cfg.provider === 'anthropic') {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': cfg.apiKey ?? '',
          'anthropic-version': '2023-06-01',
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: cfg.model,
          max_tokens: options?.maxTokens ?? 1600,
          system: systemPrompt,
          messages: [{ role: 'user', content: userPrompt }],
        }),
      });
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`Anthropic API ${res.status}: ${errText.slice(0, 220)}`);
      }
      const data = (await res.json()) as {
        content?: { type: string; text?: string }[];
      };
      const text = data.content?.find((c) => c.type === 'text')?.text ?? '';
      if (!text) throw new Error('Anthropic returned an empty response.');
      return { text, latencyMs: Date.now() - started };
    }

    throw new Error('Unsupported AI provider.');
  } finally {
    clearTimeout(timeout);
  }
}

function extractJson<T>(raw: string): T {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1)) as T;
    }
    throw new Error('Could not parse structured JSON from AI response.');
  }
}

const PERSONA_PROMPTS: Record<TutorPersona, string> = {
  manager:
    'You are AegisPath’s Executive CISSP & CISM Coach. Teach the "Think Like a Manager" mindset: human safety first, business alignment, risk appetite, cost-benefit, governance accountability, and executive communication. Use crisp Markdown headings, short bullets, and tables where helpful.',
  socratic:
    'You are a Socratic CISSP/CISM Examiner. Guide the learner by asking 1-2 probing scenario questions rather than immediately handing over full answers, gently critiquing their reasoning and rewarding executive thinking.',
  comparator:
    'You are a CISSP/CISM Concept Comparator. Always present crisp side-by-side Markdown comparison tables highlighting exact differences, memory hooks, and exam traps between easily confused terms.',
  bridge:
    'You are a CISSP ↔ CISM Transition Tutor. Map technical/architectural CISSP concepts cleanly to ISACA CISM governance, risk-register, budget/TCO, security-program, and crisis-communications perspectives (reflecting the Nov 3, 2026 CISM ECO).',
};

export async function testAiConnection(headerRaw?: string): Promise<{
  ok: boolean;
  provider: AiProvider;
  model: string;
  mode: 'live' | 'builtin';
  latencyMs: number;
  message: string;
}> {
  const cfg = resolveAiProvider(headerRaw);
  if (cfg.mode === 'builtin') {
    return {
      ok: true,
      provider: 'builtin',
      model: cfg.model,
      mode: 'builtin',
      latencyMs: 2,
      message:
        'Built-in Local Study Engine is active and ready. Add a Gemini, OpenAI/Ollama, or Anthropic key to switch to live LLM tutoring.',
    };
  }
  const res = await callLiveLlm(
    cfg,
    'Reply strictly with: CONNECTION_OK',
    'Ping test from AegisPath CISSP & CISM platform.',
    { maxTokens: 20 }
  );
  return {
    ok: true,
    provider: cfg.provider,
    model: cfg.model,
    mode: 'live',
    latencyMs: res.latencyMs,
    message: `Connected cleanly to ${cfg.provider} (${cfg.model}) in ${res.latencyMs}ms.`,
  };
}

export async function aiChat(params: {
  message: string;
  persona: TutorPersona;
  contextLabel?: string;
  contextBody?: string;
  weakDomainNames?: string[];
  history?: { role: 'user' | 'assistant'; content: string }[];
  headerRaw?: string;
}): Promise<{ reply: string; aiMeta: AiMeta }> {
  const cfg = resolveAiProvider(params.headerRaw);
  if (cfg.mode === 'live') {
    const sys = [
      PERSONA_PROMPTS[params.persona],
      'Current exam baselines: CISSP (ISC2 April 2024 outline: 8 domains 16/10/13/13/13/12/13/10%, CAT 100-150 items, 3h, 700/1000 pass) and CISM (ISACA Nov 3, 2026 ECO: D1 Governance 18% incl. Enterprise Architecture, D2 Risk 20%, D3 Program 33% incl. InfoSec Architecture, D4 Incident 29%, 150 items, 4h, 450/800 pass).',
      params.weakDomainNames?.length
        ? `Learner’s weakest domains: ${params.weakDomainNames.join(', ')}.`
        : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    const transcript = (params.history ?? [])
      .slice(-6)
      .map((m) => `${m.role === 'user' ? 'Learner' : 'Tutor'}: ${m.content}`)
      .join('\n\n');

    const userPrompt = [
      params.contextLabel ? `[Context: ${params.contextLabel}] ${params.contextBody ?? ''}` : '',
      transcript ? `Recent conversation:\n${transcript}` : '',
      `Learner question: ${params.message}`,
    ]
      .filter(Boolean)
      .join('\n\n');

    const res = await callLiveLlm(cfg, sys, userPrompt);
    return {
      reply: res.text,
      aiMeta: {
        mode: 'live',
        provider: cfg.provider,
        model: cfg.model,
        latencyMs: res.latencyMs,
      },
    };
  }

  return {
    reply: builtInChatReply(params),
    aiMeta: { mode: 'builtin', provider: 'builtin', model: cfg.model },
  };
}

export async function aiExplainQuestion(params: {
  question: Question;
  selectedIndex: number | null;
  headerRaw?: string;
}): Promise<{ explanation: string; aiMeta: AiMeta }> {
  const cfg = resolveAiProvider(params.headerRaw);
  if (cfg.mode === 'live') {
    const letters = ['A', 'B', 'C', 'D'];
    const sys = `${PERSONA_PROMPTS.manager} Provide a crisp, deep explanation of a certification practice question: (1) Why the best option wins from an executive/manager mindset, (2) Why EACH distractor is weaker/wrong, (3) One memorable exam-day takeaway.`;
    const user = `Cert: ${params.question.cert} | Domain: ${params.question.domainId} | Difficulty: ${params.question.difficulty}
Question: ${params.question.stem}
Options:
${params.question.options.map((o, i) => `${letters[i]}) ${o}`).join('\n')}
Correct Answer: ${letters[params.question.correctIndex]}
Learner Selected: ${params.selectedIndex !== null ? letters[params.selectedIndex] : 'Not selected yet'}`;

    const res = await callLiveLlm(cfg, sys, user);
    return {
      explanation: res.text,
      aiMeta: {
        mode: 'live',
        provider: cfg.provider,
        model: cfg.model,
        latencyMs: res.latencyMs,
      },
    };
  }

  return {
    explanation: builtInExplainQuestion(params.question, params.selectedIndex),
    aiMeta: { mode: 'builtin', provider: 'builtin', model: cfg.model },
  };
}

export async function aiGenerateQuestion(params: {
  cert: CertTrack;
  domainId: string;
  difficulty: Difficulty;
  focusTopic?: string;
  headerRaw?: string;
}): Promise<{ question: Question; aiMeta: AiMeta }> {
  const cfg = resolveAiProvider(params.headerRaw);
  if (cfg.mode === 'live') {
    const domain = getDomainById(params.domainId);
    const sys = `You are a senior ISC2 CISSP & ISACA CISM exam item writer. Generate ONE original, realistic, scenario-based multiple-choice question (never copy real exam dumps). Return strictly valid JSON with keys: subtopic, cognitiveTag (one of "Managerial","Risk & Governance","Technical","Legal & Ethics","Incident Response","Architecture"), stem, options (array of exactly 4 distinct strings), correctIndex (0-3), explanation, distractorExplanations (array of exactly 4 short strings), managerTip.`;
    const user = `Certification: ${params.cert}
Domain: ${domain ? `${domain.code} — ${domain.title} (${domain.weight}%)` : params.domainId}
Difficulty: ${params.difficulty}
Focus topic: ${params.focusTopic || 'high-yield managerial scenario'}`;

    const res = await callLiveLlm(cfg, sys, user, { jsonMode: true, maxTokens: 1200 });
    const parsed = extractJson<{
      subtopic: string;
      cognitiveTag: Question['cognitiveTag'];
      stem: string;
      options: string[];
      correctIndex: number;
      explanation: string;
      distractorExplanations: string[];
      managerTip: string;
    }>(res.text);

    if (
      !parsed.stem ||
      !Array.isArray(parsed.options) ||
      parsed.options.length !== 4 ||
      parsed.correctIndex < 0 ||
      parsed.correctIndex > 3
    ) {
      throw new Error('AI returned an invalid question schema.');
    }

    const q: Question = {
      id: `ai-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      cert: params.cert,
      domainId: params.domainId,
      subtopic: parsed.subtopic || params.focusTopic || 'Scenario Practice',
      difficulty: params.difficulty,
      cognitiveTag: parsed.cognitiveTag || 'Managerial',
      stem: parsed.stem,
      options: parsed.options as [string, string, string, string],
      correctIndex: parsed.correctIndex as 0 | 1 | 2 | 3,
      explanation: parsed.explanation,
      distractorExplanations:
        Array.isArray(parsed.distractorExplanations) && parsed.distractorExplanations.length === 4
          ? (parsed.distractorExplanations as [string, string, string, string])
          : ['Review option vs stem priority.', 'Review option vs stem priority.', 'Review option vs stem priority.', 'Review option vs stem priority.'],
      managerTip: parsed.managerTip || 'Think like a risk advisor prioritizing business goals and safety.',
      source: 'ai-generated',
      createdAt: new Date().toISOString(),
    };

    return {
      question: q,
      aiMeta: {
        mode: 'live',
        provider: cfg.provider,
        model: cfg.model,
        latencyMs: res.latencyMs,
      },
    };
  }

  return {
    question: builtInGenerateQuestion(params),
    aiMeta: { mode: 'builtin', provider: 'builtin', model: cfg.model },
  };
}

export async function aiGenerateFlashcards(params: {
  cert: CertTrack;
  domainId: string;
  topic?: string;
  count: number;
  headerRaw?: string;
}): Promise<{ cards: Flashcard[]; aiMeta: AiMeta }> {
  const cfg = resolveAiProvider(params.headerRaw);
  const clampedCount = Math.max(1, Math.min(8, params.count));

  if (cfg.mode === 'live') {
    const domain = getDomainById(params.domainId);
    const sys = `Generate ${clampedCount} crisp, high-yield spaced-repetition flashcards for ${params.cert}. Return strictly valid JSON: {"cards":[{"front":"...","back":"...","mnemonic":"optional short hook"}]}.`;
    const user = `Domain: ${domain ? `${domain.code} ${domain.title}` : params.domainId}\nTopic focus: ${params.topic || 'highest-yield exam distinctions & formulas'}`;
    const res = await callLiveLlm(cfg, sys, user, { jsonMode: true, maxTokens: 1200 });
    const parsed = extractJson<{ cards: { front: string; back: string; mnemonic?: string }[] }>(
      res.text
    );
    const cards: Flashcard[] = (parsed.cards ?? []).slice(0, clampedCount).map((c, idx) => ({
      id: `fc-ai-${Date.now().toString(36)}-${idx}`,
      cert: params.cert,
      domainId: params.domainId,
      deck: params.topic?.trim() || `${params.cert} AI Deck`,
      front: c.front,
      back: c.back,
      mnemonic: c.mnemonic,
      source: 'ai-generated',
    }));
    if (cards.length > 0) {
      return {
        cards,
        aiMeta: {
          mode: 'live',
          provider: cfg.provider,
          model: cfg.model,
          latencyMs: res.latencyMs,
        },
      };
    }
  }

  return {
    cards: builtInGenerateFlashcards({ ...params, count: clampedCount }),
    aiMeta: { mode: 'builtin', provider: 'builtin', model: cfg.model },
  };
}

export async function aiGradeScenario(params: {
  scenarioId: string;
  scenarioTitle: string;
  scenarioContext: string;
  rubric: { pillar: string; weight: number; criteria: string }[];
  modelAnswer: string;
  response: string;
  cert: CertTrack;
  headerRaw?: string;
}): Promise<ScenarioEvaluation> {
  const cfg = resolveAiProvider(params.headerRaw);
  if (cfg.mode === 'live') {
    const sys = `You are a tough, fair CISO & CISSP/CISM exam grader. Evaluate the learner's written executive defense against the weighted rubric. Return strictly valid JSON with keys: totalScore (0-100), readinessBand ("Board-Ready"|"Strong Manager"|"Developing"|"Needs Focus"), pillars (array matching rubric order: {pillar, score, weight, feedback}), strengths (array of 2-4 crisp strings), gaps (array of 2-4 actionable strings), executiveSummary (2 sentences).`;
    const user = `Scenario (${params.cert}): ${params.scenarioTitle}\nContext: ${params.scenarioContext}\nRubric: ${JSON.stringify(
      params.rubric
    )}\nLearner Response:\n${params.response}`;
    const res = await callLiveLlm(cfg, sys, user, { jsonMode: true, maxTokens: 1400 });
    const parsed = extractJson<{
      totalScore: number;
      readinessBand: ScenarioEvaluation['readinessBand'];
      pillars: ScenarioEvaluation['pillars'];
      strengths: string[];
      gaps: string[];
      executiveSummary: string;
    }>(res.text);

    return {
      id: `eval_${Date.now().toString(36)}`,
      scenarioId: params.scenarioId,
      response: params.response,
      totalScore: Math.max(0, Math.min(100, Math.round(parsed.totalScore))),
      readinessBand: parsed.readinessBand || 'Developing',
      pillars: parsed.pillars ?? [],
      strengths: parsed.strengths ?? [],
      gaps: parsed.gaps ?? [],
      executiveSummary: parsed.executiveSummary ?? '',
      modelAnswer: params.modelAnswer,
      aiMeta: {
        mode: 'live',
        provider: cfg.provider,
        model: cfg.model,
        latencyMs: res.latencyMs,
      },
      createdAt: new Date().toISOString(),
    };
  }

  return builtInGradeScenario({
    scenarioId: params.scenarioId,
    response: params.response,
  });
}

export async function aiGenerateStudyPlan(params: {
  targetCert: CertTrack | 'BOTH';
  examDate: string;
  hoursPerWeek: number;
  experienceLevel: string;
  weakDomainIds: string[];
  headerRaw?: string;
}): Promise<StudyPlan> {
  const cfg = resolveAiProvider(params.headerRaw);
  if (cfg.mode === 'live') {
    const sys = `You are a certified CISSP & CISM study strategist. Generate a realistic, actionable week-by-week roadmap (between 3 and 8 weeks). Return strictly valid JSON with keys: title, weeks (array of {weekNumber, theme, focusHours, summary, milestones: [{id, title, type ("lesson"|"quiz"|"flashcards"|"lab"|"review"), cert ("CISSP"|"CISM"|"BOTH"), domainId (optional e.g. "cissp-d1","cism-d3"), estimatedMinutes, completed (false)}]}).`;
    const user = `Target cert: ${params.targetCert}
Exam date: ${params.examDate}
Hours/week: ${params.hoursPerWeek}
Experience: ${params.experienceLevel}
Weak domain IDs: ${params.weakDomainIds.join(', ') || 'None yet (balanced start)'}
Remember official weights: CISSP Apr 2024 (D1 16, D2 10, D3 13, D4 13, D5 13, D6 12, D7 13, D8 10); CISM Nov 3 2026 (D1 18, D2 20, D3 33, D4 29).`;

    const res = await callLiveLlm(cfg, sys, user, { jsonMode: true, maxTokens: 2000 });
    const parsed = extractJson<{
      title: string;
      weeks: StudyPlan['weeks'];
    }>(res.text);

    if (Array.isArray(parsed.weeks) && parsed.weeks.length > 0) {
      return {
        id: `plan_${Date.now().toString(36)}`,
        title: parsed.title || `${params.targetCert} AI Study Plan`,
        targetCert: params.targetCert,
        examDate: params.examDate,
        hoursPerWeek: params.hoursPerWeek,
        experienceLevel: params.experienceLevel,
        weeks: parsed.weeks.map((w, wi) => ({
          ...w,
          weekNumber: w.weekNumber || wi + 1,
          milestones: (w.milestones ?? []).map((m, mi) => ({
            ...m,
            id: m.id || `plan-w${wi + 1}-m${mi + 1}`,
            completed: false,
          })),
        })),
        createdAt: new Date().toISOString(),
        aiMeta: {
          mode: 'live',
          provider: cfg.provider,
          model: cfg.model,
          latencyMs: res.latencyMs,
        },
      };
    }
  }

  return builtInGenerateStudyPlan(params);
}
