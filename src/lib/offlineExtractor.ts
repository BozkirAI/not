import type { DeckSummary, Flashcard, QuizQuestion, SummarySection } from '../types/study';
import { createInitialFsrsState } from './fsrs';

interface ExtractedDefinition {
  term: string;
  definition: string;
  sourceSentence: string;
  sectionHeading: string;
}

export interface OfflineGenerateOptions {
  title?: string;
  maxCards?: number;
  maxQuestions?: number;
}

export interface OfflineGenerationResult {
  title: string;
  summary: DeckSummary;
  cards: Flashcard[];
  questions: QuizQuestion[];
}

const STOPWORDS = new Set([
  've', 'veya', 'ile', 'için', 'gibi', 'daha', 'çok', 'olarak', 'olan', 'olup',
  'bir', 'bu', 'şu', 'o', 'her', 'tüm', 'bütün', 'kadar', 'göre', 'sonra',
  'önce', 'ancak', 'fakat', 'ama', 'lakin', 'ise', 'da', 'de', 'ki', 'mi',
  'mı', 'mu', 'mü', 'en', 'hem', 'ne', 'ya', 'üzere', 'dolayı', 'karşı',
  'arasında', 'üzerinde', 'içinde', 'sırasında', 'birlikte', 'nedir', 'denir',
  'şeklinde', 'tarafından', 'halinde', 'hâlinde', 'sağlayan', 'bulunan', 'verilen',
]);

function makeId(prefix: string, index: number, seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return `${prefix}-${index}-${hash.toString(36)}`;
}

function cleanLine(line: string): string {
  return line
    .replace(/^[-*•▪◦]+\s+/, '')
    .replace(/^\d+[.)]\s+/, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/__(.*?)__/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeTerm(raw: string): string {
  return raw
    .replace(/^[-*•#\d.)\s]+/, '')
    .replace(/[?:;,.]+$/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function isHeadingLine(line: string): { isHeading: boolean; level: 1 | 2 | 3; text: string } {
  const trimmed = line.trim();
  const mdMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
  if (mdMatch && mdMatch[1] && mdMatch[2]) {
    const level = Math.min(3, mdMatch[1].length) as 1 | 2 | 3;
    return { isHeading: true, level, text: cleanLine(mdMatch[2]) };
  }
  // Short standalone title-like line without terminal sentence punctuation or definition colon
  if (
    trimmed.length >= 4 &&
    trimmed.length <= 68 &&
    !/[.:;!?]$/.test(trimmed) &&
    !/^[-*•\d]/.test(trimmed) &&
    !trimmed.includes(':') &&
    !trimmed.includes('—') &&
    !/\b(denir|nedir|tanımlanır|adlandırılır)\b/i.test(trimmed) &&
    trimmed.split(/\s+/).length <= 8
  ) {
    // Check uppercase ratio or Title Case pattern
    const words = trimmed.split(/\s+/);
    const capitalizedCount = words.filter((w) => /^[A-ZÇĞİÖŞÜ0-9]/.test(w)).length;
    if (capitalizedCount >= Math.ceil(words.length * 0.6)) {
      return { isHeading: true, level: 2, text: cleanLine(trimmed) };
    }
  }
  return { isHeading: false, level: 2, text: trimmed };
}

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+(?=[A-ZÇĞİÖŞÜ0-9(])/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 16);
}

/**
 * Extracts Turkish definitions from patterns:
 * 1) "Terim: Açıklama"
 * 2) "Terim — Açıklama" / "Terim – Açıklama" / "Terim - Açıklama"
 * 3) "Terim nedir? Açıklama"
 * 4) "... <Terim> denir / olarak adlandırılır / tanımlanır."
 */
export function extractDefinitionsFromText(
  lines: Array<{ text: string; section: string }>
): ExtractedDefinition[] {
  const results: ExtractedDefinition[] = [];
  const seenTerms = new Set<string>();

  const pushDef = (termRaw: string, defRaw: string, sourceSentence: string, section: string) => {
    const term = normalizeTerm(termRaw);
    const definition = defRaw.replace(/\s+/g, ' ').trim();
    const key = term.toLocaleLowerCase('tr-TR');
    if (
      term.length < 2 ||
      term.length > 64 ||
      term.split(/\s+/).length > 7 ||
      definition.length < 18 ||
      seenTerms.has(key)
    ) {
      return;
    }
    seenTerms.add(key);
    results.push({
      term,
      definition,
      sourceSentence: sourceSentence.trim(),
      sectionHeading: section,
    });
  };

  for (const item of lines) {
    const cleaned = cleanLine(item.text);
    if (cleaned.length < 18) continue;

    // Pattern 1: "Kavram nedir? Açıklama..."
    const nedirMatch = cleaned.match(/^(.{2,58}?)\s+nedir\??\s+(.{18,})$/i);
    if (nedirMatch && nedirMatch[1] && nedirMatch[2]) {
      pushDef(nedirMatch[1], nedirMatch[2], cleaned, item.section);
      continue;
    }

    // Pattern 2: "Kavram: Açıklama" or "Kavram — Açıklama" or "Kavram – Açıklama"
    const sepMatch = cleaned.match(/^([^:–—]{2,60}?)\s*(?::|—|–|\s-\s)\s+(.{18,})$/);
    if (sepMatch && sepMatch[1] && sepMatch[2]) {
      const candidateTerm = sepMatch[1].trim();
      const firstSentence = splitSentences(sepMatch[2])[0] ?? sepMatch[2];
      // Avoid matching long full sentences before a colon
      if (candidateTerm.split(/\s+/).length <= 7 && !/[.!?]/.test(candidateTerm)) {
        pushDef(candidateTerm, firstSentence, cleaned, item.section);
        continue;
      }
    }

    // Pattern 3: "... <dative-anchor> <Term> denir / adı verilir / olarak adlandırılır / tanımlanır."
    const sentences = splitSentences(cleaned);
    for (const sentence of sentences) {
      const denirVerb = '(?:denir|adı verilir|olarak adlandırılır|adlandırılır|tanımlanır)';
      const dativeAnchored = sentence.match(
        new RegExp(
          `^(.{12,}(?:[a-zçğıöşü](?:[ğy]?[ae]|n[ae])|,))\\s+([A-ZÇĞİÖŞÜa-zçğıöşü0-9-]+(?:\\s+[A-ZÇĞİÖŞÜa-zçğıöşü0-9-]+){0,2})\\s+${denirVerb}\\.?$`,
          'i'
        )
      );
      const fallbackDenir = !dativeAnchored
        ? sentence.match(
            new RegExp(
              `^(.{20,})\\s+([A-ZÇĞİÖŞÜa-zçğıöşü0-9-]+(?:\\s+[A-ZÇĞİÖŞÜa-zçğıöşü0-9-]+){0,1})\\s+${denirVerb}\\.?$`,
              'i'
            )
          )
        : null;
      const denirMatch = dativeAnchored ?? fallbackDenir;

      if (denirMatch && denirMatch[1] && denirMatch[2]) {
        const candidateTerm = denirMatch[2].trim();
        const words = candidateTerm.split(/\s+/);
        while (words.length > 1 && STOPWORDS.has(words[0]!.toLocaleLowerCase('tr-TR'))) {
          words.shift();
        }
        const finalTerm = words.join(' ');
        if (finalTerm.length >= 3 && !STOPWORDS.has(finalTerm.toLocaleLowerCase('tr-TR'))) {
          pushDef(finalTerm, `${denirMatch[1].trim()}.`, sentence, item.section);
        }
      }
    }
  }

  return results;
}

function extractFallbackConcepts(text: string, limit: number): string[] {
  const counts = new Map<string, { display: string; count: number }>();
  const tokens = text.match(/[A-ZÇĞİÖŞÜa-zçğıöşü]{4,}/g) ?? [];

  for (const token of tokens) {
    const lower = token.toLocaleLowerCase('tr-TR');
    if (STOPWORDS.has(lower)) continue;
    const prev = counts.get(lower);
    if (prev) {
      prev.count += 1;
    } else {
      counts.set(lower, { display: token, count: 1 });
    }
  }

  return Array.from(counts.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, limit)
    .map((entry) => entry.display);
}

function buildClozeText(sentence: string, term: string): string {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(escaped, 'i');
  if (regex.test(sentence)) {
    return sentence.replace(regex, '[...]');
  }
  return `[...] : ${sentence}`;
}

function shortenDefinition(def: string, maxLen = 150): string {
  const trimmed = def.replace(/\s+/g, ' ').trim();
  if (trimmed.length <= maxLen) return trimmed;
  const cut = trimmed.slice(0, maxLen);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > 60 ? cut.slice(0, lastSpace) : cut).trim()}...`;
}

function deterministicShuffle<T>(items: T[], seed: number): T[] {
  const copy = [...items];
  let s = seed >>> 0;
  for (let i = copy.length - 1; i > 0; i -= 1) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    const tmp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = tmp;
  }
  return copy;
}

/**
 * Generates structured Turkish summary, Cloze & Q/A flashcards, and MCQ quiz questions
 * entirely offline with zero external API dependency.
 */
export function generateOfflineStudyPack(
  rawText: string,
  options: OfflineGenerateOptions = {}
): OfflineGenerationResult {
  const maxCards = Math.max(3, Math.min(40, options.maxCards ?? 14));
  const maxQuestions = Math.max(2, Math.min(20, options.maxQuestions ?? 8));
  const now = Date.now();

  const rawLines = rawText
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  if (rawLines.length === 0) {
    return {
      title: options.title?.trim() || 'Boş Ders Notu',
      summary: {
        overview: 'Özet üretmek için metin veya PDF içeriği ekleyin.',
        sections: [],
        keyConcepts: [],
      },
      cards: [],
      questions: [],
    };
  }

  let inferredTitle = options.title?.trim() || '';
  const sections: SummarySection[] = [];
  const taggedLines: Array<{ text: string; section: string }> = [];

  let currentSection: SummarySection = {
    id: 'sec-0',
    heading: 'Genel Notlar',
    level: 2,
    bullets: [],
    terms: [],
  };

  for (const line of rawLines) {
    const headingCheck = isHeadingLine(line);
    if (headingCheck.isHeading) {
      if (!inferredTitle && headingCheck.level === 1) {
        inferredTitle = headingCheck.text;
        continue;
      }
      if (currentSection.bullets.length > 0) {
        sections.push(currentSection);
      }
      currentSection = {
        id: `sec-${sections.length + 1}`,
        heading: headingCheck.text,
        level: headingCheck.level,
        bullets: [],
        terms: [],
      };
      continue;
    }

    const cleaned = cleanLine(line);
    if (cleaned.length < 8) continue;
    taggedLines.push({ text: cleaned, section: currentSection.heading });

    if (currentSection.bullets.length < 8) {
      currentSection.bullets.push(cleaned);
    }
  }

  if (currentSection.bullets.length > 0) {
    sections.push(currentSection);
  }

  if (!inferredTitle) {
    inferredTitle =
      sections[0]?.heading && sections[0].heading !== 'Genel Notlar'
        ? sections[0].heading
        : rawLines[0]!.slice(0, 60);
  }

  const definitions = extractDefinitionsFromText(taggedLines);

  // Attach extracted terms back to matching sections
  for (const def of definitions) {
    const targetSection = sections.find((s) => s.heading === def.sectionHeading);
    if (targetSection && !targetSection.terms.includes(def.term)) {
      targetSection.terms.push(def.term);
    }
  }

  const keyConcepts = Array.from(
    new Set([
      ...definitions.map((d) => d.term),
      ...extractFallbackConcepts(rawText, 12),
    ])
  ).slice(0, 14);

  const overviewParts: string[] = [];
  if (sections.length > 0) {
    overviewParts.push(
      `Bu çalışma seti ${sections.length} ana başlık ve ${definitions.length || keyConcepts.length} temel kavram etrafında derlendi.`
    );
  }
  const firstMeaningfulBullet = sections[0]?.bullets[0];
  if (firstMeaningfulBullet) {
    overviewParts.push(shortenDefinition(firstMeaningfulBullet, 180));
  }

  const summary: DeckSummary = {
    overview: overviewParts.join(' '),
    sections,
    keyConcepts,
  };

  // Build Flashcards: mix of Cloze (Boşluk Doldurma) and direct Q/A cards
  const cards: Flashcard[] = [];
  for (let i = 0; i < definitions.length && cards.length < maxCards; i += 1) {
    const def = definitions[i]!;
    const isCloze = i % 2 === 0;
    const front = isCloze
      ? `Boşluğu doldur: ${buildClozeText(def.sourceSentence, def.term)}`
      : `${def.term} nedir?`;
    const back = isCloze
      ? `${def.term} — ${shortenDefinition(def.definition, 190)}`
      : def.definition;

    cards.push({
      id: makeId('card', i, `${def.term}:${front}`),
      front,
      back,
      kind: isCloze ? 'cloze' : 'qa',
      hint: def.sectionHeading,
      sourceSentence: def.sourceSentence,
      tags: [def.sectionHeading, isCloze ? 'Boşluk Doldurma' : 'Kavram'],
      fsrs: createInitialFsrsState(now),
    });
  }

  // Fallback sentence cloze cards if note had few explicit definitions
  if (cards.length < Math.min(4, maxCards)) {
    const allSentences = taggedLines.flatMap((l) =>
      splitSentences(l.text).map((s) => ({ sentence: s, section: l.section }))
    );
    for (let i = 0; i < allSentences.length && cards.length < maxCards; i += 1) {
      const item = allSentences[i]!;
      const matchConcept = keyConcepts.find(
        (c) => c.length >= 4 && item.sentence.toLocaleLowerCase('tr-TR').includes(c.toLocaleLowerCase('tr-TR'))
      );
      if (!matchConcept) continue;
      if (cards.some((c) => c.sourceSentence === item.sentence)) continue;

      cards.push({
        id: makeId('card-fb', i, item.sentence),
        front: `Boşluğu doldur: ${buildClozeText(item.sentence, matchConcept)}`,
        back: `${matchConcept} (${shortenDefinition(item.sentence, 160)})`,
        kind: 'cloze',
        hint: item.section,
        sourceSentence: item.sentence,
        tags: [item.section, 'Boşluk Doldurma'],
        fsrs: createInitialFsrsState(now),
      });
    }
  }

  // Build Multiple-Choice Questions with plausible distractors from other definitions / concepts
  const questions: QuizQuestion[] = [];
  const allTermPool = Array.from(
    new Set([...definitions.map((d) => d.term), ...keyConcepts])
  );

  for (let i = 0; i < definitions.length && questions.length < maxQuestions; i += 1) {
    const def = definitions[i]!;
    const askTermFromDef = i % 2 === 0 || definitions.length < 4;

    if (askTermFromDef) {
      const distractors = allTermPool
        .filter((t) => t.toLocaleLowerCase('tr-TR') !== def.term.toLocaleLowerCase('tr-TR'))
        .slice(0, 12);

      if (distractors.length < 3) continue;
      const picked = deterministicShuffle(distractors, i + 17).slice(0, 3);
      const options = deterministicShuffle([def.term, ...picked], i * 31 + 7);
      const correctIndex = options.indexOf(def.term);

      questions.push({
        id: makeId('quiz', i, def.term),
        question: `Aşağıdaki açıklamaya karşılık gelen kavram hangisidir?\n"${shortenDefinition(def.definition, 200)}"`,
        options,
        correctIndex,
        explanation: `Doğru cevap ${def.term}.`,
        sourceSentence: def.sourceSentence,
        concept: def.term,
      });
    } else {
      const otherDefs = definitions
        .filter((other) => other.term !== def.term)
        .map((other) => shortenDefinition(other.definition, 125));

      if (otherDefs.length < 3) continue;
      const correctOpt = shortenDefinition(def.definition, 125);
      const picked = deterministicShuffle(otherDefs, i + 43).slice(0, 3);
      const options = deterministicShuffle([correctOpt, ...picked], i * 19 + 11);
      const correctIndex = options.indexOf(correctOpt);

      questions.push({
        id: makeId('quiz-def', i, def.term),
        question: `"${def.term}" kavramı aşağıdakilerden hangisiyle doğru tanımlanır?`,
        options,
        correctIndex,
        explanation: `${def.term}: ${shortenDefinition(def.definition, 180)}`,
        sourceSentence: def.sourceSentence,
        concept: def.term,
      });
    }
  }

  return {
    title: inferredTitle,
    summary,
    cards,
    questions,
  };
}
