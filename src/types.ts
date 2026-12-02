export type BoardTrack = 'both' | 'promotion' | 'som';

export type MasteryStatus = 'unseen' | 'review' | 'familiar' | 'ready';

export type ViewMode = 'library' | 'flashcards' | 'exam' | 'mock-board' | 'creeds';

export interface RegulationDoc {
  id: string;
  code: string;
  title: string;
  category: string;
  boardTrack: BoardTrack;
  publishedDate: string;
  isPreset: boolean;
  contentExcerpt: string;
  keyHighlights: string[];
  uploadedAt: string;
}

export interface BoardFlashcard {
  id: string;
  regulationId: string;
  regCode: string;
  citation: string;
  category: string;
  boardTrack: BoardTrack;
  difficulty: 'Foundational' | 'NCO Level' | 'Expert Board' | string;
  question: string;
  spokenAnswer: string;
  keyPoints: string[];
  mastery: MasteryStatus;
}

export interface ExamQuestion {
  id: string;
  regulationId: string;
  regCode: string;
  citation: string;
  category: string;
  boardTrack: BoardTrack;
  type: 'mcq' | 'scenario';
  question: string;
  options: string[];
  correctIndex: number;
  modelAnswer: string;
  explanation: string;
}

export interface ScenarioGradeResult {
  score: number;
  isGo: boolean;
  feedback: string;
  strengths: string[];
  improvements: string[];
}

export interface OralEvaluationResult {
  score: number;
  status: 'GO' | 'MARGINAL' | 'NO-GO' | string;
  bearingScore: number;
  accuracyScore: number;
  bearingFeedback: string;
  doctrinalFeedback: string;
  missingKeyPoints: string[];
  improvedSpokenResponse: string;
}

export interface VerbatimItem {
  id: string;
  title: string;
  subtitle: string;
  citation: string;
  category: 'creed' | 'orders' | 'song';
  stanzas: string[];
  criticalKeywords: string[];
  boardTips: string[];
}

export interface ExamAARRecord {
  id: string;
  date: string;
  boardTrack: BoardTrack;
  totalQuestions: number;
  scorePercent: number;
  status: 'GO' | 'NO-GO';
  regCodes: string[];
}
