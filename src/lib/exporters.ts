import type { BackupPayload, Flashcard, StudyDeck } from '../types/study';
import { createInitialFsrsState } from './fsrs';

export type ImportStrategy = 'merge' | 'overwrite';

export function exportBackupJson(decks: StudyDeck[]): string {
  const payload: BackupPayload = {
    app: 'bozkiredu-not',
    version: 1,
    exportedAt: new Date().toISOString(),
    decks,
  };
  return JSON.stringify(payload, null, 2);
}

function sanitizeCard(raw: unknown, idx: number): Flashcard | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const front = typeof obj.front === 'string' ? obj.front.trim() : '';
  const back = typeof obj.back === 'string' ? obj.back.trim() : '';
  if (!front || !back) return null;

  const fsrsRaw = obj.fsrs && typeof obj.fsrs === 'object' ? (obj.fsrs as Record<string, unknown>) : null;
  const fallbackFsrs = createInitialFsrsState();
  const boxNum = Number(fsrsRaw?.leitnerBox);
  const leitnerBox = (boxNum >= 1 && boxNum <= 5 ? Math.round(boxNum) : 1) as 1 | 2 | 3 | 4 | 5;

  return {
    id: typeof obj.id === 'string' && obj.id.trim() ? obj.id : `imp-card-${idx}-${Date.now()}`,
    front,
    back,
    kind: obj.kind === 'cloze' || obj.kind === 'retry' ? obj.kind : 'qa',
    hint: typeof obj.hint === 'string' ? obj.hint : undefined,
    sourceSentence: typeof obj.sourceSentence === 'string' ? obj.sourceSentence : undefined,
    tags: Array.isArray(obj.tags) ? obj.tags.filter((t): t is string => typeof t === 'string') : [],
    fsrs: {
      stability: Number.isFinite(Number(fsrsRaw?.stability)) ? Number(fsrsRaw?.stability) : fallbackFsrs.stability,
      difficulty: Number.isFinite(Number(fsrsRaw?.difficulty)) ? Number(fsrsRaw?.difficulty) : fallbackFsrs.difficulty,
      reps: Number.isFinite(Number(fsrsRaw?.reps)) ? Number(fsrsRaw?.reps) : fallbackFsrs.reps,
      lapses: Number.isFinite(Number(fsrsRaw?.lapses)) ? Number(fsrsRaw?.lapses) : fallbackFsrs.lapses,
      state:
        fsrsRaw?.state === 'learning' || fsrsRaw?.state === 'review' || fsrsRaw?.state === 'relearning'
          ? fsrsRaw.state
          : 'new',
      leitnerBox,
      lastReviewAt: typeof fsrsRaw?.lastReviewAt === 'number' ? fsrsRaw.lastReviewAt : null,
      dueAt: typeof fsrsRaw?.dueAt === 'number' ? fsrsRaw.dueAt : fallbackFsrs.dueAt,
    },
  };
}

function sanitizeDeck(raw: unknown, idx: number): StudyDeck | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const title = typeof obj.title === 'string' && obj.title.trim() ? obj.title.trim() : `İçe Aktarılan Deste ${idx + 1}`;
  const cards = Array.isArray(obj.cards)
    ? obj.cards.map((c, i) => sanitizeCard(c, i)).filter((c): c is Flashcard => c !== null)
    : [];

  const summaryRaw = obj.summary && typeof obj.summary === 'object' ? (obj.summary as Record<string, unknown>) : {};
  const sectionsRaw = Array.isArray(summaryRaw.sections) ? summaryRaw.sections : [];
  const sections = sectionsRaw
    .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === 'object'))
    .map((s, sIdx) => ({
      id: typeof s.id === 'string' ? s.id : `sec-${sIdx}`,
      heading: typeof s.heading === 'string' ? s.heading : `Bölüm ${sIdx + 1}`,
      level: (s.level === 1 || s.level === 3 ? s.level : 2) as 1 | 2 | 3,
      bullets: Array.isArray(s.bullets) ? s.bullets.filter((b): b is string => typeof b === 'string') : [],
      terms: Array.isArray(s.terms) ? s.terms.filter((t): t is string => typeof t === 'string') : [],
    }));

  const questionsRaw = Array.isArray(obj.questions) ? obj.questions : [];
  const questions = questionsRaw
    .filter((q): q is Record<string, unknown> => Boolean(q && typeof q === 'object'))
    .map((q, qIdx) => {
      const options = Array.isArray(q.options)
        ? q.options.filter((o): o is string => typeof o === 'string' && o.trim().length > 0)
        : [];
      const correctIndex = Number(q.correctIndex);
      if (typeof q.question !== 'string' || options.length < 2 || !Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex >= options.length) {
        return null;
      }
      return {
        id: typeof q.id === 'string' ? q.id : `imp-q-${qIdx}`,
        question: q.question.trim(),
        options,
        correctIndex,
        explanation: typeof q.explanation === 'string' ? q.explanation : '',
        sourceSentence: typeof q.sourceSentence === 'string' ? q.sourceSentence : '',
        concept: typeof q.concept === 'string' ? q.concept : '',
      };
    })
    .filter((q): q is NonNullable<typeof q> => q !== null);

  return {
    id: typeof obj.id === 'string' && obj.id.trim() ? obj.id : `deck-imp-${idx}-${Date.now()}`,
    title,
    subject: typeof obj.subject === 'string' ? obj.subject : 'Genel',
    createdAt: typeof obj.createdAt === 'number' ? obj.createdAt : Date.now(),
    updatedAt: typeof obj.updatedAt === 'number' ? obj.updatedAt : Date.now(),
    sourceType:
      obj.sourceType === 'pdf' || obj.sourceType === 'markdown' || obj.sourceType === 'sample' || obj.sourceType === 'ai-paste'
        ? obj.sourceType
        : 'text',
    sourceName: typeof obj.sourceName === 'string' ? obj.sourceName : title,
    sourceText: typeof obj.sourceText === 'string' ? obj.sourceText : '',
    generator:
      obj.generator === 'openrouter' || obj.generator === 'ollama' || obj.generator === 'external-json'
        ? obj.generator
        : 'offline',
    summary: {
      overview: typeof summaryRaw.overview === 'string' ? summaryRaw.overview : '',
      sections,
      keyConcepts: Array.isArray(summaryRaw.keyConcepts)
        ? summaryRaw.keyConcepts.filter((k): k is string => typeof k === 'string')
        : [],
    },
    cards,
    questions,
  };
}

export function parseBackupJson(jsonText: string): StudyDeck[] {
  const parsed = JSON.parse(jsonText) as unknown;
  let rawDecks: unknown[] = [];

  if (parsed && typeof parsed === 'object' && 'decks' in parsed && Array.isArray((parsed as { decks: unknown[] }).decks)) {
    rawDecks = (parsed as { decks: unknown[] }).decks;
  } else if (Array.isArray(parsed)) {
    rawDecks = parsed;
  } else if (parsed && typeof parsed === 'object' && 'cards' in parsed) {
    rawDecks = [parsed];
  } else {
    throw new Error('Geçersiz yedek biçimi. BozkırEdu Not JSON dosyası seçin.');
  }

  const decks = rawDecks
    .map((item, idx) => sanitizeDeck(item, idx))
    .filter((d): d is StudyDeck => d !== null);

  if (decks.length === 0) {
    throw new Error('Yedek dosyasında geçerli bir deste bulunamadı.');
  }
  return decks;
}

export function applyBackupImport(
  existingDecks: StudyDeck[],
  importedDecks: StudyDeck[],
  strategy: ImportStrategy
): StudyDeck[] {
  if (strategy === 'overwrite') {
    return [...importedDecks].sort((a, b) => b.updatedAt - a.updatedAt);
  }
  const map = new Map<string, StudyDeck>();
  for (const deck of existingDecks) {
    map.set(deck.id, deck);
  }
  for (const deck of importedDecks) {
    const prev = map.get(deck.id);
    if (!prev || deck.updatedAt >= prev.updatedAt) {
      map.set(deck.id, deck);
    }
  }
  return Array.from(map.values()).sort((a, b) => b.updatedAt - a.updatedAt);
}

function escapeTsvField(value: string): string {
  return value.replace(/\t/g, ' ').replace(/\r?\n/g, '<br>').trim();
}

function sanitizeAnkiTag(tag: string): string {
  return tag
    .trim()
    .replace(/\s+/g, '_')
    .replace(/[^A-Za-z0-9ÇĞİÖŞÜçğıöşü_-]/g, '');
}

/**
 * Generates an Anki-ready UTF-8 TSV file (Front \t Back \t Tags).
 * Includes Anki header directives so Anki auto-recognizes separator, HTML line breaks, and tags column.
 */
export function exportAnkiTsv(deck: StudyDeck): string {
  const deckTag = sanitizeAnkiTag(deck.title || 'BozkirEduNot') || 'BozkirEduNot';
  const lines = [
    '#separator:tab',
    '#html:true',
    '#tags column:3',
  ];

  for (const card of deck.cards) {
    const tags = Array.from(
      new Set([
        'BozkirEduNot',
        deckTag,
        ...card.tags.map(sanitizeAnkiTag).filter(Boolean),
      ])
    ).join(' ');

    const backWithSource = card.sourceSentence
      ? `${card.back}<br><small>Kaynak: ${card.sourceSentence}</small>`
      : card.back;

    lines.push(`${escapeTsvField(card.front)}\t${escapeTsvField(backWithSource)}\t${tags}`);
  }

  return lines.join('\n');
}

export function exportDeckMarkdown(deck: StudyDeck): string {
  const out: string[] = [];
  out.push(`# ${deck.title}`);
  out.push('');
  out.push(`Kaynak: ${deck.sourceName} | Üretici: ${deck.generator}`);
  out.push('');

  if (deck.summary.overview) {
    out.push('## Genel Bakış');
    out.push('');
    out.push(deck.summary.overview);
    out.push('');
  }

  if (deck.summary.keyConcepts.length > 0) {
    out.push('## Anahtar Kavramlar');
    out.push('');
    out.push(deck.summary.keyConcepts.map((c) => `\`${c}\``).join(', '));
    out.push('');
  }

  if (deck.summary.sections.length > 0) {
    out.push('## Okuma Özeti');
    out.push('');
    for (const section of deck.summary.sections) {
      out.push(`### ${section.heading}`);
      out.push('');
      for (const bullet of section.bullets) {
        out.push(`- ${bullet}`);
      }
      out.push('');
    }
  }

  if (deck.cards.length > 0) {
    out.push('## Bilgi Kartları');
    out.push('');
    deck.cards.forEach((card, index) => {
      out.push(`${index + 1}. **Ön:** ${card.front}`);
      out.push(`   **Arka:** ${card.back}`);
    });
    out.push('');
  }

  if (deck.questions.length > 0) {
    out.push('## Mini Test Soruları');
    out.push('');
    const letters = ['A', 'B', 'C', 'D', 'E'];
    deck.questions.forEach((q, index) => {
      out.push(`### Soru ${index + 1}`);
      out.push(q.question);
      out.push('');
      q.options.forEach((opt, optIdx) => {
        out.push(`- ${letters[optIdx] ?? String(optIdx + 1)}) ${opt}`);
      });
      out.push('');
      out.push(`Doğru cevap: ${letters[q.correctIndex] ?? String(q.correctIndex + 1)} (${q.explanation})`);
      out.push('');
    });
  }

  return out.join('\n').trim() + '\n';
}

export function slugifyFilename(name: string): string {
  const trMap: Record<string, string> = {
    ç: 'c', Ç: 'c', ğ: 'g', Ğ: 'g', ı: 'i', İ: 'i',
    ö: 'o', Ö: 'o', ş: 's', Ş: 's', ü: 'u', Ü: 'u',
  };
  return name
    .split('')
    .map((ch) => trMap[ch] ?? ch)
    .join('')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'bozkiredu-not';
}

export function triggerTextDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
