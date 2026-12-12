import { describe, expect, it, vi } from 'vitest';
import {
  BUILTIN_FREE_MODELS,
  buildCopyablePrompt,
  fetchLiveFreeOpenRouterModels,
  generateStudyPackWithAi,
  parseAiStudyResponse,
} from './aiClient';
import { DEFAULT_AI_SETTINGS } from './storage';

describe('aiClient (OpenRouter, Ollama, JSON recovery, fallback)', () => {
  it('includes all required built-in OpenRouter free models', () => {
    const ids = BUILTIN_FREE_MODELS.map((m) => m.id);
    expect(ids).toEqual([
      'openrouter/free',
      'nvidia/nemotron-3-ultra-550b-a55b:free',
      'google/gemma-4-31b-it:free',
      'google/gemma-4-26b-a4b-it:free',
      'nvidia/nemotron-3.5-lightning:free',
    ]);
  });

  it('recovers valid study payload from markdown-fenced and trailing-comma JSON', () => {
    const messyResponse = `İşte yanıtınız:
\`\`\`json
{
  "title": "Hücre Özeti",
  "summary": {
    "overview": "Hücre canlılığın temel birimidir.",
    "keyConcepts": ["Ribozom", "Mitokondri",],
    "sections": [
      {
        "heading": "Organeller",
        "bullets": ["Ribozom protein sentezler.",],
        "terms": ["Ribozom"]
      },
    ]
  },
  "cards": [
    {
      "front": "Protein sentezini hangi organel yapar?",
      "back": "Ribozom",
      "kind": "qa",
      "tags": ["Organeller"],
    },
  ],
  "questions": [
    {
      "question": "ATP üretim merkezi hangisidir?",
      "options": ["Mitokondri", "Ribozom", "Koful", "Golgi"],
      "correctIndex": 0,
      "explanation": "Oksijenli solunum mitokondride yapılır.",
      "sourceSentence": "Mitokondri ATP üretir.",
      "concept": "Mitokondri",
    }
  ],
}
\`\`\``;

    const parsed = parseAiStudyResponse(messyResponse);
    expect(parsed.title).toBe('Hücre Özeti');
    expect(parsed.cards).toHaveLength(1);
    expect(parsed.questions).toHaveLength(1);
    expect(parsed.summary.sections).toHaveLength(1);
  });

  it('builds a copyable Turkish prompt containing schema and note content', () => {
    const prompt = buildCopyablePrompt('Ohm Yasası: V = I · R formülü ile ifade edilir.', {
      title: 'Elektrik',
      cardCount: 8,
      questionCount: 4,
    });
    expect(prompt).toContain('Ohm Yasası');
    expect(prompt).toContain('8 adet bilgi kartı');
    expect(prompt).toContain('"questions"');
  });

  it('fetches and filters live :free OpenRouter models while preserving curated defaults', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        data: [
          { id: 'paid/model-pro', name: 'Paid Pro', pricing: { prompt: '0.005', completion: '0.015' } },
          { id: 'meta-llama/llama-4-scout:free', name: 'Llama 4 Scout Free', pricing: { prompt: '0', completion: '0' } },
          { id: 'openrouter/free', name: 'Free Router', pricing: { prompt: '0', completion: '0' } },
        ],
      }),
    }) as unknown as typeof fetch;

    const list = await fetchLiveFreeOpenRouterModels(mockFetch);
    expect(list.some((m) => m.id === 'meta-llama/llama-4-scout:free')).toBe(true);
    expect(list.some((m) => m.id === 'paid/model-pro')).toBe(false);
    expect(list.filter((m) => m.id === 'openrouter/free')).toHaveLength(1);
  });

  it('gracefully falls back to offline generator with Turkish message on HTTP 429 rate limit', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 429,
      json: async () => ({ error: { message: 'Too Many Requests' } }),
    }) as unknown as typeof fetch;

    const sampleText = [
      '# Elektrik',
      'Elektrik akımı: İletkenin dik kesitinden birim zamanda geçen net yük miktarına denir.',
      'Potansiyel farkı: Birim yükün iki nokta arasında taşınması için harcanan enerjidir.',
      'Direnç: İletkenin akıma karşı gösterdiği zorluğa direnç denir.',
      'Ohm Yasası: Potansiyel farkının akım şiddetine oranının sabit olmasına denir.',
    ].join('\n');

    const outcome = await generateStudyPackWithAi(
      sampleText,
      { ...DEFAULT_AI_SETTINGS, openRouterApiKey: 'sk-or-test' },
      { fetchImpl: mockFetch, title: 'Elektrik' }
    );

    expect(outcome.usedFallback).toBe(true);
    expect(outcome.notice).toContain('429');
    expect(outcome.cards.length).toBeGreaterThan(0);
    expect(outcome.questions.length).toBeGreaterThan(0);
  });

  it('falls back cleanly when Ollama URL is non-local (security boundary)', async () => {
    const sampleText =
      'Prokaryot hücre: Zarlı çekirdeği bulunmayan hücre tipidir.\nÖkaryot hücre: Gerçek çekirdekli gelişmiş hücredir.';
    const outcome = await generateStudyPackWithAi(
      sampleText,
      {
        ...DEFAULT_AI_SETTINGS,
        provider: 'ollama',
        ollamaBaseUrl: 'https://evil.example.com',
      },
      { fetchImpl: vi.fn() as unknown as typeof fetch }
    );

    expect(outcome.usedFallback).toBe(true);
    expect(outcome.notice).toContain('localhost');
    expect(outcome.cards.length).toBeGreaterThan(0);
  });
});
