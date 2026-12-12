export interface TextChunk {
  index: number;
  text: string;
  charCount: number;
}

export interface ChunkOptions {
  maxChars?: number;
  overlapChars?: number;
}

/**
 * Splits long lecture notes or PDF extracts into clean paragraph/sentence-aligned chunks.
 * Guarantees no chunk exceeds maxChars (unless a single unbroken word does) and preserves context via optional overlap.
 */
export function chunkText(input: string, options: ChunkOptions = {}): TextChunk[] {
  const maxChars = Math.max(400, options.maxChars ?? 6000);
  const overlapChars = clampOverlap(options.overlapChars ?? 250, maxChars);

  const normalized = input
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  if (!normalized) return [];
  if (normalized.length <= maxChars) {
    return [{ index: 0, text: normalized, charCount: normalized.length }];
  }

  const paragraphs = normalized.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  const units: string[] = [];

  for (const para of paragraphs) {
    if (para.length <= maxChars) {
      units.push(para);
      continue;
    }
    // Split oversized paragraph by sentence boundaries
    const sentences = para.split(/(?<=[.!?])\s+/).filter(Boolean);
    let current = '';
    for (const sentence of sentences) {
      if (sentence.length > maxChars) {
        if (current) {
          units.push(current.trim());
          current = '';
        }
        // Hard slice very long sentence on word boundaries
        let offset = 0;
        while (offset < sentence.length) {
          let end = Math.min(offset + maxChars, sentence.length);
          if (end < sentence.length) {
            const lastSpace = sentence.lastIndexOf(' ', end);
            if (lastSpace > offset + Math.floor(maxChars * 0.5)) {
              end = lastSpace;
            }
          }
          units.push(sentence.slice(offset, end).trim());
          offset = end;
        }
      } else if ((current ? current.length + 1 : 0) + sentence.length > maxChars) {
        if (current) units.push(current.trim());
        current = sentence;
      } else {
        current = current ? `${current} ${sentence}` : sentence;
      }
    }
    if (current.trim()) units.push(current.trim());
  }

  const chunks: TextChunk[] = [];
  let buffer = '';

  const flush = () => {
    const trimmed = buffer.trim();
    if (!trimmed) return;
    chunks.push({
      index: chunks.length,
      text: trimmed,
      charCount: trimmed.length,
    });
  };

  for (const unit of units) {
    const candidate = buffer ? `${buffer}\n\n${unit}` : unit;
    if (candidate.length <= maxChars) {
      buffer = candidate;
    } else {
      flush();
      if (overlapChars > 0 && buffer.length > 0) {
        const tail = extractTail(buffer, overlapChars);
        if (tail && tail.length + 2 + unit.length <= maxChars) {
          buffer = `${tail}\n\n${unit}`;
        } else {
          buffer = unit;
        }
      } else {
        buffer = unit;
      }
    }
  }
  flush();

  return chunks;
}

function clampOverlap(overlap: number, maxChars: number): number {
  return Math.max(0, Math.min(overlap, Math.floor(maxChars * 0.25)));
}

function extractTail(text: string, overlapChars: number): string {
  if (text.length <= overlapChars) return text;
  const raw = text.slice(text.length - overlapChars);
  const spaceIdx = raw.indexOf(' ');
  return spaceIdx > 0 && spaceIdx < raw.length - 20 ? raw.slice(spaceIdx + 1).trim() : raw.trim();
}
