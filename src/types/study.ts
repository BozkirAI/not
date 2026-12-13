export type ThemeId =
  | 'paper'
  | 'oled'
  | 'warm'
  | 'slate'
  | 'sepia'
  | 'sage'
  | 'contrast';

export type ReaderSize = 'sm' | 'md' | 'lg' | 'xl';

export type StudyMode = 'summary' | 'cards' | 'quiz';

export type MobilePane = 'source' | 'summary' | 'cards' | 'quiz';

export type Rating = 1 | 2 | 3 | 4; // 1: Tekrar, 2: Zor, 3: İyi, 4: Kolay

export type CardKind = 'cloze' | 'qa' | 'retry';

export interface FsrsState {
  stability: number;
  difficulty: number;
  reps: number;
  lapses: number;
  state: 'new' | 'learning' | 'review' | 'relearning';
  leitnerBox: 1 | 2 | 3 | 4 | 5;
  lastReviewAt: number | null;
  dueAt: number;
}

export interface Flashcard {
  id: string;
  front: string;
  back: string;
  kind: CardKind;
  hint?: string;
  sourceSentence?: string;
  tags: string[];
  fsrs: FsrsState;
}

export interface SummarySection {
  id: string;
  heading: string;
  level: 1 | 2 | 3;
  bullets: string[];
  terms: string[];
}

export interface DeckSummary {
  overview: string;
  sections: SummarySection[];
  keyConcepts: string[];
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  sourceSentence: string;
  concept: string;
}

export interface PageRangeInfo {
  from: number;
  to: number;
  total: number;
}

export interface StudyDeck {
  id: string;
  title: string;
  subject: string;
  createdAt: number;
  updatedAt: number;
  sourceType: 'sample' | 'text' | 'markdown' | 'pdf' | 'docx' | 'pptx' | 'ai-paste';
  sourceName: string;
  sourceText: string;
  pageRange?: PageRangeInfo;
  generator: 'offline' | 'openrouter' | 'ollama' | 'external-json';
  summary: DeckSummary;
  cards: Flashcard[];
  questions: QuizQuestion[];
}

export interface BackupPayload {
  app: 'bozkiredu-not';
  version: 1;
  exportedAt: string;
  decks: StudyDeck[];
}

export interface AiSettings {
  provider: 'openrouter' | 'ollama';
  openRouterApiKey: string;
  openRouterModel: string;
  customModelId: string;
  ollamaBaseUrl: string;
  ollamaModel: string;
  targetCards: number;
  targetQuestions: number;
}

export interface OpenRouterModelOption {
  id: string;
  label: string;
  note: string;
  contextLength?: number;
}

export interface ThemeMeta {
  id: ThemeId;
  label: string;
  bgHex: string;
  inkHex: string;
}

export const THEMES: ThemeMeta[] = [
  { id: 'paper', label: 'Saf Beyaz', bgHex: '#FFFFFF', inkHex: '#0A0A0A' },
  { id: 'oled', label: 'Saf Siyah OLED', bgHex: '#000000', inkHex: '#F5F5F5' },
  { id: 'warm', label: 'Sıcak Kâğıt', bgHex: '#FAF8F4', inkHex: '#1C1917' },
  { id: 'slate', label: 'Mürekkep Gri', bgHex: '#121417', inkHex: '#ECEFF4' },
  { id: 'sepia', label: 'Arşiv Sepya', bgHex: '#F3ECD8', inkHex: '#2B2318' },
  { id: 'sage', label: 'Defter Yeşili', bgHex: '#F3F6F3', inkHex: '#142018' },
  { id: 'contrast', label: 'Yüksek Kontrast', bgHex: '#FFFFFF', inkHex: '#000000' },
];
