import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import type {
  ChatMessage,
  Flashcard,
  FlashcardProgress,
  Question,
  QuizAttempt,
  ScenarioEvaluation,
  StudyPlan,
  UserPreferences,
} from '../src/types/index.js';

export const DEFAULT_PREFERENCES: UserPreferences = {
  activeTrack: 'ALL',
  onboardingDismissed: false,
  cisspExamDate: '2027-03-15',
  cismExamDate: '2027-04-20',
  dailyGoalMinutes: 45,
  theme: 'light',
  displayName: 'Security Leader',
};

let dbInstance: DatabaseSync | null = null;
let currentDbPath: string | null = null;

export function getDb(customPath?: string): DatabaseSync {
  const dataDir = process.env.DATA_DIR
    ? path.resolve(process.env.DATA_DIR)
    : path.resolve(process.cwd(), 'data');
  const dbPath = customPath ?? path.join(dataDir, 'aegispath.sqlite');

  if (dbInstance && currentDbPath === dbPath) {
    return dbInstance;
  }

  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec(`PRAGMA journal_mode = WAL;`);
  db.exec(`PRAGMA foreign_keys = ON;`);
  initSchema(db);

  dbInstance = db;
  currentDbPath = dbPath;
  return db;
}

export function closeDb(): void {
  if (dbInstance) {
    try {
      dbInstance.close();
    } catch {
      // ignore close errors
    }
    dbInstance = null;
    currentDbPath = null;
  }
}

function initSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS preferences (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      data_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS lesson_progress (
      lesson_id TEXT PRIMARY KEY,
      completed_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS bookmarked_questions (
      question_id TEXT PRIMARY KEY,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS custom_questions (
      id TEXT PRIMARY KEY,
      cert TEXT NOT NULL,
      domain_id TEXT NOT NULL,
      data_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS custom_flashcards (
      id TEXT PRIMARY KEY,
      cert TEXT NOT NULL,
      domain_id TEXT NOT NULL,
      data_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS flashcard_progress (
      card_id TEXT PRIMARY KEY,
      data_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS quiz_attempts (
      id TEXT PRIMARY KEY,
      cert TEXT NOT NULL,
      mode TEXT NOT NULL,
      data_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS scenario_evaluations (
      id TEXT PRIMARY KEY,
      scenario_id TEXT NOT NULL,
      data_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS study_plans (
      id TEXT PRIMARY KEY,
      data_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS chat_messages (
      id TEXT PRIMARY KEY,
      role TEXT NOT NULL,
      persona TEXT NOT NULL,
      data_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS study_activity (
      date_key TEXT PRIMARY KEY,
      minutes INTEGER NOT NULL DEFAULT 0,
      xp INTEGER NOT NULL DEFAULT 0
    );
  `);

  const existing = db.prepare(`SELECT data_json FROM preferences WHERE id = 1`).get();
  if (!existing) {
    db.prepare(`INSERT INTO preferences (id, data_json, updated_at) VALUES (1, ?, ?)`).run(
      JSON.stringify(DEFAULT_PREFERENCES),
      new Date().toISOString()
    );
  }
}

export function getPreferences(db: DatabaseSync): UserPreferences {
  const row = db.prepare(`SELECT data_json FROM preferences WHERE id = 1`).get() as
    | { data_json: string }
    | undefined;
  if (!row) return { ...DEFAULT_PREFERENCES };
  return { ...DEFAULT_PREFERENCES, ...JSON.parse(row.data_json) };
}

export function updatePreferences(
  db: DatabaseSync,
  patch: Partial<UserPreferences>
): UserPreferences {
  const merged = { ...getPreferences(db), ...patch };
  db.prepare(`UPDATE preferences SET data_json = ?, updated_at = ? WHERE id = 1`).run(
    JSON.stringify(merged),
    new Date().toISOString()
  );
  return merged;
}

export function logStudyActivity(
  db: DatabaseSync,
  minutesDelta: number,
  xpDelta: number,
  date: Date = new Date()
): void {
  const dateKey = date.toISOString().slice(0, 10);
  db.prepare(
    `INSERT INTO study_activity (date_key, minutes, xp) VALUES (?, ?, ?)
     ON CONFLICT(date_key) DO UPDATE SET
       minutes = minutes + excluded.minutes,
       xp = xp + excluded.xp`
  ).run(dateKey, Math.max(0, Math.round(minutesDelta)), Math.max(0, Math.round(xpDelta)));
}

export function getActivityMap(db: DatabaseSync): Map<string, { minutes: number; xp: number }> {
  const rows = db.prepare(`SELECT date_key, minutes, xp FROM study_activity`).all() as {
    date_key: string;
    minutes: number;
    xp: number;
  }[];
  const map = new Map<string, { minutes: number; xp: number }>();
  for (const r of rows) {
    map.set(r.date_key, { minutes: r.minutes, xp: r.xp });
  }
  return map;
}

export function getCompletedLessonIds(db: DatabaseSync): string[] {
  const rows = db.prepare(`SELECT lesson_id FROM lesson_progress ORDER BY completed_at ASC`).all() as {
    lesson_id: string;
  }[];
  return rows.map((r) => r.lesson_id);
}

export function setLessonCompleted(db: DatabaseSync, lessonId: string, completed: boolean): void {
  if (completed) {
    const exists = db.prepare(`SELECT 1 FROM lesson_progress WHERE lesson_id = ?`).get(lessonId);
    db.prepare(
      `INSERT OR REPLACE INTO lesson_progress (lesson_id, completed_at) VALUES (?, ?)`
    ).run(lessonId, new Date().toISOString());
    if (!exists) {
      logStudyActivity(db, 6, 40);
    }
  } else {
    db.prepare(`DELETE FROM lesson_progress WHERE lesson_id = ?`).run(lessonId);
  }
}

export function getBookmarkedQuestionIds(db: DatabaseSync): string[] {
  const rows = db.prepare(`SELECT question_id FROM bookmarked_questions`).all() as {
    question_id: string;
  }[];
  return rows.map((r) => r.question_id);
}

export function setQuestionBookmarked(
  db: DatabaseSync,
  questionId: string,
  bookmarked: boolean
): void {
  if (bookmarked) {
    db.prepare(
      `INSERT OR REPLACE INTO bookmarked_questions (question_id, created_at) VALUES (?, ?)`
    ).run(questionId, new Date().toISOString());
  } else {
    db.prepare(`DELETE FROM bookmarked_questions WHERE question_id = ?`).run(questionId);
  }
}

export function getCustomQuestions(db: DatabaseSync): Question[] {
  const rows = db
    .prepare(`SELECT data_json FROM custom_questions ORDER BY created_at DESC`)
    .all() as { data_json: string }[];
  return rows.map((r) => JSON.parse(r.data_json));
}

export function saveCustomQuestion(db: DatabaseSync, question: Question): void {
  db.prepare(
    `INSERT OR REPLACE INTO custom_questions (id, cert, domain_id, data_json, created_at) VALUES (?, ?, ?, ?, ?)`
  ).run(
    question.id,
    question.cert,
    question.domainId,
    JSON.stringify(question),
    question.createdAt ?? new Date().toISOString()
  );
}

export function getCustomFlashcards(db: DatabaseSync): Flashcard[] {
  const rows = db
    .prepare(`SELECT data_json FROM custom_flashcards ORDER BY created_at DESC`)
    .all() as { data_json: string }[];
  return rows.map((r) => JSON.parse(r.data_json));
}

export function saveCustomFlashcard(db: DatabaseSync, card: Flashcard): void {
  db.prepare(
    `INSERT OR REPLACE INTO custom_flashcards (id, cert, domain_id, data_json, created_at) VALUES (?, ?, ?, ?, ?)`
  ).run(card.id, card.cert, card.domainId, JSON.stringify(card), new Date().toISOString());
}

export function deleteCustomFlashcard(db: DatabaseSync, cardId: string): void {
  db.prepare(`DELETE FROM custom_flashcards WHERE id = ?`).run(cardId);
  db.prepare(`DELETE FROM flashcard_progress WHERE card_id = ?`).run(cardId);
}

export function getFlashcardProgressMap(db: DatabaseSync): Record<string, FlashcardProgress> {
  const rows = db.prepare(`SELECT card_id, data_json FROM flashcard_progress`).all() as {
    card_id: string;
    data_json: string;
  }[];
  const map: Record<string, FlashcardProgress> = {};
  for (const r of rows) {
    map[r.card_id] = JSON.parse(r.data_json);
  }
  return map;
}

export function saveFlashcardProgress(db: DatabaseSync, progress: FlashcardProgress): void {
  db.prepare(
    `INSERT OR REPLACE INTO flashcard_progress (card_id, data_json, updated_at) VALUES (?, ?, ?)`
  ).run(progress.cardId, JSON.stringify(progress), new Date().toISOString());
  logStudyActivity(db, 1, 10);
}

export function getQuizAttempts(db: DatabaseSync): QuizAttempt[] {
  const rows = db
    .prepare(`SELECT data_json FROM quiz_attempts ORDER BY created_at DESC LIMIT 100`)
    .all() as { data_json: string }[];
  return rows.map((r) => JSON.parse(r.data_json));
}

export function saveQuizAttempt(db: DatabaseSync, attempt: QuizAttempt): void {
  db.prepare(
    `INSERT OR REPLACE INTO quiz_attempts (id, cert, mode, data_json, created_at) VALUES (?, ?, ?, ?, ?)`
  ).run(attempt.id, attempt.cert, attempt.mode, JSON.stringify(attempt), attempt.createdAt);
  const minutes = Math.max(2, Math.round(attempt.durationSeconds / 60));
  const xp = attempt.correctCount * 15 + (attempt.passed ? 50 : 15);
  logStudyActivity(db, minutes, xp);
}

export function getScenarioEvaluations(db: DatabaseSync): ScenarioEvaluation[] {
  const rows = db
    .prepare(`SELECT data_json FROM scenario_evaluations ORDER BY created_at DESC LIMIT 50`)
    .all() as { data_json: string }[];
  return rows.map((r) => JSON.parse(r.data_json));
}

export function saveScenarioEvaluation(db: DatabaseSync, evaluation: ScenarioEvaluation): void {
  const id = evaluation.id ?? `eval_${Date.now().toString(36)}`;
  const record = { ...evaluation, id };
  db.prepare(
    `INSERT OR REPLACE INTO scenario_evaluations (id, scenario_id, data_json, created_at) VALUES (?, ?, ?, ?)`
  ).run(id, record.scenarioId, JSON.stringify(record), record.createdAt);
  logStudyActivity(db, 10, 60);
}

export function getLatestStudyPlan(db: DatabaseSync): StudyPlan | null {
  const row = db
    .prepare(`SELECT data_json FROM study_plans ORDER BY updated_at DESC LIMIT 1`)
    .get() as { data_json: string } | undefined;
  return row ? JSON.parse(row.data_json) : null;
}

export function saveStudyPlan(db: DatabaseSync, plan: StudyPlan): void {
  db.prepare(
    `INSERT OR REPLACE INTO study_plans (id, data_json, updated_at) VALUES (?, ?, ?)`
  ).run(plan.id, JSON.stringify(plan), new Date().toISOString());
}

export function getChatMessages(db: DatabaseSync): ChatMessage[] {
  const rows = db
    .prepare(`SELECT data_json FROM chat_messages ORDER BY created_at ASC LIMIT 120`)
    .all() as { data_json: string }[];
  return rows.map((r) => JSON.parse(r.data_json));
}

export function saveChatMessage(db: DatabaseSync, msg: ChatMessage): void {
  db.prepare(
    `INSERT OR REPLACE INTO chat_messages (id, role, persona, data_json, created_at) VALUES (?, ?, ?, ?, ?)`
  ).run(msg.id, msg.role, msg.persona, JSON.stringify(msg), msg.createdAt);
}

export function clearChatMessages(db: DatabaseSync): void {
  db.prepare(`DELETE FROM chat_messages`).run();
}

export function resetAllData(db: DatabaseSync): void {
  db.exec(`
    DELETE FROM lesson_progress;
    DELETE FROM bookmarked_questions;
    DELETE FROM custom_questions;
    DELETE FROM custom_flashcards;
    DELETE FROM flashcard_progress;
    DELETE FROM quiz_attempts;
    DELETE FROM scenario_evaluations;
    DELETE FROM study_plans;
    DELETE FROM chat_messages;
    DELETE FROM study_activity;
  `);
  db.prepare(`UPDATE preferences SET data_json = ?, updated_at = ? WHERE id = 1`).run(
    JSON.stringify(DEFAULT_PREFERENCES),
    new Date().toISOString()
  );
}

export function exportAllData(db: DatabaseSync) {
  return {
    exportedAt: new Date().toISOString(),
    version: 1,
    preferences: getPreferences(db),
    completedLessonIds: getCompletedLessonIds(db),
    bookmarkedQuestionIds: getBookmarkedQuestionIds(db),
    customQuestions: getCustomQuestions(db),
    customFlashcards: getCustomFlashcards(db),
    flashcardProgress: getFlashcardProgressMap(db),
    quizAttempts: getQuizAttempts(db),
    scenarioEvaluations: getScenarioEvaluations(db),
    studyPlan: getLatestStudyPlan(db),
    chatMessages: getChatMessages(db),
  };
}

export function importAllData(db: DatabaseSync, payload: Record<string, unknown>): void {
  resetAllData(db);
  if (payload.preferences && typeof payload.preferences === 'object') {
    updatePreferences(db, payload.preferences as Partial<UserPreferences>);
  }
  if (Array.isArray(payload.completedLessonIds)) {
    for (const id of payload.completedLessonIds) {
      if (typeof id === 'string') setLessonCompleted(db, id, true);
    }
  }
  if (Array.isArray(payload.bookmarkedQuestionIds)) {
    for (const id of payload.bookmarkedQuestionIds) {
      if (typeof id === 'string') setQuestionBookmarked(db, id, true);
    }
  }
  if (Array.isArray(payload.customQuestions)) {
    for (const q of payload.customQuestions) {
      if (q && typeof q === 'object' && 'id' in q) saveCustomQuestion(db, q as Question);
    }
  }
  if (Array.isArray(payload.customFlashcards)) {
    for (const c of payload.customFlashcards) {
      if (c && typeof c === 'object' && 'id' in c) saveCustomFlashcard(db, c as Flashcard);
    }
  }
  if (payload.flashcardProgress && typeof payload.flashcardProgress === 'object') {
    for (const p of Object.values(payload.flashcardProgress as Record<string, FlashcardProgress>)) {
      if (p && p.cardId) saveFlashcardProgress(db, p);
    }
  }
  if (Array.isArray(payload.quizAttempts)) {
    for (const a of payload.quizAttempts) {
      if (a && typeof a === 'object' && 'id' in a) saveQuizAttempt(db, a as QuizAttempt);
    }
  }
  if (Array.isArray(payload.scenarioEvaluations)) {
    for (const e of payload.scenarioEvaluations) {
      if (e && typeof e === 'object' && 'scenarioId' in e)
        saveScenarioEvaluation(db, e as ScenarioEvaluation);
    }
  }
  if (payload.studyPlan && typeof payload.studyPlan === 'object') {
    saveStudyPlan(db, payload.studyPlan as StudyPlan);
  }
}
