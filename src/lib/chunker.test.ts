import { describe, expect, it } from 'vitest';
import { chunkText } from './chunker';

describe('chunkText', () => {
  it('returns empty array for blank input', () => {
    expect(chunkText('   \n\n  ')).toEqual([]);
  });

  it('keeps short notes in a single chunk', () => {
    const text = 'Kısa bir biyoloji dersi notu.';
    const chunks = chunkText(text, { maxChars: 1000 });
    expect(chunks).toHaveLength(1);
    expect(chunks[0]?.text).toBe(text);
    expect(chunks[0]?.charCount).toBe(text.length);
  });

  it('splits long multi-paragraph text within maxChars and keeps sequential indices', () => {
    const para = 'Elektrik akımı bir iletkenin kesitinden birim zamanda geçen yük miktarıdır. '.repeat(8);
    const longDoc = [para, para, para, para].join('\n\n');
    const chunks = chunkText(longDoc, { maxChars: 700, overlapChars: 100 });

    expect(chunks.length).toBeGreaterThan(2);
    chunks.forEach((chunk, idx) => {
      expect(chunk.index).toBe(idx);
      expect(chunk.charCount).toBeLessThanOrEqual(700);
      expect(chunk.text.length).toBeGreaterThan(0);
    });
  });

  it('splits an oversized single paragraph cleanly on sentence boundaries', () => {
    const singleLongPara = Array.from(
      { length: 25 },
      (_, i) => `Cümle ${i + 1}: Osmanlı diplomasisi on yedinci yüzyılda değişim göstermiştir.`
    ).join(' ');
    const chunks = chunkText(singleLongPara, { maxChars: 450, overlapChars: 0 });
    expect(chunks.length).toBeGreaterThanOrEqual(3);
    for (const chunk of chunks) {
      expect(chunk.charCount).toBeLessThanOrEqual(450);
    }
  });
});
