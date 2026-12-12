import type { AiSettings, ReaderSize, StudyDeck, ThemeId } from '../types/study';

const DB_NAME = 'bozkiredu_not_db';
const DB_VERSION = 1;
const STORE_DECKS = 'decks';

const FALLBACK_DECKS_KEY = 'bozkiredu_not_decks_fallback';
export const THEME_KEY = 'bozkiredu_not_theme';
export const LOW_RAM_KEY = 'bozkiredu_not_low_ram';
export const READER_SIZE_KEY = 'bozkiredu_not_reader_size';
export const AI_SETTINGS_KEY = 'bozkiredu_not_ai_settings';

export const DEFAULT_AI_SETTINGS: AiSettings = {
  provider: 'openrouter',
  openRouterApiKey: '',
  openRouterModel: 'openrouter/free',
  customModelId: '',
  ollamaBaseUrl: 'http://localhost:11434',
  ollamaModel: 'gemma3:4b',
  targetCards: 12,
  targetQuestions: 6,
};

function hasIndexedDb(): boolean {
  return typeof indexedDB !== 'undefined';
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_DECKS)) {
        db.createObjectStore(STORE_DECKS, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB açılamadı'));
  });
}

function readFallbackDecks(): StudyDeck[] {
  try {
    const raw = localStorage.getItem(FALLBACK_DECKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeFallbackDecks(decks: StudyDeck[]): void {
  try {
    localStorage.setItem(FALLBACK_DECKS_KEY, JSON.stringify(decks));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export async function loadAllDecks(): Promise<StudyDeck[]> {
  if (!hasIndexedDb()) {
    return readFallbackDecks().sort((a, b) => b.updatedAt - a.updatedAt);
  }
  try {
    const db = await openDb();
    const decks = await new Promise<StudyDeck[]>((resolve, reject) => {
      const tx = db.transaction(STORE_DECKS, 'readonly');
      const store = tx.objectStore(STORE_DECKS);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as StudyDeck[]) ?? []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return decks.sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return readFallbackDecks().sort((a, b) => b.updatedAt - a.updatedAt);
  }
}

export async function saveDeck(deck: StudyDeck): Promise<void> {
  if (!hasIndexedDb()) {
    const list = readFallbackDecks().filter((item) => item.id !== deck.id);
    list.unshift(deck);
    writeFallbackDecks(list);
    return;
  }
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_DECKS, 'readwrite');
      tx.objectStore(STORE_DECKS).put(deck);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    const list = readFallbackDecks().filter((item) => item.id !== deck.id);
    list.unshift(deck);
    writeFallbackDecks(list);
  }
}

export async function saveAllDecks(decks: StudyDeck[], clearExisting = false): Promise<void> {
  if (!hasIndexedDb()) {
    if (clearExisting) {
      writeFallbackDecks(decks);
    } else {
      const map = new Map<string, StudyDeck>();
      for (const existing of readFallbackDecks()) map.set(existing.id, existing);
      for (const next of decks) map.set(next.id, next);
      writeFallbackDecks(Array.from(map.values()));
    }
    return;
  }
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_DECKS, 'readwrite');
      const store = tx.objectStore(STORE_DECKS);
      if (clearExisting) store.clear();
      for (const deck of decks) store.put(deck);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    writeFallbackDecks(decks);
  }
}

export async function deleteDeckById(deckId: string): Promise<void> {
  if (!hasIndexedDb()) {
    writeFallbackDecks(readFallbackDecks().filter((d) => d.id !== deckId));
    return;
  }
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_DECKS, 'readwrite');
      tx.objectStore(STORE_DECKS).delete(deckId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    writeFallbackDecks(readFallbackDecks().filter((d) => d.id !== deckId));
  }
}

export function loadThemePreference(): ThemeId {
  try {
    const val = localStorage.getItem(THEME_KEY) as ThemeId | null;
    if (val && ['paper', 'oled', 'warm', 'slate', 'sepia', 'sage', 'contrast'].includes(val)) {
      return val;
    }
  } catch {
    // ignore
  }
  return 'paper';
}

const THEME_BG_HEX: Record<ThemeId, string> = {
  paper: '#FFFFFF',
  oled: '#000000',
  warm: '#FAF8F4',
  slate: '#121417',
  sepia: '#F3ECD8',
  sage: '#F3F6F3',
  contrast: '#FFFFFF',
};

export function saveThemePreference(theme: ThemeId): void {
  const root = document.documentElement;
  // Suppress transitions during theme swap so colors change crisply without smearing
  root.classList.add('theme-switching');
  root.setAttribute('data-theme', theme);
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', THEME_BG_HEX[theme]);
  }
  void root.offsetHeight;
  requestAnimationFrame(() => {
    root.classList.remove('theme-switching');
  });
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // ignore
  }
}

export function loadLowRamPreference(): boolean {
  try {
    const val = localStorage.getItem(LOW_RAM_KEY);
    if (val === '1') return true;
    if (val === '0') return false;
  } catch {
    // ignore
  }
  return document.documentElement.getAttribute('data-motion') === 'reduced';
}

export function saveLowRamPreference(enabled: boolean): void {
  document.documentElement.setAttribute('data-motion', enabled ? 'reduced' : 'full');
  try {
    localStorage.setItem(LOW_RAM_KEY, enabled ? '1' : '0');
  } catch {
    // ignore
  }
}

export function loadReaderSizePreference(): ReaderSize {
  try {
    const val = localStorage.getItem(READER_SIZE_KEY);
    if (val === 'sm' || val === 'md' || val === 'lg' || val === 'xl') {
      return val;
    }
  } catch {
    // ignore
  }
  return 'md';
}

export function saveReaderSizePreference(size: ReaderSize): void {
  document.documentElement.setAttribute('data-reader-size', size);
  try {
    localStorage.setItem(READER_SIZE_KEY, size);
  } catch {
    // ignore
  }
}

export function loadAiSettings(): AiSettings {
  try {
    const raw = localStorage.getItem(AI_SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_AI_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<AiSettings>;
    return {
      ...DEFAULT_AI_SETTINGS,
      ...parsed,
      targetCards: Math.max(4, Math.min(40, Number(parsed.targetCards) || DEFAULT_AI_SETTINGS.targetCards)),
      targetQuestions: Math.max(2, Math.min(20, Number(parsed.targetQuestions) || DEFAULT_AI_SETTINGS.targetQuestions)),
    };
  } catch {
    return { ...DEFAULT_AI_SETTINGS };
  }
}

export function saveAiSettings(settings: AiSettings): void {
  try {
    localStorage.setItem(AI_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}
