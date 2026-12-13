import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { HeaderBar, type AppView } from './components/HeaderBar';
import { LandingPage } from './components/LandingPage';
import type { SampleLessonMeta } from './data/sampleMeta';
import type { ParsedStudyPayload } from './lib/aiClient';
import type { ImportStrategy } from './lib/exporters';
import {
  deleteDeckById,
  loadAiSettings,
  loadAllDecks,
  loadLowRamPreference,
  loadReaderSizePreference,
  loadThemePreference,
  saveAiSettings,
  saveAllDecks,
  saveDeck,
  saveLowRamPreference,
  saveReaderSizePreference,
  saveThemePreference,
} from './lib/storage';
import type {
  AiSettings,
  Flashcard,
  MobilePane,
  QuizQuestion,
  Rating,
  ReaderSize,
  StudyDeck,
  StudyMode,
  ThemeId,
} from './types/study';

const SourcePanel = lazy(() =>
  import('./components/SourcePanel').then((m) => ({ default: m.SourcePanel }))
);
const SummaryView = lazy(() =>
  import('./components/SummaryView').then((m) => ({ default: m.SummaryView }))
);
const FlashcardView = lazy(() =>
  import('./components/FlashcardView').then((m) => ({ default: m.FlashcardView }))
);
const QuizView = lazy(() =>
  import('./components/QuizView').then((m) => ({ default: m.QuizView }))
);
const AiDrawerModal = lazy(() => import('./components/AiDrawerModal'));
const ExportModal = lazy(() => import('./components/ExportModal'));
const WorksheetModal = lazy(() => import('./components/WorksheetModal'));

interface PendingPdfState {
  file: File;
  fileName: string;
  totalPages: number;
  fromPage: number;
  toPage: number;
}

interface NoticeBanner {
  kind: 'info' | 'ok' | 'warn' | 'err';
  text: string;
}

const STUDY_MODES: StudyMode[] = ['summary', 'cards', 'quiz'];
const MOBILE_PANES: MobilePane[] = ['source', 'summary', 'cards', 'quiz'];

function readInitialView(): AppView {
  try {
    const params = new URLSearchParams(window.location.search);
    const param = params.get('gorunum');
    if (param === 'calisma') return 'workbench';
    if (param === 'tanitim') return 'landing';
  } catch {
    // ignore
  }
  return 'landing';
}

export const App: React.FC = () => {
  const [view, setView] = useState<AppView>(() => readInitialView());
  const [theme, setTheme] = useState<ThemeId>(() => loadThemePreference());
  const [lowRam, setLowRam] = useState<boolean>(() => loadLowRamPreference());
  const [readerSize, setReaderSize] = useState<ReaderSize>(() => loadReaderSizePreference());
  const [aiSettings, setAiSettings] = useState<AiSettings>(() => loadAiSettings());

  const [decks, setDecks] = useState<StudyDeck[]>([]);
  const [activeDeckId, setActiveDeckId] = useState<string | null>(null);
  const [studyMode, setStudyMode] = useState<StudyMode>('summary');
  const [mobilePane, setMobilePane] = useState<MobilePane>('summary');

  const [titleInput, setTitleInput] = useState('');
  const [sourceText, setSourceText] = useState('');
  const [sourceName, setSourceName] = useState('');
  const [sourceType, setSourceType] = useState<StudyDeck['sourceType']>('text');
  const [pendingPdf, setPendingPdf] = useState<PendingPdfState | null>(null);
  const [pdfBusyMessage, setPdfBusyMessage] = useState<string | null>(null);
  const [aiBusyMessage, setAiBusyMessage] = useState<string | null>(null);
  const [notice, setNotice] = useState<NoticeBanner | null>(null);
  const [liveStatus, setLiveStatus] = useState('');

  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [worksheetModalOpen, setWorksheetModalOpen] = useState(false);

  const activeDeck = decks.find((d) => d.id === activeDeckId) ?? decks[0] ?? null;

  const announce = useCallback((message: string) => {
    setLiveStatus(message);
  }, []);

  const navigateView = useCallback((nextView: AppView, pushHistory = true) => {
    setView(nextView);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('gorunum', nextView === 'workbench' ? 'calisma' : 'tanitim');
      if (pushHistory) {
        window.history.pushState({ view: nextView }, '', url.toString());
      } else {
        window.history.replaceState({ view: nextView }, '', url.toString());
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    } catch {
      // ignore in restricted environments
    }
  }, []);

  // Sync browser Back/Forward navigation and document title
  useEffect(() => {
    const onPopState = () => {
      setView(readInitialView());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (view === 'landing') {
      document.title = 'BozkırEdu Not | PDF ve Ders Notundan Özet, Bilgi Kartı ve Test';
    } else if (activeDeck) {
      document.title = `${activeDeck.title} | BozkırEdu Not`;
    } else {
      document.title = 'Çalışma Masası | BozkırEdu Not';
    }
  }, [view, activeDeck]);

  // Hydrate saved decks from IndexedDB or seed lazily with first Turkish sample lesson
  useEffect(() => {
    let mounted = true;
    void (async () => {
      const stored = await loadAllDecks();
      if (!mounted) return;
      if (stored.length > 0) {
        const first = stored[0]!;
        setDecks(stored);
        setActiveDeckId(first.id);
        setTitleInput(first.title);
        setSourceText(first.sourceText);
        setSourceName(first.sourceName);
        setSourceType(first.sourceType);
      } else {
        const [{ SAMPLE_LESSONS }, { generateOfflineStudyPack }] = await Promise.all([
          import('./data/samples'),
          import('./lib/offlineExtractor'),
        ]);
        if (!mounted) return;
        const sample = SAMPLE_LESSONS[0]!;
        const generated = generateOfflineStudyPack(sample.content, { title: sample.title });
        const now = Date.now();
        const starter: StudyDeck = {
          id: `deck-${sample.id}`,
          title: generated.title,
          subject: sample.subject,
          createdAt: now,
          updatedAt: now,
          sourceType: 'sample',
          sourceName: `${sample.grade} ${sample.subject}`,
          sourceText: sample.content,
          generator: 'offline',
          summary: generated.summary,
          cards: generated.cards,
          questions: generated.questions,
        };
        setDecks([starter]);
        setActiveDeckId(starter.id);
        setTitleInput(starter.title);
        setSourceText(starter.sourceText);
        setSourceName(starter.sourceName);
        setSourceType('sample');
        await saveDeck(starter);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const handleThemeChange = (next: ThemeId) => {
    setTheme(next);
    saveThemePreference(next);
    announce(`Tema değiştirildi: ${next}`);
  };

  const handleToggleLowRam = () => {
    const next = !lowRam;
    setLowRam(next);
    saveLowRamPreference(next);
    announce(next ? 'Düşük RAM modu açıldı.' : 'Düşük RAM modu kapatıldı.');
  };

  const handleReaderSizeChange = (next: ReaderSize) => {
    setReaderSize(next);
    saveReaderSizePreference(next);
  };

  const upsertDeck = useCallback((deck: StudyDeck) => {
    setDecks((prev) => {
      const rest = prev.filter((item) => item.id !== deck.id);
      return [deck, ...rest];
    });
    setActiveDeckId(deck.id);
    void saveDeck(deck);
  }, []);

  const handleSelectDeck = (deckId: string) => {
    const found = decks.find((d) => d.id === deckId);
    if (!found) return;
    setActiveDeckId(found.id);
    setTitleInput(found.title);
    setSourceText(found.sourceText);
    setSourceName(found.sourceName);
    setSourceType(found.sourceType);
    setPendingPdf(null);
    setMobilePane(studyMode);
  };

  const handleDeleteDeck = (deckId: string) => {
    setDecks((prev) => {
      const next = prev.filter((d) => d.id !== deckId);
      if (activeDeckId === deckId) {
        const fallback = next[0] ?? null;
        setActiveDeckId(fallback?.id ?? null);
        if (fallback) {
          setTitleInput(fallback.title);
          setSourceText(fallback.sourceText);
          setSourceName(fallback.sourceName);
        }
      }
      return next;
    });
    void deleteDeckById(deckId);
    setNotice({ kind: 'info', text: 'Deste cihazınızdan silindi.' });
    announce('Deste silindi.');
  };

  const handleFileSelected = async (file: File) => {
    setNotice(null);
    const lowerName = file.name.toLowerCase();

    if (lowerName.endsWith('.pdf') || file.type === 'application/pdf') {
      setPdfBusyMessage('PDF okuyucu yerel olarak yükleniyor…');
      try {
        const { inspectPdfFile } = await import('./lib/pdfReader');
        const info = await inspectPdfFile(file);
        setPendingPdf({
          file,
          fileName: info.fileName,
          totalPages: info.totalPages,
          fromPage: 1,
          toPage: Math.min(info.totalPages, 15),
        });
        setTitleInput(file.name.replace(/\.pdf$/i, ''));
        setSourceName(file.name);
        setSourceType('pdf');
        setNotice({
          kind: 'info',
          text: `${info.fileName} (${info.totalPages} sayfa) hazır. Sayfa aralığını seçip "Metni çıkar" düğmesine basın.`,
        });
      } catch (err) {
        setNotice({
          kind: 'err',
          text: `PDF okunamadı: ${err instanceof Error ? err.message : 'Geçersiz veya şifreli PDF dosyası.'}`,
        });
      } finally {
        setPdfBusyMessage(null);
      }
      return;
    }

    if (
      lowerName.endsWith('.docx') ||
      lowerName.endsWith('.pptx') ||
      lowerName.endsWith('.doc') ||
      lowerName.endsWith('.ppt')
    ) {
      setPdfBusyMessage('Word / PowerPoint dosyası yerel olarak okunuyor…');
      try {
        const { extractOfficeFile } = await import('./lib/officeReader');
        const extracted = await extractOfficeFile(file);
        setPendingPdf(null);
        setTitleInput(file.name.replace(/\.(docx|pptx)$/i, ''));
        setSourceText(extracted.text);
        setSourceName(
          extracted.kind === 'pptx'
            ? `${file.name} (${extracted.unitCount} slayt)`
            : `${file.name} (${extracted.unitCount} paragraf)`
        );
        setSourceType(extracted.kind);
        setNotice({
          kind: 'ok',
          text:
            extracted.kind === 'pptx'
              ? `${file.name} sunusundan ${extracted.unitCount} slayt okundu (${extracted.charCount.toLocaleString('tr-TR')} karakter).`
              : `${file.name} belgesinden ${extracted.unitCount} paragraf okundu (${extracted.charCount.toLocaleString('tr-TR')} karakter).`,
        });
      } catch (err) {
        setNotice({
          kind: 'err',
          text: err instanceof Error ? err.message : 'Word / PowerPoint dosyası okunamadı.',
        });
      } finally {
        setPdfBusyMessage(null);
      }
      return;
    }

    if (lowerName.endsWith('.md') || lowerName.endsWith('.txt') || file.type.startsWith('text/')) {
      try {
        const content = await file.text();
        setPendingPdf(null);
        setTitleInput(file.name.replace(/\.(md|txt)$/i, ''));
        setSourceText(content);
        setSourceName(file.name);
        setSourceType(lowerName.endsWith('.md') ? 'markdown' : 'text');
        setNotice({
          kind: 'ok',
          text: `${file.name} okundu (${content.length.toLocaleString('tr-TR')} karakter). Çevrimdışı veya AI ile deste üretebilirsiniz.`,
        });
      } catch {
        setNotice({ kind: 'err', text: 'Metin dosyası okunamadı.' });
      }
      return;
    }

    setNotice({
      kind: 'err',
      text: 'Desteklenmeyen dosya türü. Yalnızca .pdf, .docx, .pptx, .md veya .txt dosyaları seçebilirsiniz.',
    });
  };

  const handleExtractPdfRange = async () => {
    if (!pendingPdf) return;
    setPdfBusyMessage(`Sayfalar okunuyor (${pendingPdf.fromPage}–${pendingPdf.toPage})…`);
    setNotice(null);
    try {
      const { extractPdfText } = await import('./lib/pdfReader');
      const result = await extractPdfText(pendingPdf.file, {
        fromPage: pendingPdf.fromPage,
        toPage: pendingPdf.toPage,
        onProgress: (cur, total) => setPdfBusyMessage(`Sayfa işleniyor: ${cur} / ${total}`),
      });

      if (!result.text) {
        setNotice({
          kind: 'warn',
          text: 'Seçilen sayfalarda metin katmanı bulunamadı. PDF taranmış görüntü içeriyor olabilir.',
        });
        return;
      }

      setSourceText(result.text);
      setSourceName(`${pendingPdf.fileName} (s. ${result.fromPage}–${result.toPage})`);
      setSourceType('pdf');
      setNotice({
        kind: 'ok',
        text: `${result.fromPage}–${result.toPage}. sayfalar çıkarıldı (${result.charCount.toLocaleString('tr-TR')} karakter).`,
      });
    } catch (err) {
      setNotice({
        kind: 'err',
        text: `PDF metni çıkarılamadı: ${err instanceof Error ? err.message : 'Bilinmeyen hata.'}`,
      });
    } finally {
      setPdfBusyMessage(null);
    }
  };

  const handleLoadSample = async (meta: SampleLessonMeta, openWorkbench = false) => {
    const [{ SAMPLE_LESSONS }, { generateOfflineStudyPack }] = await Promise.all([
      import('./data/samples'),
      import('./lib/offlineExtractor'),
    ]);
    const sample = SAMPLE_LESSONS.find((item) => item.id === meta.id);
    if (!sample) return;

    const generated = generateOfflineStudyPack(sample.content, { title: sample.title });
    const now = Date.now();
    const deck: StudyDeck = {
      id: `deck-${sample.id}`,
      title: generated.title,
      subject: sample.subject,
      createdAt: now,
      updatedAt: now,
      sourceType: 'sample',
      sourceName: `${sample.grade} ${sample.subject}`,
      sourceText: sample.content,
      generator: 'offline',
      summary: generated.summary,
      cards: generated.cards,
      questions: generated.questions,
    };
    setPendingPdf(null);
    setTitleInput(deck.title);
    setSourceText(deck.sourceText);
    setSourceName(deck.sourceName);
    setSourceType('sample');
    upsertDeck(deck);
    setStudyMode('summary');
    setMobilePane('summary');
    if (openWorkbench) {
      navigateView('workbench');
    }
    const msg = `${sample.shortLabel} örneği çevrimdışı olarak hazırlandı: ${deck.cards.length} kart ve ${deck.questions.length} test sorusu.`;
    setNotice({ kind: 'ok', text: msg });
    announce(msg);
  };

  const handleGenerateOffline = async () => {
    const { generateOfflineStudyPack } = await import('./lib/offlineExtractor');
    const result = generateOfflineStudyPack(sourceText, {
      title: titleInput,
      maxCards: aiSettings.targetCards,
      maxQuestions: aiSettings.targetQuestions,
    });
    const now = Date.now();
    const deck: StudyDeck = {
      id: `deck-${now.toString(36)}`,
      title: result.title,
      subject: 'Ders Notu',
      createdAt: now,
      updatedAt: now,
      sourceType,
      sourceName: sourceName || 'Yapıştırılan metin',
      sourceText,
      pageRange: pendingPdf
        ? { from: pendingPdf.fromPage, to: pendingPdf.toPage, total: pendingPdf.totalPages }
        : undefined,
      generator: 'offline',
      summary: result.summary,
      cards: result.cards,
      questions: result.questions,
    };
    upsertDeck(deck);
    setStudyMode('summary');
    setMobilePane('summary');
    const msg = `Çevrimdışı motor tamamlandı: ${deck.summary.sections.length} bölüm, ${deck.cards.length} kart, ${deck.questions.length} soru.`;
    setNotice({ kind: 'ok', text: msg });
    announce(msg);
  };

  const runAiWithSettings = async (effectiveSettings: AiSettings) => {
    if (effectiveSettings.provider === 'openrouter' && !effectiveSettings.openRouterApiKey.trim()) {
      setAiModalOpen(true);
      return;
    }
    setAiBusyMessage('AI isteği hazırlanıyor…');
    setNotice(null);
    try {
      const { generateStudyPackWithAi } = await import('./lib/aiClient');
      const outcome = await generateStudyPackWithAi(sourceText, effectiveSettings, {
        title: titleInput,
        onProgress: (msg) => setAiBusyMessage(msg),
      });
      const now = Date.now();
      const deck: StudyDeck = {
        id: `deck-ai-${now.toString(36)}`,
        title: outcome.title,
        subject: 'Ders Notu',
        createdAt: now,
        updatedAt: now,
        sourceType,
        sourceName: sourceName || 'Yapıştırılan metin',
        sourceText,
        generator: outcome.usedFallback
          ? 'offline'
          : effectiveSettings.provider === 'ollama'
            ? 'ollama'
            : 'openrouter',
        summary: outcome.summary,
        cards: outcome.cards,
        questions: outcome.questions,
      };
      upsertDeck(deck);
      setStudyMode('summary');
      setMobilePane('summary');
      setNotice({
        kind: outcome.usedFallback ? 'warn' : 'ok',
        text:
          outcome.notice ??
          `AI üretimi tamamlandı (${outcome.chunksProcessed} parça): ${deck.cards.length} kart ve ${deck.questions.length} soru.`,
      });
    } finally {
      setAiBusyMessage(null);
    }
  };

  const handleImportExternalAiJson = (payload: ParsedStudyPayload) => {
    const now = Date.now();
    const deck: StudyDeck = {
      id: `deck-ext-${now.toString(36)}`,
      title: payload.title || titleInput.trim() || 'Dış AI Çalışma Destesi',
      subject: 'Ders Notu',
      createdAt: now,
      updatedAt: now,
      sourceType: 'ai-paste',
      sourceName: 'Kopyalanabilir istem (JSON)',
      sourceText,
      generator: 'external-json',
      summary: payload.summary,
      cards: payload.cards,
      questions: payload.questions,
    };
    upsertDeck(deck);
    setStudyMode('summary');
    setMobilePane('summary');
    const msg = `Yapıştırılan JSON desteye dönüştürüldü: ${deck.cards.length} kart, ${deck.questions.length} soru.`;
    setNotice({ kind: 'ok', text: msg });
    announce(msg);
  };

  const updateActiveDeck = useCallback(
    (updater: (deck: StudyDeck) => StudyDeck) => {
      if (!activeDeck) return;
      const updated = { ...updater(activeDeck), updatedAt: Date.now() };
      upsertDeck(updated);
    },
    [activeDeck, upsertDeck]
  );

  const handleRateCard = useCallback(
    (cardId: string, rating: Rating) => {
      void import('./lib/fsrs').then(({ scheduleCard }) => {
        updateActiveDeck((deck) => ({
          ...deck,
          cards: deck.cards.map((card) =>
            card.id === cardId ? { ...card, fsrs: scheduleCard(card.fsrs, rating) } : card
          ),
        }));
      });
    },
    [updateActiveDeck]
  );

  const handleSaveCard = (draftCard: {
    id?: string;
    front: string;
    back: string;
    hint?: string;
    kind: 'cloze' | 'qa' | 'retry';
  }) => {
    void import('./lib/fsrs').then(({ createInitialFsrsState }) => {
      updateActiveDeck((deck) => {
        if (draftCard.id) {
          return {
            ...deck,
            cards: deck.cards.map((c) =>
              c.id === draftCard.id
                ? { ...c, front: draftCard.front, back: draftCard.back, hint: draftCard.hint }
                : c
            ),
          };
        }
        const newCard: Flashcard = {
          id: `manual-${Date.now().toString(36)}`,
          front: draftCard.front,
          back: draftCard.back,
          hint: draftCard.hint,
          kind: draftCard.kind,
          tags: ['Elle Eklendi'],
          fsrs: createInitialFsrsState(),
        };
        return { ...deck, cards: [newCard, ...deck.cards] };
      });
    });
  };

  const handleDeleteCard = (cardId: string) => {
    updateActiveDeck((deck) => ({
      ...deck,
      cards: deck.cards.filter((c) => c.id !== cardId),
    }));
  };

  const handleWrongQuizAnswer = useCallback(
    (question: QuizQuestion) => {
      void import('./lib/fsrs').then(({ createInitialFsrsState }) => {
        updateActiveDeck((deck) => {
          const retryId = `retry-${question.id}`;
          const existing = deck.cards.find((c) => c.id === retryId);
          if (existing) {
            return {
              ...deck,
              cards: deck.cards.map((c) =>
                c.id === retryId
                  ? { ...c, fsrs: { ...c.fsrs, leitnerBox: 1, dueAt: Date.now(), lapses: c.fsrs.lapses + 1 } }
                  : c
              ),
            };
          }
          const correctAnswer = question.options[question.correctIndex] ?? '';
          const retryCard: Flashcard = {
            id: retryId,
            front: question.question,
            back: `${correctAnswer} (${question.explanation})`,
            kind: 'retry',
            hint: question.concept,
            sourceSentence: question.sourceSentence,
            tags: ['Tekrar', question.concept],
            fsrs: createInitialFsrsState(),
          };
          return { ...deck, cards: [retryCard, ...deck.cards] };
        });
      });
    },
    [updateActiveDeck]
  );

  const handleExportMarkdown = async () => {
    if (!activeDeck) return;
    const { exportDeckMarkdown, slugifyFilename, triggerTextDownload } = await import('./lib/exporters');
    const md = exportDeckMarkdown(activeDeck);
    triggerTextDownload(`${slugifyFilename(activeDeck.title)}.md`, md, 'text/markdown;charset=utf-8');
  };

  const handleImportBackupDecks = async (imported: StudyDeck[], strategy: ImportStrategy) => {
    const { applyBackupImport } = await import('./lib/exporters');
    const merged = applyBackupImport(decks, imported, strategy);
    setDecks(merged);
    if (merged[0]) {
      setActiveDeckId(merged[0].id);
      setTitleInput(merged[0].title);
      setSourceText(merged[0].sourceText);
      setSourceName(merged[0].sourceName);
    }
    void saveAllDecks(merged, strategy === 'overwrite');
  };

  const switchMode = (mode: StudyMode) => {
    setStudyMode(mode);
    setMobilePane(mode);
  };

  const handleDesktopTabKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const idx = STUDY_MODES.indexOf(studyMode);
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      switchMode(STUDY_MODES[(idx + 1) % STUDY_MODES.length]!);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      switchMode(STUDY_MODES[(idx - 1 + STUDY_MODES.length) % STUDY_MODES.length]!);
    }
  };

  const handleMobileTabKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    const idx = MOBILE_PANES.indexOf(mobilePane);
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      const next = MOBILE_PANES[(idx + 1) % MOBILE_PANES.length]!;
      if (next === 'source') setMobilePane('source');
      else switchMode(next);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const next = MOBILE_PANES[(idx - 1 + MOBILE_PANES.length) % MOBILE_PANES.length]!;
      if (next === 'source') setMobilePane('source');
      else switchMode(next);
    }
  };

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        İçeriğe atla
      </a>

      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {liveStatus}
      </div>

      <HeaderBar
        view={view}
        onNavigate={(next) => navigateView(next)}
        theme={theme}
        onThemeChange={handleThemeChange}
        lowRam={lowRam}
        onToggleLowRam={handleToggleLowRam}
        onOpenAi={() => setAiModalOpen(true)}
        onOpenExport={() => setExportModalOpen(true)}
        hasAiKey={Boolean(aiSettings.openRouterApiKey.trim() || aiSettings.provider === 'ollama')}
      />

      {view === 'landing' ? (
        <LandingPage
          theme={theme}
          onThemeChange={handleThemeChange}
          lowRam={lowRam}
          onToggleLowRam={handleToggleLowRam}
          savedDeckCount={decks.length}
          onOpenWorkbench={() => navigateView('workbench')}
          onStartWithSample={(sample) => void handleLoadSample(sample, true)}
        />
      ) : (
        <>
          <nav
            className="mobile-nav"
            role="tablist"
            aria-label="Mobil görünüm sekmeleri"
            onKeyDown={handleMobileTabKeyDown}
          >
            <button
              type="button"
              role="tab"
              className="mobile-nav-btn"
              aria-selected={mobilePane === 'source'}
              onClick={() => setMobilePane('source')}
            >
              Kaynak
            </button>
            <button
              type="button"
              role="tab"
              className="mobile-nav-btn"
              aria-selected={mobilePane === 'summary'}
              onClick={() => switchMode('summary')}
            >
              Özet
            </button>
            <button
              type="button"
              role="tab"
              className="mobile-nav-btn"
              aria-selected={mobilePane === 'cards'}
              onClick={() => switchMode('cards')}
            >
              Kartlar
            </button>
            <button
              type="button"
              role="tab"
              className="mobile-nav-btn"
              aria-selected={mobilePane === 'quiz'}
              onClick={() => switchMode('quiz')}
            >
              Test
            </button>
          </nav>

          <div className="workbench">
            <Suspense fallback={<aside className="source-pane" aria-busy="true">Kaynak paneli yükleniyor…</aside>}>
              <SourcePanel
                titleInput={titleInput}
                onTitleChange={setTitleInput}
                sourceText={sourceText}
                onSourceTextChange={setSourceText}
                sourceName={sourceName}
                pendingPdf={pendingPdf}
                pdfBusyMessage={pdfBusyMessage}
                aiBusyMessage={aiBusyMessage}
                onFileSelected={(file) => void handleFileSelected(file)}
                onPdfRangeChange={(fromPage, toPage) =>
                  setPendingPdf((prev) => (prev ? { ...prev, fromPage, toPage } : null))
                }
                onExtractPdfRange={() => void handleExtractPdfRange()}
                onClearPdf={() => setPendingPdf(null)}
                onLoadSample={(meta) => void handleLoadSample(meta, false)}
                onGenerateOffline={() => void handleGenerateOffline()}
                onGenerateWithAi={() => void runAiWithSettings(aiSettings)}
                decks={decks}
                activeDeckId={activeDeck?.id ?? null}
                onSelectDeck={handleSelectDeck}
                onDeleteDeck={handleDeleteDeck}
                hiddenOnMobile={mobilePane !== 'source'}
              />
            </Suspense>

            <main
              id="main-content"
              className={`study-pane ${mobilePane === 'source' ? 'hide-on-mobile' : ''}`}
            >
              {notice && (
                <div
                  className={`notice-banner ${
                    notice.kind === 'ok'
                      ? 'notice-ok'
                      : notice.kind === 'err'
                        ? 'notice-err'
                        : notice.kind === 'warn'
                          ? 'notice-warn'
                          : ''
                  }`}
                  role={notice.kind === 'err' ? 'alert' : 'status'}
                  aria-live="polite"
                >
                  <span>{notice.text}</span>
                  <button
                    type="button"
                    className="btn btn-sm"
                    aria-label="Bildirimi kapat"
                    onClick={() => setNotice(null)}
                  >
                    Kapat
                  </button>
                </div>
              )}

              {!activeDeck ? (
                <div className="empty-box" role="status">
                  <p>Çalışma destesi hazırlanıyor…</p>
                </div>
              ) : (
                <>
                  <div className="study-header">
                    <div className="study-title-row">
                      <div>
                        <h1 className="deck-heading">{activeDeck.title}</h1>
                        <p className="deck-subtitle">
                          Kaynak: {activeDeck.sourceName} ({activeDeck.cards.length} bilgi kartı,{' '}
                          {activeDeck.questions.length} test sorusu)
                        </p>
                      </div>
                    </div>

                    <div
                      className="mode-tabs mode-tabs-desktop"
                      role="tablist"
                      aria-label="Çalışma modları"
                      onKeyDown={handleDesktopTabKeyDown}
                    >
                      <button
                        type="button"
                        role="tab"
                        className="mode-tab"
                        aria-selected={studyMode === 'summary'}
                        onClick={() => switchMode('summary')}
                      >
                        Okuma özeti
                      </button>
                      <button
                        type="button"
                        role="tab"
                        className="mode-tab"
                        aria-selected={studyMode === 'cards'}
                        onClick={() => switchMode('cards')}
                      >
                        Bilgi kartları ({activeDeck.cards.length})
                      </button>
                      <button
                        type="button"
                        role="tab"
                        className="mode-tab"
                        aria-selected={studyMode === 'quiz'}
                        onClick={() => switchMode('quiz')}
                      >
                        Mini test ({activeDeck.questions.length})
                      </button>
                    </div>
                  </div>

                  {studyMode === 'summary' && (
                    <Suspense fallback={<div className="empty-box" role="status">Özet yükleniyor…</div>}>
                      <SummaryView
                        deck={activeDeck}
                        readerSize={readerSize}
                        onReaderSizeChange={handleReaderSizeChange}
                        onExportMarkdown={() => void handleExportMarkdown()}
                        onOpenWorksheet={() => setWorksheetModalOpen(true)}
                      />
                    </Suspense>
                  )}

                  {studyMode === 'cards' && (
                    <Suspense fallback={<div className="empty-box" role="status">Kartlar yükleniyor…</div>}>
                      <FlashcardView
                        cards={activeDeck.cards}
                        onRateCard={handleRateCard}
                        onSaveCard={handleSaveCard}
                        onDeleteCard={handleDeleteCard}
                      />
                    </Suspense>
                  )}

                  {studyMode === 'quiz' && (
                    <Suspense fallback={<div className="empty-box" role="status">Test yükleniyor…</div>}>
                      <QuizView
                        deckId={activeDeck.id}
                        questions={activeDeck.questions}
                        onWrongAnswer={handleWrongQuizAnswer}
                      />
                    </Suspense>
                  )}
                </>
              )}
            </main>
          </div>
        </>
      )}

      <footer className="app-footer">
        <span className="brand-footer-wrap">
          <img
            src="/bozkiredu-wordmark.png"
            alt="BozkırEdu"
            width={80}
            height={14}
            loading="lazy"
            className="brand-footer-wordmark"
          />
          <span translate="no">Not (not.bozkiredu.org).</span>
          <span>Dosyalarınız sunucuya yüklenmez, yalnızca bu cihazda işlenir.</span>
        </span>
        <span>Deniz Çınar Güven (BozkırAI / BozkırEdu), MIT Lisansı</span>
      </footer>

      {aiModalOpen && (
        <Suspense fallback={null}>
          <AiDrawerModal
            settings={aiSettings}
            sourceText={sourceText}
            sourceTitle={titleInput}
            onSaveSettings={(next) => {
              setAiSettings(next);
              saveAiSettings(next);
            }}
            onRunAiGeneration={(next) => void runAiWithSettings(next)}
            onImportExternalJson={handleImportExternalAiJson}
            onClose={() => setAiModalOpen(false)}
          />
        </Suspense>
      )}

      {exportModalOpen && (
        <Suspense fallback={null}>
          <ExportModal
            decks={decks}
            activeDeck={activeDeck}
            onImportDecks={(imp, strat) => void handleImportBackupDecks(imp, strat)}
            onOpenWorksheet={() => setWorksheetModalOpen(true)}
            onClose={() => setExportModalOpen(false)}
          />
        </Suspense>
      )}

      {worksheetModalOpen && activeDeck && (
        <Suspense fallback={null}>
          <WorksheetModal
            deck={activeDeck}
            onClose={() => setWorksheetModalOpen(false)}
          />
        </Suspense>
      )}
    </div>
  );
};

export default App;
