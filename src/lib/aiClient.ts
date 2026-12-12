import type {
  AiSettings,
  DeckSummary,
  Flashcard,
  OpenRouterModelOption,
  QuizQuestion,
  SummarySection,
} from '../types/study';
import { chunkText } from './chunker';
import { createInitialFsrsState } from './fsrs';
import { generateOfflineStudyPack } from './offlineExtractor';

export const OPENROUTER_CHAT_URL = 'https://openrouter.ai/api/v1/chat/completions';
export const OPENROUTER_MODELS_URL = 'https://openrouter.ai/api/v1/models';

export const BUILTIN_FREE_MODELS: OpenRouterModelOption[] = [
  {
    id: 'openrouter/free',
    label: 'openrouter/free',
    note: 'Varsayılan: otomatik ücretsiz yönlendirici',
  },
  {
    id: 'nvidia/nemotron-3-ultra-550b-a55b:free',
    label: 'nvidia/nemotron-3-ultra-550b-a55b:free',
    note: 'Uzun PDF ve detaylı test üretimi',
  },
  {
    id: 'google/gemma-4-31b-it:free',
    label: 'google/gemma-4-31b-it:free',
    note: 'Doğal Türkçe özet ve kavram kartları',
  },
  {
    id: 'google/gemma-4-26b-a4b-it:free',
    label: 'google/gemma-4-26b-a4b-it:free',
    note: 'Hızlı desteler',
  },
  {
    id: 'nvidia/nemotron-3.5-lightning:free',
    label: 'nvidia/nemotron-3.5-lightning:free',
    note: 'Seri özet',
  },
];

export interface ParsedStudyPayload {
  title?: string;
  summary: DeckSummary;
  cards: Flashcard[];
  questions: QuizQuestion[];
}

export interface AiGenerationOutcome {
  title: string;
  summary: DeckSummary;
  cards: Flashcard[];
  questions: QuizQuestion[];
  usedFallback: boolean;
  notice?: string;
  chunksProcessed: number;
}

export const STUDY_JSON_SCHEMA_EXAMPLE = `{
  "title": "Ders Başlığı",
  "summary": {
    "overview": "2-3 cümlelik sade Türkçe genel bakış",
    "keyConcepts": ["Kavram 1", "Kavram 2"],
    "sections": [
      {
        "heading": "Bölüm Başlığı",
        "bullets": ["Kısa ve net madde 1", "Kısa ve net madde 2"],
        "terms": ["Kavram 1"]
      }
    ]
  },
  "cards": [
    {
      "front": "Boşluğu doldur: [...] hücrede protein sentezini yapar.",
      "back": "Ribozom",
      "kind": "cloze",
      "hint": "Zarsız organel",
      "sourceSentence": "Ribozom, hücrede protein sentezini yapan en küçük organeldir.",
      "tags": ["Bölüm Başlığı"]
    }
  ],
  "questions": [
    {
      "question": "Aşağıdakilerden hangisi protein sentezinden sorumludur?",
      "options": ["Ribozom", "Lizozom", "Koful", "Sentrozom"],
      "correctIndex": 0,
      "explanation": "Protein sentezi ribozomda gerçekleşir.",
      "sourceSentence": "Ribozom tüm canlılarda protein sentezler.",
      "concept": "Ribozom"
    }
  ]
}`;

export function buildCopyablePrompt(
  sourceText: string,
  options: { title?: string; cardCount?: number; questionCount?: number } = {}
): string {
  const cardCount = options.cardCount ?? 10;
  const questionCount = options.questionCount ?? 6;
  const trimmed = sourceText.trim().slice(0, 18000);
  const titleHint = options.title?.trim() ? `Konu başlığı: ${options.title.trim()}\n` : '';

  return [
    'Aşağıdaki ders notunu analiz et ve yalnızca geçerli JSON döndür. Kod bloğu dışında açıklama yazma.',
    'Türkçe dilinde sade, doğru ve ders metnine sadık kal.',
    `Hedef: yapılandırılmış okuma özeti, ${cardCount} adet bilgi kartı (cloze ve soru-cevap karışık) ve ${questionCount} adet 4 şıklı çoktan seçmeli soru.`,
    titleHint,
    'Beklenen JSON şeması:',
    STUDY_JSON_SCHEMA_EXAMPLE,
    '',
    'DERS NOTU METNİ:',
    '"""',
    trimmed,
    '"""',
  ].join('\n');
}

/**
 * Extracts and repairs JSON even when wrapped in markdown fences, prose, or trailing commas.
 */
export function extractJsonObject(raw: string): Record<string, unknown> {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error('AI yanıtı boş geldi.');
  }

  // Strip ```json ... ``` fences if present
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  let candidate = fenceMatch && fenceMatch[1] ? fenceMatch[1].trim() : trimmed;

  // Locate outermost JSON object braces
  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    candidate = candidate.slice(firstBrace, lastBrace + 1);
  }

  // Attempt 1: strict JSON.parse
  try {
    const parsed = JSON.parse(candidate);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    // Attempt 2: repair common LLM JSON mistakes (trailing commas, smart quotes)
    const repaired = candidate
      .replace(/,\s*([}\]])/g, '$1')
      .replace(/[\u201C\u201D]/g, '"');
    try {
      const parsed = JSON.parse(repaired);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      throw new Error('AI çıktısı geçerli bir JSON nesnesine dönüştürülemedi.');
    }
  }

  throw new Error('AI yanıtı beklenen JSON nesnesi biçiminde değil.');
}

export function parseAiStudyResponse(rawText: string, seedOffset = 0): ParsedStudyPayload {
  const obj = extractJsonObject(rawText);
  const now = Date.now();

  const title = typeof obj.title === 'string' && obj.title.trim() ? obj.title.trim() : undefined;

  const summaryRaw = obj.summary && typeof obj.summary === 'object' ? (obj.summary as Record<string, unknown>) : {};
  const sectionsRaw = Array.isArray(summaryRaw.sections) ? summaryRaw.sections : [];
  const sections: SummarySection[] = sectionsRaw
    .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === 'object'))
    .map((s, idx) => ({
      id: `ai-sec-${seedOffset}-${idx}`,
      heading: typeof s.heading === 'string' && s.heading.trim() ? s.heading.trim() : `Bölüm ${idx + 1}`,
      level: 2 as const,
      bullets: Array.isArray(s.bullets)
        ? s.bullets.filter((b): b is string => typeof b === 'string' && b.trim().length > 0).map((b) => b.trim())
        : [],
      terms: Array.isArray(s.terms)
        ? s.terms.filter((t): t is string => typeof t === 'string' && t.trim().length > 0).map((t) => t.trim())
        : [],
    }))
    .filter((s) => s.bullets.length > 0);

  const keyConcepts = Array.isArray(summaryRaw.keyConcepts)
    ? summaryRaw.keyConcepts
        .filter((k): k is string => typeof k === 'string' && k.trim().length > 0)
        .map((k) => k.trim())
    : [];

  const overview = typeof summaryRaw.overview === 'string' ? summaryRaw.overview.trim() : '';

  const cardsRaw = Array.isArray(obj.cards) ? obj.cards : [];
  const cards: Flashcard[] = cardsRaw
    .filter((c): c is Record<string, unknown> => Boolean(c && typeof c === 'object'))
    .map((c, idx) => {
      const front = typeof c.front === 'string' ? c.front.trim() : '';
      const back = typeof c.back === 'string' ? c.back.trim() : '';
      if (!front || !back) return null;
      return {
        id: `ai-card-${seedOffset}-${idx}-${now.toString(36)}`,
        front,
        back,
        kind: (c.kind === 'cloze' ? 'cloze' : 'qa') as 'cloze' | 'qa',
        hint: typeof c.hint === 'string' && c.hint.trim() ? c.hint.trim() : undefined,
        sourceSentence:
          typeof c.sourceSentence === 'string' && c.sourceSentence.trim() ? c.sourceSentence.trim() : undefined,
        tags: Array.isArray(c.tags)
          ? c.tags.filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
          : ['AI'],
        fsrs: createInitialFsrsState(now),
      };
    })
    .filter((c): c is NonNullable<typeof c> => c !== null);

  const questionsRaw = Array.isArray(obj.questions) ? obj.questions : [];
  const questions: QuizQuestion[] = questionsRaw
    .filter((q): q is Record<string, unknown> => Boolean(q && typeof q === 'object'))
    .map((q, idx) => {
      const question = typeof q.question === 'string' ? q.question.trim() : '';
      const options = Array.isArray(q.options)
        ? q.options.filter((o): o is string => typeof o === 'string' && o.trim().length > 0).map((o) => o.trim())
        : [];
      const correctIndex = Number(q.correctIndex);
      if (!question || options.length < 2 || !Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex >= options.length) {
        return null;
      }
      return {
        id: `ai-quiz-${seedOffset}-${idx}-${now.toString(36)}`,
        question,
        options,
        correctIndex,
        explanation:
          typeof q.explanation === 'string' && q.explanation.trim()
            ? q.explanation.trim()
            : `Doğru seçenek: ${options[correctIndex]}`,
        sourceSentence:
          typeof q.sourceSentence === 'string' && q.sourceSentence.trim() ? q.sourceSentence.trim() : '',
        concept: typeof q.concept === 'string' && q.concept.trim() ? q.concept.trim() : 'Kavram',
      };
    })
    .filter((q): q is NonNullable<typeof q> => q !== null);

  if (sections.length === 0 && cards.length === 0 && questions.length === 0) {
    throw new Error('JSON içinde kullanılabilir özet, bilgi kartı veya soru bulunamadı.');
  }

  return {
    title,
    summary: {
      overview,
      sections,
      keyConcepts,
    },
    cards,
    questions,
  };
}

export async function fetchLiveFreeOpenRouterModels(
  fetchImpl: typeof fetch = fetch
): Promise<OpenRouterModelOption[]> {
  const response = await fetchImpl(OPENROUTER_MODELS_URL, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error(`OpenRouter model listesi alınamadı (HTTP ${response.status}).`);
  }

  const json = (await response.json()) as {
    data?: Array<{
      id?: string;
      name?: string;
      context_length?: number;
      pricing?: { prompt?: string; completion?: string };
    }>;
  };

  const builtinIds = new Set(BUILTIN_FREE_MODELS.map((m) => m.id));
  const dynamicModels: OpenRouterModelOption[] = [];

  for (const item of json.data ?? []) {
    if (!item.id) continue;
    const isFree =
      item.id.endsWith(':free') ||
      item.id === 'openrouter/free' ||
      (item.pricing?.prompt === '0' && item.pricing?.completion === '0');
    if (!isFree || builtinIds.has(item.id)) continue;

    dynamicModels.push({
      id: item.id,
      label: item.id,
      note: item.name ? item.name.slice(0, 64) : 'Ücretsiz model',
      contextLength: item.context_length,
    });
  }

  dynamicModels.sort((a, b) => a.id.localeCompare(b.id));
  return [...BUILTIN_FREE_MODELS, ...dynamicModels];
}

function validateOllamaUrl(rawUrl: string): string {
  const cleaned = rawUrl.trim().replace(/\/+$/, '');
  try {
    const parsed = new URL(cleaned);
    const isLocalHost = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
    if (!isLocalHost || (parsed.protocol !== 'http:' && parsed.protocol !== 'https:')) {
      throw new Error('Yerel Ollama adresi yalnızca http://localhost veya http://127.0.0.1 olabilir.');
    }
    return parsed.origin;
  } catch (err) {
    if (err instanceof Error && err.message.includes('localhost')) throw err;
    throw new Error('Geçersiz Ollama adresi. Örnek: http://localhost:11434');
  }
}

async function callSingleChunkAi(
  chunkBody: string,
  settings: AiSettings,
  cardQuota: number,
  questionQuota: number,
  fetchImpl: typeof fetch
): Promise<string> {
  const prompt = buildCopyablePrompt(chunkBody, {
    cardCount: cardQuota,
    questionCount: questionQuota,
  });

  if (settings.provider === 'ollama') {
    const baseUrl = validateOllamaUrl(settings.ollamaBaseUrl || 'http://localhost:11434');
    const model = settings.ollamaModel.trim() || 'gemma3:4b';
    const res = await fetchImpl(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        stream: false,
        format: 'json',
        messages: [
          {
            role: 'system',
            content: 'Sen Türkçe ders notu özetleyici ve soru hazırlayıcısın. Yalnızca geçerli JSON döndür.',
          },
          { role: 'user', content: prompt },
        ],
      }),
    });

    if (!res.ok) {
      throw new Error(`Ollama yanıt vermedi (HTTP ${res.status}). Model adını ve OLLAMA_ORIGINS ayarını kontrol edin.`);
    }

    const data = (await res.json()) as { message?: { content?: string }; response?: string };
    return data.message?.content ?? data.response ?? '';
  }

  // OpenRouter provider
  const apiKey = settings.openRouterApiKey.trim();
  if (!apiKey) {
    throw new Error('OpenRouter API anahtarı boş. Anahtar girmeden çevrimdışı motoru veya kopyalanabilir istemi kullanabilirsiniz.');
  }

  const chosenModel = settings.customModelId.trim() || settings.openRouterModel || 'openrouter/free';

  const res = await fetchImpl(OPENROUTER_CHAT_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
      'HTTP-Referer': 'https://not.bozkiredu.org',
      'X-Title': 'BozkirEdu Not',
    },
    body: JSON.stringify({
      model: chosenModel,
      temperature: 0.2,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: 'Sen Türkçe ders notu özetleyici, bilgi kartı ve test üreticisisin. Yalnızca geçerli JSON üret.',
        },
        { role: 'user', content: prompt },
      ],
    }),
  });

  if (res.status === 429) {
    const rateErr = new Error('RATE_LIMIT_429');
    rateErr.name = 'RateLimitError';
    throw rateErr;
  }

  if (res.status === 401 || res.status === 403) {
    throw new Error('OpenRouter API anahtarı geçersiz veya yetkisiz (HTTP 401/403). Anahtarınızı kontrol edin.');
  }

  if (!res.ok) {
    throw new Error(`OpenRouter isteği başarısız oldu (HTTP ${res.status}).`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  return data.choices?.[0]?.message?.content ?? '';
}

/**
 * Generates a study pack using OpenRouter or local Ollama with automatic text chunking,
 * malformed JSON recovery, and silent offline fallback on 429/network/parse failure.
 */
export async function generateStudyPackWithAi(
  sourceText: string,
  settings: AiSettings,
  options: {
    title?: string;
    onProgress?: (message: string) => void;
    fetchImpl?: typeof fetch;
  } = {}
): Promise<AiGenerationOutcome> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const chunks = chunkText(sourceText, { maxChars: 5500, overlapChars: 220 });

  if (chunks.length === 0) {
    const empty = generateOfflineStudyPack('', { title: options.title });
    return { ...empty, usedFallback: true, chunksProcessed: 0 };
  }

  // Cap max chunks to avoid runaway API loops on massive textbooks unless user splits page ranges
  const activeChunks = chunks.slice(0, 6);
  const perChunkCards = Math.max(3, Math.ceil(settings.targetCards / activeChunks.length));
  const perChunkQuestions = Math.max(2, Math.ceil(settings.targetQuestions / activeChunks.length));

  const mergedSections: SummarySection[] = [];
  const mergedConcepts = new Set<string>();
  const mergedCards: Flashcard[] = [];
  const mergedQuestions: QuizQuestion[] = [];
  const overviews: string[] = [];
  let inferredTitle = options.title?.trim() || '';
  let fallbackNotice: string | undefined;
  let successfulChunks = 0;

  for (let i = 0; i < activeChunks.length; i += 1) {
    const chunk = activeChunks[i]!;
    options.onProgress?.(`Bölüm ${i + 1} / ${activeChunks.length} işleniyor...`);

    try {
      const rawResponse = await callSingleChunkAi(
        chunk.text,
        settings,
        perChunkCards,
        perChunkQuestions,
        fetchImpl
      );
      const parsed = parseAiStudyResponse(rawResponse, i);
      if (!inferredTitle && parsed.title) inferredTitle = parsed.title;
      if (parsed.summary.overview) overviews.push(parsed.summary.overview);
      mergedSections.push(...parsed.summary.sections);
      for (const c of parsed.summary.keyConcepts) mergedConcepts.add(c);
      mergedCards.push(...parsed.cards);
      mergedQuestions.push(...parsed.questions);
      successfulChunks += 1;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Bilinmeyen AI hatası';
      const isRateLimit = msg === 'RATE_LIMIT_429';

      // Graceful recovery for this chunk using the offline Turkish engine
      const localChunk = generateOfflineStudyPack(chunk.text, {
        title: options.title,
        maxCards: perChunkCards,
        maxQuestions: perChunkQuestions,
      });

      if (!inferredTitle && localChunk.title) inferredTitle = localChunk.title;
      if (localChunk.summary.overview) overviews.push(localChunk.summary.overview);
      mergedSections.push(...localChunk.summary.sections);
      for (const c of localChunk.summary.keyConcepts) mergedConcepts.add(c);
      mergedCards.push(...localChunk.cards);
      mergedQuestions.push(...localChunk.questions);

      if (isRateLimit) {
        fallbackNotice =
          'OpenRouter ücretsiz hız sınırına (429) ulaşıldı. Kalan bölümler yerel çevrimdışı motorla tamamlandı; biraz sonra tekrar deneyebilir veya başka bir ücretsiz model seçebilirsiniz.';
        // Fill remaining chunks locally to avoid hammering 429
        for (let rem = i + 1; rem < activeChunks.length; rem += 1) {
          const remLocal = generateOfflineStudyPack(activeChunks[rem]!.text, {
            title: options.title,
            maxCards: perChunkCards,
            maxQuestions: perChunkQuestions,
          });
          mergedSections.push(...remLocal.summary.sections);
          for (const c of remLocal.summary.keyConcepts) mergedConcepts.add(c);
          mergedCards.push(...remLocal.cards);
          mergedQuestions.push(...remLocal.questions);
        }
        break;
      } else {
        fallbackNotice = `AI yanıtı işlenemedi (${msg}). Çalışmanızın aksamaması için yerel çevrimdışı motorla deste tamamlandı.`;
      }
    }
  }

  // Deduplicate cards by front text
  const seenFronts = new Set<string>();
  const uniqueCards = mergedCards.filter((card) => {
    const key = card.front.toLocaleLowerCase('tr-TR');
    if (seenFronts.has(key)) return false;
    seenFronts.add(key);
    return true;
  }).slice(0, settings.targetCards);

  const uniqueQuestions = mergedQuestions.slice(0, settings.targetQuestions);

  return {
    title: inferredTitle || 'Ders Çalışma Destesi',
    summary: {
      overview: overviews[0] ?? 'Çalışma özeti hazırlandı.',
      sections: mergedSections,
      keyConcepts: Array.from(mergedConcepts).slice(0, 16),
    },
    cards: uniqueCards,
    questions: uniqueQuestions,
    usedFallback: successfulChunks < activeChunks.length,
    notice: fallbackNotice,
    chunksProcessed: activeChunks.length,
  };
}
