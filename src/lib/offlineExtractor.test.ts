import { describe, expect, it } from 'vitest';
import { SAMPLE_LESSONS } from '../data/samples';
import { extractDefinitionsFromText, generateOfflineStudyPack } from './offlineExtractor';

describe('offlineExtractor (Yerel Türkçe Ders Notu Ayrıştırıcı)', () => {
  it('detects Turkish definitions using :, —, nedir, and denir patterns', () => {
    const defs = extractDefinitionsFromText([
      {
        text: 'Ribozom: Tüm canlı hücrelerde protein sentezini gerçekleştiren zarsız organeldir.',
        section: 'Organeller',
      },
      {
        text: 'Mitokondri — Oksijenli solunum yaparak hücrenin ATP enerjisini üreten çift zarlı yapıdır.',
        section: 'Organeller',
      },
      {
        text: 'Otoliz nedir? Lizozom zarının parçalanmasıyla hücrenin kendi kendini sindirmesi olayıdır.',
        section: 'Organeller',
      },
      {
        text: 'Tatlı suda yaşayan tek hücrelilerde fazla suyu dışarı atan keseciğe kontraktil koful denir.',
        section: 'Organeller',
      },
    ]);

    const terms = defs.map((d) => d.term.toLocaleLowerCase('tr-TR'));
    expect(terms).toContain('ribozom');
    expect(terms).toContain('mitokondri');
    expect(terms).toContain('otoliz');
    expect(terms).toContain('kontraktil koful');
  });

  it('produces summary sections, Cloze/QA cards, and 4-option MCQs for every built-in Turkish sample', () => {
    for (const sample of SAMPLE_LESSONS) {
      const pack = generateOfflineStudyPack(sample.content, { title: sample.title });
      expect(pack.title).toBe(sample.title);
      expect(pack.summary.sections.length).toBeGreaterThanOrEqual(3);
      expect(pack.summary.keyConcepts.length).toBeGreaterThanOrEqual(5);
      expect(pack.cards.length).toBeGreaterThanOrEqual(6);
      expect(pack.cards.some((c) => c.kind === 'cloze' && c.front.includes('[...]'))).toBe(true);
      expect(pack.questions.length).toBeGreaterThanOrEqual(4);

      for (const q of pack.questions) {
        expect(q.options).toHaveLength(4);
        expect(q.correctIndex).toBeGreaterThanOrEqual(0);
        expect(q.correctIndex).toBeLessThan(4);
        expect(new Set(q.options).size).toBe(4);
        expect(q.sourceSentence.length).toBeGreaterThan(10);
      }
    }
  });

  it('handles empty or whitespace-only text without throwing', () => {
    const empty = generateOfflineStudyPack('   \n  ');
    expect(empty.cards).toHaveLength(0);
    expect(empty.questions).toHaveLength(0);
    expect(empty.summary.sections).toHaveLength(0);
  });
});
