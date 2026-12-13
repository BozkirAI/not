import type { StudyDeck, SummarySection } from '../types/study';

export interface WorksheetOptions {
  includeSummary: boolean;
  includeCloze: boolean;
  includeQuiz: boolean;
  includeAnswerKey: boolean;
  includeStudentHeader: boolean;
  maxCards?: number;
  maxQuestions?: number;
}

export const DEFAULT_WORKSHEET_OPTIONS: WorksheetOptions = {
  includeSummary: true,
  includeCloze: true,
  includeQuiz: true,
  includeAnswerKey: true,
  includeStudentHeader: true,
  maxCards: 10,
  maxQuestions: 8,
};

export interface WorksheetClozeItem {
  number: number;
  prompt: string;
  answer: string;
  hint?: string;
}

export interface WorksheetQuizItem {
  number: number;
  question: string;
  options: Array<{ letter: string; text: string }>;
  correctLetter: string;
  explanation: string;
}

export interface WorksheetModel {
  title: string;
  sourceName: string;
  dateLabel: string;
  keyConcepts: string[];
  sections: SummarySection[];
  clozeItems: WorksheetClozeItem[];
  quizItems: WorksheetQuizItem[];
}

const LETTERS = ['A', 'B', 'C', 'D', 'E'];

function cleanCardPrompt(front: string): string {
  return front
    .replace(/^Boşluğu doldur:\s*/i, '')
    .replace(/\[\.{3}\]/g, '________________')
    .replace(/\[…\]/g, '________________')
    .trim();
}

export function buildWorksheetModel(
  deck: StudyDeck,
  options: Partial<WorksheetOptions> = {}
): WorksheetModel {
  const opts = { ...DEFAULT_WORKSHEET_OPTIONS, ...options };
  const dateLabel = new Intl.DateTimeFormat('tr-TR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  const maxCards = Math.max(0, opts.maxCards ?? 10);
  const maxQuestions = Math.max(0, opts.maxQuestions ?? 8);

  const clozeItems: WorksheetClozeItem[] = opts.includeCloze
    ? deck.cards.slice(0, maxCards).map((card, idx) => ({
        number: idx + 1,
        prompt: cleanCardPrompt(card.front),
        answer: card.back,
        hint: card.hint,
      }))
    : [];

  const quizItems: WorksheetQuizItem[] = opts.includeQuiz
    ? deck.questions.slice(0, maxQuestions).map((q, idx) => ({
        number: idx + 1,
        question: q.question,
        options: q.options.map((text, optIdx) => ({
          letter: LETTERS[optIdx] ?? String(optIdx + 1),
          text,
        })),
        correctLetter: LETTERS[q.correctIndex] ?? String(q.correctIndex + 1),
        explanation: q.explanation,
      }))
    : [];

  return {
    title: deck.title,
    sourceName: deck.sourceName,
    dateLabel,
    keyConcepts: opts.includeSummary ? deck.summary.keyConcepts : [],
    sections: opts.includeSummary ? deck.summary.sections : [],
    clozeItems,
    quizItems,
  };
}
