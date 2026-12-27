import { Router } from 'express';
import { z } from 'zod';
import {
  ALL_QUESTIONS,
  BUILTIN_FLASHCARDS,
  EXECUTIVE_SCENARIOS,
  getDomainById,
} from '../../src/data/index.js';
import { calculateNextSm2 } from '../../src/lib/sm2.js';
import type {
  AppBootstrapState,
  ChatMessage,
  Flashcard,
  QuizAttempt,
  Sm2Rating,
} from '../../src/types/index.js';
import {
  aiChat,
  aiExplainQuestion,
  aiGenerateFlashcards,
  aiGenerateQuestion,
  aiGenerateStudyPlan,
  aiGradeScenario,
  getAiStatus,
  testAiConnection,
} from '../ai.js';
import {
  clearChatMessages,
  deleteCustomFlashcard,
  exportAllData,
  getActivityMap,
  getBookmarkedQuestionIds,
  getChatMessages,
  getCompletedLessonIds,
  getCustomFlashcards,
  getCustomQuestions,
  getDb,
  getFlashcardProgressMap,
  getLatestStudyPlan,
  getPreferences,
  getQuizAttempts,
  getScenarioEvaluations,
  importAllData,
  resetAllData,
  saveChatMessage,
  saveCustomFlashcard,
  saveCustomQuestion,
  saveFlashcardProgress,
  saveQuizAttempt,
  saveScenarioEvaluation,
  saveStudyPlan,
  setLessonCompleted,
  setQuestionBookmarked,
  updatePreferences,
} from '../db.js';
import { computeDashboardSummary } from '../scoring.js';

export function createApiRouter(): Router {
  const router = Router();

  const headerConfig = (req: { headers: Record<string, unknown> }) =>
    typeof req.headers['x-ai-config'] === 'string'
      ? req.headers['x-ai-config']
      : undefined;

  function buildDashboard(db = getDb()) {
    return computeDashboardSummary({
      completedLessonIds: getCompletedLessonIds(db),
      flashcardProgress: getFlashcardProgressMap(db),
      customFlashcards: getCustomFlashcards(db),
      quizAttempts: getQuizAttempts(db),
      scenarioEvaluations: getScenarioEvaluations(db),
      activityMap: getActivityMap(db),
    });
  }

  // Health & AI Status
  router.get('/health', (req, res) => {
    res.json({
      ok: true,
      service: 'aegispath-api',
      timestamp: new Date().toISOString(),
      ai: getAiStatus(headerConfig(req)),
    });
  });

  // Full bootstrap state
  router.get('/state', (req, res) => {
    const db = getDb();
    const state: AppBootstrapState = {
      preferences: getPreferences(db),
      completedLessonIds: getCompletedLessonIds(db),
      bookmarkedQuestionIds: getBookmarkedQuestionIds(db),
      customQuestions: getCustomQuestions(db),
      customFlashcards: getCustomFlashcards(db),
      flashcardProgress: getFlashcardProgressMap(db),
      studyPlan: getLatestStudyPlan(db),
      scenarioEvaluations: getScenarioEvaluations(db),
      chatMessages: getChatMessages(db),
      dashboard: buildDashboard(db),
      aiStatus: getAiStatus(headerConfig(req)),
    };
    res.json(state);
  });

  // Preferences
  router.patch('/preferences', (req, res) => {
    const schema = z.object({
      activeTrack: z.enum(['ALL', 'CISSP', 'CISM']).optional(),
      onboardingDismissed: z.boolean().optional(),
      cisspExamDate: z.string().min(4).max(30).optional(),
      cismExamDate: z.string().min(4).max(30).optional(),
      dailyGoalMinutes: z.number().int().min(10).max(480).optional(),
      theme: z.enum(['light', 'dark']).optional(),
      displayName: z.string().min(1).max(60).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }
    const db = getDb();
    const updated = updatePreferences(db, parsed.data);
    res.json({ preferences: updated });
  });

  // Lessons
  router.post('/lessons/toggle', (req, res) => {
    const schema = z.object({
      lessonId: z.string().min(1),
      completed: z.boolean(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }
    const db = getDb();
    setLessonCompleted(db, parsed.data.lessonId, parsed.data.completed);
    res.json({
      completedLessonIds: getCompletedLessonIds(db),
      dashboard: buildDashboard(db),
    });
  });

  // Bookmarks
  router.post('/questions/bookmark', (req, res) => {
    const schema = z.object({
      questionId: z.string().min(1),
      bookmarked: z.boolean(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }
    const db = getDb();
    setQuestionBookmarked(db, parsed.data.questionId, parsed.data.bookmarked);
    res.json({ bookmarkedQuestionIds: getBookmarkedQuestionIds(db) });
  });

  // Save Quiz Attempt
  router.post('/quizzes/attempt', (req, res) => {
    const schema = z.object({
      id: z.string().min(1),
      cert: z.enum(['CISSP', 'CISM']),
      mode: z.enum(['study', 'cat', 'timed']),
      totalQuestions: z.number().int().min(1),
      correctCount: z.number().int().min(0),
      accuracy: z.number().min(0).max(100),
      scaledScore: z.number().min(200).max(1000),
      passed: z.boolean(),
      durationSeconds: z.number().min(0),
      domainBreakdown: z.array(
        z.object({
          domainId: z.string(),
          total: z.number().int().min(0),
          correct: z.number().int().min(0),
          accuracy: z.number().min(0).max(100),
        })
      ),
      answers: z.array(
        z.object({
          questionId: z.string(),
          domainId: z.string(),
          difficulty: z.enum(['easy', 'medium', 'hard']),
          selectedIndex: z.number().int(),
          correctIndex: z.number().int(),
          isCorrect: z.boolean(),
          timeSeconds: z.number().min(0),
        })
      ),
      createdAt: z.string(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }
    const db = getDb();
    saveQuizAttempt(db, parsed.data as QuizAttempt);
    res.json({ dashboard: buildDashboard(db) });
  });

  // Flashcards: review SM-2
  router.post('/flashcards/review', (req, res) => {
    const schema = z.object({
      cardId: z.string().min(1),
      rating: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }
    const db = getDb();
    const map = getFlashcardProgressMap(db);
    const updated = calculateNextSm2(
      map[parsed.data.cardId],
      parsed.data.rating as Sm2Rating,
      parsed.data.cardId
    );
    saveFlashcardProgress(db, updated);
    res.json({
      progress: updated,
      dashboard: buildDashboard(db),
    });
  });

  // Flashcards: create custom
  router.post('/flashcards', (req, res) => {
    const schema = z.object({
      cert: z.enum(['CISSP', 'CISM']),
      domainId: z.string().min(1),
      deck: z.string().min(1).max(80),
      front: z.string().min(2).max(1000),
      back: z.string().min(2).max(2000),
      mnemonic: z.string().max(400).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }
    const db = getDb();
    const card: Flashcard = {
      id: `fc-custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      ...parsed.data,
      source: 'custom',
    };
    saveCustomFlashcard(db, card);
    res.json({ card, customFlashcards: getCustomFlashcards(db), dashboard: buildDashboard(db) });
  });

  router.delete('/flashcards/:id', (req, res) => {
    const db = getDb();
    deleteCustomFlashcard(db, req.params.id);
    res.json({ customFlashcards: getCustomFlashcards(db), dashboard: buildDashboard(db) });
  });

  // Study plan milestone toggle
  router.post('/study-plan/milestone', (req, res) => {
    const schema = z.object({
      milestoneId: z.string().min(1),
      completed: z.boolean(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }
    const db = getDb();
    const plan = getLatestStudyPlan(db);
    if (!plan) {
      res.status(404).json({ error: 'No study plan found.' });
      return;
    }
    for (const week of plan.weeks) {
      for (const m of week.milestones) {
        if (m.id === parsed.data.milestoneId) {
          m.completed = parsed.data.completed;
        }
      }
    }
    saveStudyPlan(db, plan);
    res.json({ studyPlan: plan });
  });

  // Clear AI chat history
  router.delete('/ai/chat', (_req, res) => {
    clearChatMessages(getDb());
    res.json({ ok: true });
  });

  // AI endpoints
  router.post('/ai/test-connection', async (req, res) => {
    try {
      const result = await testAiConnection(headerConfig(req));
      res.json(result);
    } catch (err) {
      res.status(400).json({
        ok: false,
        message: err instanceof Error ? err.message : 'Connection failed.',
      });
    }
  });

  router.post('/ai/chat', async (req, res) => {
    const schema = z.object({
      message: z.string().min(1).max(4000),
      persona: z.enum(['manager', 'socratic', 'comparator', 'bridge']).default('manager'),
      contextLabel: z.string().max(200).optional(),
      contextBody: z.string().max(4000).optional(),
      persist: z.boolean().default(true),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }
    try {
      const db = getDb();
      const dash = buildDashboard(db);
      const history = getChatMessages(db).slice(-8);
      const weakNames = dash.weakestDomains
        .slice(0, 3)
        .map((d) => `${d.cert} ${d.code} ${d.shortTitle} (${d.masteryScore}%)`);

      const userMsg: ChatMessage = {
        id: `msg_u_${Date.now().toString(36)}`,
        role: 'user',
        content: parsed.data.message,
        persona: parsed.data.persona,
        contextLabel: parsed.data.contextLabel,
        createdAt: new Date().toISOString(),
      };

      const { reply, aiMeta } = await aiChat({
        message: parsed.data.message,
        persona: parsed.data.persona,
        contextLabel: parsed.data.contextLabel,
        contextBody: parsed.data.contextBody,
        weakDomainNames: weakNames,
        history: history.map((h) => ({ role: h.role, content: h.content })),
        headerRaw: headerConfig(req),
      });

      const assistantMsg: ChatMessage = {
        id: `msg_a_${(Date.now() + 1).toString(36)}`,
        role: 'assistant',
        content: reply,
        persona: parsed.data.persona,
        contextLabel: parsed.data.contextLabel,
        aiMeta,
        createdAt: new Date(Date.now() + 10).toISOString(),
      };

      if (parsed.data.persist) {
        saveChatMessage(db, userMsg);
        saveChatMessage(db, assistantMsg);
      }

      res.json({ userMsg, assistantMsg, aiMeta });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'AI tutoring request failed.',
      });
    }
  });

  router.post('/ai/explain', async (req, res) => {
    const schema = z.object({
      questionId: z.string().min(1),
      selectedIndex: z.number().int().min(0).max(3).nullable(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }
    try {
      const db = getDb();
      const allQs = [...ALL_QUESTIONS, ...getCustomQuestions(db)];
      const question = allQs.find((q) => q.id === parsed.data.questionId);
      if (!question) {
        res.status(404).json({ error: 'Question not found.' });
        return;
      }
      const result = await aiExplainQuestion({
        question,
        selectedIndex: parsed.data.selectedIndex,
        headerRaw: headerConfig(req),
      });
      res.json(result);
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Could not explain question.',
      });
    }
  });

  router.post('/ai/generate-question', async (req, res) => {
    const schema = z.object({
      cert: z.enum(['CISSP', 'CISM']),
      domainId: z.string().min(1),
      difficulty: z.enum(['easy', 'medium', 'hard']).default('medium'),
      focusTopic: z.string().max(120).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }
    if (!getDomainById(parsed.data.domainId)) {
      res.status(400).json({ error: 'Unknown domainId.' });
      return;
    }
    try {
      const result = await aiGenerateQuestion({
        ...parsed.data,
        headerRaw: headerConfig(req),
      });
      const db = getDb();
      saveCustomQuestion(db, result.question);
      res.json({
        question: result.question,
        customQuestions: getCustomQuestions(db),
        aiMeta: result.aiMeta,
      });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Failed to generate question.',
      });
    }
  });

  router.post('/ai/generate-flashcards', async (req, res) => {
    const schema = z.object({
      cert: z.enum(['CISSP', 'CISM']),
      domainId: z.string().min(1),
      topic: z.string().max(120).optional(),
      count: z.number().int().min(1).max(8).default(4),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }
    try {
      const result = await aiGenerateFlashcards({
        ...parsed.data,
        headerRaw: headerConfig(req),
      });
      const db = getDb();
      for (const card of result.cards) {
        saveCustomFlashcard(db, card);
      }
      res.json({
        cards: result.cards,
        customFlashcards: getCustomFlashcards(db),
        dashboard: buildDashboard(db),
        aiMeta: result.aiMeta,
      });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Failed to generate flashcards.',
      });
    }
  });

  router.post('/ai/grade-scenario', async (req, res) => {
    const schema = z.object({
      scenarioId: z.string().min(1),
      response: z.string().min(20).max(8000),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please write at least 20 characters for evaluation.' });
      return;
    }
    const scenario = EXECUTIVE_SCENARIOS.find((s) => s.id === parsed.data.scenarioId);
    if (!scenario) {
      res.status(404).json({ error: 'Scenario not found.' });
      return;
    }
    try {
      const evaluation = await aiGradeScenario({
        scenarioId: scenario.id,
        scenarioTitle: scenario.title,
        scenarioContext: scenario.context,
        rubric: scenario.rubric.map((r) => ({
          pillar: r.pillar,
          weight: r.weight,
          criteria: r.criteria,
        })),
        modelAnswer: scenario.modelAnswer,
        response: parsed.data.response,
        cert: scenario.cert,
        headerRaw: headerConfig(req),
      });
      const db = getDb();
      saveScenarioEvaluation(db, evaluation);
      res.json({
        evaluation,
        scenarioEvaluations: getScenarioEvaluations(db),
        dashboard: buildDashboard(db),
      });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Scenario grading failed.',
      });
    }
  });

  router.post('/ai/study-plan', async (req, res) => {
    const schema = z.object({
      targetCert: z.enum(['CISSP', 'CISM', 'BOTH']),
      examDate: z.string().min(4).max(30),
      hoursPerWeek: z.number().min(2).max(60),
      experienceLevel: z.string().min(2).max(80),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }
    try {
      const db = getDb();
      const dash = buildDashboard(db);
      const weakDomainIds = dash.weakestDomains
        .filter((d) => parsed.data.targetCert === 'BOTH' || d.cert === parsed.data.targetCert)
        .map((d) => d.domainId);

      const plan = await aiGenerateStudyPlan({
        ...parsed.data,
        weakDomainIds,
        headerRaw: headerConfig(req),
      });
      saveStudyPlan(db, plan);
      res.json({ studyPlan: plan });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Study plan generation failed.',
      });
    }
  });

  // Data Export / Import / Reset
  router.get('/data/export', (_req, res) => {
    const db = getDb();
    res.setHeader('Content-Disposition', 'attachment; filename="aegispath-progress.json"');
    res.json(exportAllData(db));
  });

  router.post('/data/import', (req, res) => {
    if (!req.body || typeof req.body !== 'object') {
      res.status(400).json({ error: 'Invalid backup payload.' });
      return;
    }
    const db = getDb();
    importAllData(db, req.body as Record<string, unknown>);
    res.json({ ok: true, dashboard: buildDashboard(db) });
  });

  router.post('/data/reset', (_req, res) => {
    const db = getDb();
    resetAllData(db);
    res.json({ ok: true, dashboard: buildDashboard(db) });
  });

  // Metadata convenience route
  router.get('/catalog/stats', (_req, res) => {
    res.json({
      builtinQuestions: ALL_QUESTIONS.length,
      builtinFlashcards: BUILTIN_FLASHCARDS.length,
      executiveScenarios: EXECUTIVE_SCENARIOS.length,
    });
  });

  return router;
}
