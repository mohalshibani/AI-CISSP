import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../server/index.js';
import { closeDb } from '../server/db.js';

describe('AegisPath REST API integration', () => {
  let server: http.Server;
  let baseUrl = '';
  let tmpDir = '';

  beforeAll(async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aegispath-test-'));
    process.env.DATA_DIR = tmpDir;
    const app = createApp();
    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        if (addr && typeof addr === 'object') {
          baseUrl = `http://127.0.0.1:${addr.port}`;
        }
        resolve();
      });
    });
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    closeDb();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('serves /api/health and /api/state with clean initial SQLite state', async () => {
    const h = await fetch(`${baseUrl}/api/health`).then((r) => r.json());
    expect(h.ok).toBe(true);
    expect(h.ai.activeMode).toBe('builtin');

    const s = await fetch(`${baseUrl}/api/state`).then((r) => r.json());
    expect(s.completedLessonIds).toEqual([]);
    expect(s.dashboard.totalLessons).toBeGreaterThanOrEqual(28);
    expect(s.dashboard.totalFlashcards).toBeGreaterThanOrEqual(65);
  });

  it('persists lesson completion, SM-2 review, AI chat, scenario grading, and study plans', async () => {
    // 1. Toggle lesson
    const lRes = await fetch(`${baseUrl}/api/lessons/toggle`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lessonId: 'cissp-d1-l1', completed: true }),
    }).then((r) => r.json());
    expect(lRes.completedLessonIds).toContain('cissp-d1-l1');
    expect(lRes.dashboard.xpPoints).toBeGreaterThan(0);

    // 2. Review flashcard
    const fRes = await fetch(`${baseUrl}/api/flashcards/review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cardId: 'fc-cissp-d1-1', rating: 3 }),
    }).then((r) => r.json());
    expect(fRes.progress.repetitions).toBe(1);
    expect(fRes.progress.interval).toBe(1);

    // 3. AI Chat
    const cRes = await fetch(`${baseUrl}/api/ai/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'Explain SAML vs OAuth vs OIDC',
        persona: 'comparator',
      }),
    }).then((r) => r.json());
    expect(cRes.assistantMsg.content).toContain('OIDC');
    expect(cRes.aiMeta.mode).toBe('builtin');

    // 4. AI Question Explain
    const eRes = await fetch(`${baseUrl}/api/ai/explain`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        questionId: 'cissp-q-d1-2',
        selectedIndex: 1,
      }),
    }).then((r) => r.json());
    expect(eRes.explanation).toContain('6,600');

    // 5. AI Generate Question
    const gq = await fetch(`${baseUrl}/api/ai/generate-question`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        cert: 'CISM',
        domainId: 'cism-d1',
        difficulty: 'medium',
        focusTopic: 'Enterprise Architecture',
      }),
    }).then((r) => r.json());
    expect(gq.question.cert).toBe('CISM');
    expect(gq.customQuestions).toHaveLength(1);

    // 6. AI Generate Flashcards
    const gf = await fetch(`${baseUrl}/api/ai/generate-flashcards`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        cert: 'CISSP',
        domainId: 'cissp-d3',
        topic: 'Crypto Models',
        count: 3,
      }),
    }).then((r) => r.json());
    expect(gf.cards).toHaveLength(3);

    // 7. AI Study Plan + milestone toggle
    const sp = await fetch(`${baseUrl}/api/ai/study-plan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        targetCert: 'BOTH',
        examDate: '2027-03-01',
        hoursPerWeek: 10,
        experienceLevel: 'Security Engineer',
      }),
    }).then((r) => r.json());
    expect(sp.studyPlan.weeks.length).toBeGreaterThanOrEqual(3);

    const firstMilestoneId = sp.studyPlan.weeks[0].milestones[0].id;
    const ms = await fetch(`${baseUrl}/api/study-plan/milestone`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ milestoneId: firstMilestoneId, completed: true }),
    }).then((r) => r.json());
    expect(ms.studyPlan.weeks[0].milestones[0].completed).toBe(true);

    // 8. AI Scenario Grade
    const sg = await fetch(`${baseUrl}/api/ai/grade-scenario`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        scenarioId: 'scen-board-iam-budget',
        response:
          'Align IAM and PAM directly to the lending app launch. Quantify ALE reduction and ROI versus safeguard cost, propose phased delivery with quick wins, log deferred items in the risk register for owner sign-off, and report MFA and privileged access KPIs and KRIs quarterly to the Audit Committee.',
      }),
    }).then((r) => r.json());
    expect(sg.evaluation.totalScore).toBeGreaterThan(50);

    // Verify full persisted state
    const finalState = await fetch(`${baseUrl}/api/state`).then((r) => r.json());
    expect(finalState.completedLessonIds).toContain('cissp-d1-l1');
    expect(finalState.chatMessages.length).toBeGreaterThanOrEqual(2);
    expect(finalState.customQuestions).toHaveLength(1);
    expect(finalState.customFlashcards).toHaveLength(3);
    expect(finalState.scenarioEvaluations).toHaveLength(1);
    expect(finalState.studyPlan).not.toBeNull();
  });
});
