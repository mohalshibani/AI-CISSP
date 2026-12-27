import { describe, expect, it } from 'vitest';
import { computeDashboardSummary } from '../server/scoring.js';
import { ALL_DOMAINS, CISSP_DOMAINS, CISM_DOMAINS, ALL_QUESTIONS } from '../src/data/index.js';
import {
  builtInChatReply,
  builtInGenerateQuestion,
  builtInGenerateStudyPlan,
  builtInGradeScenario,
} from '../server/builtInTutor.js';

describe('Exam Blueprint Integrity', () => {
  it('sums CISSP April 2024 weights to exactly 100%', () => {
    const sum = CISSP_DOMAINS.reduce((acc, d) => acc + d.weight, 0);
    expect(sum).toBe(100);
    expect(CISSP_DOMAINS).toHaveLength(8);
  });

  it('sums CISM Nov 3, 2026 ECO weights to exactly 100%', () => {
    const sum = CISM_DOMAINS.reduce((acc, d) => acc + d.weight, 0);
    expect(sum).toBe(100);
    expect(CISM_DOMAINS).toHaveLength(4);
    expect(CISM_DOMAINS.find((d) => d.id === 'cism-d1')?.weight).toBe(18);
    expect(CISM_DOMAINS.find((d) => d.id === 'cism-d3')?.weight).toBe(33);
    expect(CISM_DOMAINS.find((d) => d.id === 'cism-d4')?.weight).toBe(29);
  });

  it('has valid question definitions for every domain', () => {
    expect(ALL_QUESTIONS.length).toBeGreaterThanOrEqual(80);
    for (const d of ALL_DOMAINS) {
      const qs = ALL_QUESTIONS.filter((q) => q.domainId === d.id);
      expect(qs.length).toBeGreaterThanOrEqual(6);
    }
    for (const q of ALL_QUESTIONS) {
      expect(q.options).toHaveLength(4);
      expect(q.distractorExplanations).toHaveLength(4);
      expect(q.correctIndex).toBeGreaterThanOrEqual(0);
      expect(q.correctIndex).toBeLessThanOrEqual(3);
    }
  });
});

describe('Dashboard Scoring & Built-in Local AI Engine', () => {
  it('computes domain mastery and readiness scores cleanly', () => {
    const summary = computeDashboardSummary({
      completedLessonIds: ['cissp-d1-l1', 'cism-d1-l1'],
      flashcardProgress: {},
      customFlashcards: [],
      quizAttempts: [
        {
          id: 'q1',
          cert: 'CISSP',
          mode: 'study',
          totalQuestions: 2,
          correctCount: 2,
          accuracy: 100,
          scaledScore: 860,
          passed: true,
          durationSeconds: 120,
          domainBreakdown: [{ domainId: 'cissp-d1', total: 2, correct: 2, accuracy: 100 }],
          answers: [
            {
              questionId: 'cissp-q-d1-1',
              domainId: 'cissp-d1',
              difficulty: 'easy',
              selectedIndex: 1,
              correctIndex: 1,
              isCorrect: true,
              timeSeconds: 60,
            },
            {
              questionId: 'cissp-q-d1-2',
              domainId: 'cissp-d1',
              difficulty: 'medium',
              selectedIndex: 0,
              correctIndex: 0,
              isCorrect: true,
              timeSeconds: 60,
            },
          ],
          createdAt: new Date().toISOString(),
        },
      ],
      scenarioEvaluations: [],
      activityMap: new Map([[new Date().toISOString().slice(0, 10), { minutes: 20, xp: 100 }]]),
    });

    expect(summary.cisspReadiness).toBeGreaterThan(0);
    expect(summary.cismReadiness).toBeGreaterThan(0);
    expect(summary.overallAccuracy).toBe(100);
    expect(summary.studyStreakDays).toBe(1);
    expect(summary.xpPoints).toBe(100);
  });

  it('returns grounded built-in AI answers, questions, plans, and rubric evaluations', () => {
    const reply = builtInChatReply({
      message: 'Compare Bell-LaPadula vs Biba',
      persona: 'comparator',
    });
    expect(reply).toContain('No Read Up');
    expect(reply).toContain('No Write Up');

    const generated = builtInGenerateQuestion({
      cert: 'CISM',
      domainId: 'cism-d3',
      difficulty: 'hard',
      focusTopic: 'Program Budgeting',
    });
    expect(generated.options).toHaveLength(4);
    expect(generated.cert).toBe('CISM');

    const evaluation = builtInGradeScenario({
      scenarioId: 'scen-hospital-ransomware',
      response:
        'First ensure patient safety and activate clinical downtime BCP. Isolate affected network VLANs to contain ransomware while preserving RAM volatile forensic evidence and checking immutable offline backups. Engage legal counsel under attorney-client privilege, coordinate PR media statements, assess HIPAA notification, advise against paying the ransom without Board review, and hold a blameless lessons learned review after staged EHR recovery.',
    });
    expect(evaluation.totalScore).toBeGreaterThanOrEqual(70);
    expect(evaluation.pillars).toHaveLength(4);

    const plan = builtInGenerateStudyPlan({
      targetCert: 'BOTH',
      examDate: '2027-02-15',
      hoursPerWeek: 12,
      experienceLevel: 'Security Engineer',
      weakDomainIds: ['cism-d3', 'cissp-d1'],
    });
    expect(plan.weeks.length).toBeGreaterThanOrEqual(3);
  });
});
