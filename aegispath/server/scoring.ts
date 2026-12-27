import { ALL_DOMAINS, ALL_LESSONS, BUILTIN_FLASHCARDS } from '../src/data/index.js';
import { isCardDue, isCardMastered } from '../src/lib/sm2.js';
import type {
  DashboardSummary,
  DomainReadiness,
  Flashcard,
  FlashcardProgress,
  QuizAttempt,
  ScenarioEvaluation,
} from '../src/types/index.js';

export function computeDashboardSummary(params: {
  completedLessonIds: string[];
  flashcardProgress: Record<string, FlashcardProgress>;
  customFlashcards: Flashcard[];
  quizAttempts: QuizAttempt[];
  scenarioEvaluations: ScenarioEvaluation[];
  activityMap: Map<string, { minutes: number; xp: number }>;
  now?: Date;
}): DashboardSummary {
  const now = params.now ?? new Date();
  const completedSet = new Set(params.completedLessonIds);
  const allFlashcards = [...BUILTIN_FLASHCARDS, ...params.customFlashcards];

  // Aggregate per-domain question performance across all attempts
  const qStats = new Map<string, { answered: number; correct: number }>();
  let totalQuestionsAnswered = 0;
  let totalQuestionsCorrect = 0;

  for (const attempt of params.quizAttempts) {
    for (const ans of attempt.answers) {
      const prev = qStats.get(ans.domainId) ?? { answered: 0, correct: 0 };
      prev.answered += 1;
      if (ans.isCorrect) prev.correct += 1;
      qStats.set(ans.domainId, prev);

      totalQuestionsAnswered += 1;
      if (ans.isCorrect) totalQuestionsCorrect += 1;
    }
  }

  const domainReadiness: DomainReadiness[] = ALL_DOMAINS.map((domain) => {
    const domLessons = ALL_LESSONS.filter((l) => l.domainId === domain.id);
    const lessonsCompleted = domLessons.filter((l) => completedSet.has(l.id)).length;
    const lessonRatio = domLessons.length > 0 ? lessonsCompleted / domLessons.length : 0;

    const qs = qStats.get(domain.id) ?? { answered: 0, correct: 0 };
    const quizAccuracy = qs.answered > 0 ? Math.round((qs.correct / qs.answered) * 100) : 0;

    const domCards = allFlashcards.filter((c) => c.domainId === domain.id);
    const flashcardsDue = domCards.filter((c) => isCardDue(params.flashcardProgress[c.id], now)).length;
    const flashcardsMastered = domCards.filter((c) =>
      isCardMastered(params.flashcardProgress[c.id])
    ).length;
    const cardRatio = domCards.length > 0 ? flashcardsMastered / domCards.length : 0;

    // Weighted mastery score:
    // Quiz performance carries 55% (scaled smoothly by sample confidence), lessons 30%, flashcards 15%
    const confidence = Math.min(1, qs.answered / 4);
    const effectiveQuiz = (quizAccuracy / 100) * confidence;
    const masteryScore = Math.round(
      Math.min(100, (effectiveQuiz * 0.55 + lessonRatio * 0.3 + cardRatio * 0.15) * 100)
    );

    return {
      domainId: domain.id,
      cert: domain.cert,
      code: domain.code,
      shortTitle: domain.shortTitle,
      weight: domain.weight,
      lessonsCompleted,
      lessonsTotal: domLessons.length,
      questionsAnswered: qs.answered,
      questionsCorrect: qs.correct,
      quizAccuracy,
      flashcardsDue,
      flashcardsMastered,
      flashcardsTotal: domCards.length,
      masteryScore,
    };
  });

  // Weight cert readiness by actual official exam domain weights!
  const calcCertReadiness = (cert: 'CISSP' | 'CISM') => {
    const domains = domainReadiness.filter((d) => d.cert === cert);
    const totalWeight = domains.reduce((sum, d) => sum + d.weight, 0);
    if (totalWeight === 0) return 0;
    const weighted = domains.reduce((sum, d) => sum + d.masteryScore * d.weight, 0);
    return Math.round(weighted / totalWeight);
  };

  const cisspReadiness = calcCertReadiness('CISSP');
  const cismReadiness = calcCertReadiness('CISM');

  // Projected scaled scores blended between baseline & readiness
  const cisspProjectedScore = Math.round(Math.min(1000, Math.max(200, 320 + cisspReadiness * 6.2)));
  const cismProjectedScore = Math.round(Math.min(800, Math.max(200, 260 + cismReadiness * 4.8)));

  // Weakest domains prioritized by official exam weight * gap
  const weakestDomains = [...domainReadiness]
    .sort((a, b) => {
      const gapA = (100 - a.masteryScore) * (1 + a.weight / 50);
      const gapB = (100 - b.masteryScore) * (1 + b.weight / 50);
      return gapB - gapA;
    })
    .slice(0, 4);

  // Study streak & XP
  let totalXp = 0;
  for (const val of params.activityMap.values()) {
    totalXp += val.xp;
  }

  let studyStreakDays = 0;
  const cursor = new Date(now);
  for (let i = 0; i < 365; i++) {
    const key = cursor.toISOString().slice(0, 10);
    const entry = params.activityMap.get(key);
    if (entry && (entry.minutes > 0 || entry.xp > 0)) {
      studyStreakDays += 1;
    } else if (i === 0) {
      // Allow streak to survive until end of today if user studied yesterday
    } else {
      break;
    }
    cursor.setDate(cursor.getDate() - 1);
  }

  const todayKey = now.toISOString().slice(0, 10);
  const todayMinutes = params.activityMap.get(todayKey)?.minutes ?? 0;

  // Last 10 days activity sparkline
  const activityByDay: DashboardSummary['activityByDay'] = [];
  for (let offset = 9; offset >= 0; offset--) {
    const d = new Date(now);
    d.setDate(d.getDate() - offset);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    activityByDay.push({
      date: key,
      label,
      minutes: params.activityMap.get(key)?.minutes ?? 0,
    });
  }

  const scoreTrend = [...params.quizAttempts]
    .slice(0, 12)
    .reverse()
    .map((a) => ({
      date: a.createdAt,
      label: new Date(a.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      accuracy: a.accuracy,
      cert: a.cert,
      mode: a.mode,
    }));

  return {
    cisspReadiness,
    cismReadiness,
    cisspProjectedScore,
    cismProjectedScore,
    totalLessonsCompleted: completedSet.size,
    totalLessons: ALL_LESSONS.length,
    totalQuestionsAnswered,
    overallAccuracy:
      totalQuestionsAnswered > 0
        ? Math.round((totalQuestionsCorrect / totalQuestionsAnswered) * 100)
        : 0,
    totalFlashcardsMastered: allFlashcards.filter((c) =>
      isCardMastered(params.flashcardProgress[c.id])
    ).length,
    totalFlashcardsDue: allFlashcards.filter((c) =>
      isCardDue(params.flashcardProgress[c.id], now)
    ).length,
    totalFlashcards: allFlashcards.length,
    scenariosCompleted: new Set(params.scenarioEvaluations.map((e) => e.scenarioId)).size,
    studyStreakDays,
    xpPoints: totalXp,
    todayMinutes,
    domainReadiness,
    weakestDomains,
    recentAttempts: params.quizAttempts.slice(0, 6),
    scoreTrend,
    activityByDay,
  };
}
