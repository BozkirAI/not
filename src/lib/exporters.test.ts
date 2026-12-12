import { describe, expect, it } from 'vitest';
import { SAMPLE_LESSONS } from '../data/samples';
import type { StudyDeck } from '../types/study';
import {
  applyBackupImport,
  exportAnkiTsv,
  exportBackupJson,
  exportDeckMarkdown,
  parseBackupJson,
} from './exporters';
import { generateOfflineStudyPack } from './offlineExtractor';

function buildDeck(id: string, title: string, updatedAt: number): StudyDeck {
  const sample = SAMPLE_LESSONS[0]!;
  const gen = generateOfflineStudyPack(sample.content, { title });
  return {
    id,
    title,
    subject: 'Biyoloji',
    createdAt: updatedAt - 1000,
    updatedAt,
    sourceType: 'sample',
    sourceName: '9. Sınıf Biyoloji',
    sourceText: sample.content,
    generator: 'offline',
    summary: gen.summary,
    cards: gen.cards,
    questions: gen.questions,
  };
}

describe('exporters (JSON backup merge/overwrite, Anki TSV, Markdown)', () => {
  it('round-trips JSON backup and supports merge vs overwrite strategies', () => {
    const deckA = buildDeck('deck-a', 'Hücre Eski', 1000);
    const deckAUpdated = buildDeck('deck-a', 'Hücre Güncel', 2000);
    const deckB = buildDeck('deck-b', 'Elektrik Akımı', 1500);

    const json = exportBackupJson([deckAUpdated, deckB]);
    const parsed = parseBackupJson(json);
    expect(parsed).toHaveLength(2);

    const merged = applyBackupImport([deckA], parsed, 'merge');
    expect(merged).toHaveLength(2);
    expect(merged.find((d) => d.id === 'deck-a')?.title).toBe('Hücre Güncel');

    const overwritten = applyBackupImport([deckA, buildDeck('deck-old', 'Eski', 500)], [deckB], 'overwrite');
    expect(overwritten).toHaveLength(1);
    expect(overwritten[0]?.id).toBe('deck-b');
  });

  it('exports valid Anki TSV with headers, escaped tabs/newlines, and tags', () => {
    const deck = buildDeck('deck-anki', '9. Sınıf Hücre', 1000);
    deck.cards[0]!.front = 'Soru\tsatır 1\nsatır 2';
    const tsv = exportAnkiTsv(deck);
    const lines = tsv.split('\n');

    expect(lines[0]).toBe('#separator:tab');
    expect(lines[1]).toBe('#html:true');
    expect(lines[2]).toBe('#tags column:3');

    const firstRowCols = lines[3]!.split('\t');
    expect(firstRowCols).toHaveLength(3);
    expect(firstRowCols[0]).toBe('Soru satır 1<br>satır 2');
    expect(firstRowCols[2]).toContain('BozkirEduNot');
  });

  it('exports structured Markdown summary including sections, cards, and quiz questions', () => {
    const deck = buildDeck('deck-md', '9. Sınıf Biyoloji: Hücre', 1000);
    const md = exportDeckMarkdown(deck);
    expect(md).toContain('# 9. Sınıf Biyoloji: Hücre');
    expect(md).toContain('## Anahtar Kavramlar');
    expect(md).toContain('## Okuma Özeti');
    expect(md).toContain('## Bilgi Kartları');
    expect(md).toContain('## Mini Test Soruları');
  });
});
