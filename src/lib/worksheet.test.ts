import { describe, expect, it } from 'vitest';
import { SAMPLE_LESSONS } from '../data/samples';
import type { StudyDeck } from '../types/study';
import { generateOfflineStudyPack } from './offlineExtractor';
import { buildWorksheetModel } from './worksheet';

function makeSampleDeck(): StudyDeck {
  const sample = SAMPLE_LESSONS[0]!;
  const gen = generateOfflineStudyPack(sample.content, { title: sample.title });
  return {
    id: 'deck-ws',
    title: gen.title,
    subject: sample.subject,
    createdAt: 1000,
    updatedAt: 1000,
    sourceType: 'sample',
    sourceName: '9. Sınıf Biyoloji',
    sourceText: sample.content,
    generator: 'offline',
    summary: gen.summary,
    cards: gen.cards,
    questions: gen.questions,
  };
}

describe('worksheet (A4 Çalışma Kâğıdı ve Cevap Anahtarı)', () => {
  it('builds complete worksheet with summary, blank-line cloze questions, and A-D quiz with answer key', () => {
    const deck = makeSampleDeck();
    const model = buildWorksheetModel(deck);

    expect(model.title).toBe(deck.title);
    expect(model.sections.length).toBeGreaterThanOrEqual(3);
    expect(model.clozeItems.length).toBeGreaterThan(0);
    expect(model.clozeItems.some((c) => c.prompt.includes('________________'))).toBe(true);
    expect(model.quizItems.length).toBeGreaterThan(0);

    for (const q of model.quizItems) {
      expect(q.options.map((o) => o.letter)).toEqual(['A', 'B', 'C', 'D']);
      expect(['A', 'B', 'C', 'D']).toContain(q.correctLetter);
    }
  });

  it('respects section toggle options cleanly', () => {
    const deck = makeSampleDeck();
    const onlyQuiz = buildWorksheetModel(deck, {
      includeSummary: false,
      includeCloze: false,
      includeQuiz: true,
      maxQuestions: 3,
    });

    expect(onlyQuiz.sections).toHaveLength(0);
    expect(onlyQuiz.keyConcepts).toHaveLength(0);
    expect(onlyQuiz.clozeItems).toHaveLength(0);
    expect(onlyQuiz.quizItems).toHaveLength(3);
  });
});
