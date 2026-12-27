export type CertTrack = 'CISSP' | 'CISM';
export type TrackFilter = 'ALL' | CertTrack;
export type Difficulty = 'easy' | 'medium' | 'hard';
export type CognitiveTag =
  | 'Managerial'
  | 'Risk & Governance'
  | 'Technical'
  | 'Legal & Ethics'
  | 'Incident Response'
  | 'Architecture';

export interface GlossaryTerm {
  term: string;
  definition: string;
}

export interface MnemonicAid {
  title: string;
  acronym: string;
  breakdown: string;
  examTip: string;
}

export interface LessonSection {
  heading: string;
  body: string;
  keyPoints?: string[];
  callout?: {
    type: 'mindset' | 'trap' | 'formula' | 'note';
    title: string;
    content: string;
  };
  table?: {
    headers: string[];
    rows: string[][];
  };
}

export interface Lesson {
  id: string;
  cert: CertTrack;
  domainId: string;
  order: number;
  title: string;
  summary: string;
  readMinutes: number;
  difficulty: Difficulty;
  examTip: string;
  sections: LessonSection[];
}

export interface DomainInfo {
  id: string;
  cert: CertTrack;
  number: number;
  code: string;
  title: string;
  shortTitle: string;
  weight: number;
  previousWeightNote?: string;
  description: string;
  mindsetSummary: string;
  keyTopics: string[];
  glossary: GlossaryTerm[];
  mnemonics: MnemonicAid[];
  color: string;
}

export interface CrosswalkMapping {
  cismDomainId: string;
  cismTitle: string;
  cismWeight: number;
  cisspMappings: {
    domainId: string;
    domainCode: string;
    title: string;
    overlap: 'Primary' | 'Strong' | 'Supporting';
    overlapPercent: number;
    focusShift: string;
  }[];
  transitionTip: string;
}

export interface Question {
  id: string;
  cert: CertTrack;
  domainId: string;
  subtopic: string;
  difficulty: Difficulty;
  cognitiveTag: CognitiveTag;
  stem: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  distractorExplanations: [string, string, string, string];
  managerTip: string;
  source?: 'curated' | 'ai-generated';
  createdAt?: string;
}

export interface Flashcard {
  id: string;
  cert: CertTrack;
  domainId: string;
  deck: string;
  front: string;
  back: string;
  mnemonic?: string;
  source?: 'curated' | 'custom' | 'ai-generated';
}

export type Sm2Rating = 1 | 2 | 3 | 4; // 1=Again, 2=Hard, 3=Good, 4=Easy

export interface FlashcardProgress {
  cardId: string;
  repetitions: number;
  interval: number; // days
  easeFactor: number;
  nextReviewAt: string; // ISO
  lastReviewedAt?: string;
  lastRating?: Sm2Rating;
}

export interface ExecutiveScenario {
  id: string;
  cert: CertTrack;
  domainId: string;
  title: string;
  role: string;
  difficulty: Difficulty;
  estimatedMinutes: number;
  context: string;
  prompt: string;
  constraints: string[];
  rubric: {
    pillar: string;
    weight: number;
    keywords: string[];
    criteria: string;
  }[];
  modelAnswer: string;
}

export interface ScenarioEvaluation {
  id?: string;
  scenarioId: string;
  response: string;
  totalScore: number;
  readinessBand: 'Board-Ready' | 'Strong Manager' | 'Developing' | 'Needs Focus';
  pillars: {
    pillar: string;
    score: number;
    weight: number;
    feedback: string;
  }[];
  strengths: string[];
  gaps: string[];
  executiveSummary: string;
  modelAnswer: string;
  aiMeta: AiMeta;
  createdAt: string;
}

export type AiProvider = 'builtin' | 'gemini' | 'openai' | 'anthropic';

export interface AiClientConfig {
  provider: AiProvider;
  apiKey?: string;
  model?: string;
  baseUrl?: string;
}

export interface AiStatusResponse {
  activeMode: 'live' | 'builtin';
  provider: AiProvider;
  model: string;
  serverConfigured: boolean;
  serverProvider: AiProvider | null;
  serverModel: string | null;
  label: string;
}

export interface AiMeta {
  mode: 'live' | 'builtin';
  provider: AiProvider;
  model: string;
  latencyMs?: number;
}

export type TutorPersona =
  | 'manager'
  | 'socratic'
  | 'comparator'
  | 'bridge';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  persona: TutorPersona;
  contextLabel?: string;
  aiMeta?: AiMeta;
  createdAt: string;
}

export interface StudyPlanMilestone {
  id: string;
  title: string;
  type: 'lesson' | 'quiz' | 'flashcards' | 'lab' | 'review';
  cert: CertTrack | 'BOTH';
  domainId?: string;
  estimatedMinutes: number;
  completed: boolean;
}

export interface StudyPlanWeek {
  weekNumber: number;
  theme: string;
  focusHours: number;
  summary: string;
  milestones: StudyPlanMilestone[];
}

export interface StudyPlan {
  id: string;
  title: string;
  targetCert: CertTrack | 'BOTH';
  examDate: string;
  hoursPerWeek: number;
  experienceLevel: string;
  weeks: StudyPlanWeek[];
  createdAt: string;
  aiMeta: AiMeta;
}

export interface QuizSessionAnswer {
  questionId: string;
  domainId: string;
  difficulty: Difficulty;
  selectedIndex: number;
  correctIndex: number;
  isCorrect: boolean;
  timeSeconds: number;
}

export interface QuizAttempt {
  id: string;
  cert: CertTrack;
  mode: 'study' | 'cat' | 'timed';
  totalQuestions: number;
  correctCount: number;
  accuracy: number;
  scaledScore: number;
  passed: boolean;
  durationSeconds: number;
  domainBreakdown: {
    domainId: string;
    total: number;
    correct: number;
    accuracy: number;
  }[];
  answers: QuizSessionAnswer[];
  createdAt: string;
}

export interface UserPreferences {
  activeTrack: TrackFilter;
  onboardingDismissed: boolean;
  cisspExamDate: string;
  cismExamDate: string;
  dailyGoalMinutes: number;
  theme: 'light' | 'dark';
  displayName: string;
}

export interface DomainReadiness {
  domainId: string;
  cert: CertTrack;
  code: string;
  shortTitle: string;
  weight: number;
  lessonsCompleted: number;
  lessonsTotal: number;
  questionsAnswered: number;
  questionsCorrect: number;
  quizAccuracy: number;
  flashcardsDue: number;
  flashcardsMastered: number;
  flashcardsTotal: number;
  masteryScore: number; // 0-100
}

export interface DashboardSummary {
  cisspReadiness: number;
  cismReadiness: number;
  cisspProjectedScore: number; // 200-1000
  cismProjectedScore: number; // 200-800
  totalLessonsCompleted: number;
  totalLessons: number;
  totalQuestionsAnswered: number;
  overallAccuracy: number;
  totalFlashcardsMastered: number;
  totalFlashcardsDue: number;
  totalFlashcards: number;
  scenariosCompleted: number;
  studyStreakDays: number;
  xpPoints: number;
  todayMinutes: number;
  domainReadiness: DomainReadiness[];
  weakestDomains: DomainReadiness[];
  recentAttempts: QuizAttempt[];
  scoreTrend: {
    date: string;
    label: string;
    accuracy: number;
    cert: CertTrack;
    mode: string;
  }[];
  activityByDay: {
    date: string;
    label: string;
    minutes: number;
  }[];
}

export interface AppBootstrapState {
  preferences: UserPreferences;
  completedLessonIds: string[];
  bookmarkedQuestionIds: string[];
  customQuestions: Question[];
  customFlashcards: Flashcard[];
  flashcardProgress: Record<string, FlashcardProgress>;
  studyPlan: StudyPlan | null;
  scenarioEvaluations: ScenarioEvaluation[];
  chatMessages: ChatMessage[];
  dashboard: DashboardSummary;
  aiStatus: AiStatusResponse;
}
