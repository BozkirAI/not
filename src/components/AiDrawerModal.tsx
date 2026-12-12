import React, { useEffect, useRef, useState } from 'react';
import {
  BUILTIN_FREE_MODELS,
  buildCopyablePrompt,
  fetchLiveFreeOpenRouterModels,
  parseAiStudyResponse,
  type ParsedStudyPayload,
} from '../lib/aiClient';
import type { AiSettings, OpenRouterModelOption } from '../types/study';
import { CloseIcon } from './Icons';

interface AiDrawerModalProps {
  settings: AiSettings;
  sourceText: string;
  sourceTitle: string;
  onSaveSettings: (next: AiSettings) => void;
  onRunAiGeneration: (nextSettings: AiSettings) => void;
  onImportExternalJson: (payload: ParsedStudyPayload) => void;
  onClose: () => void;
}

type ModalTab = 'openrouter' | 'ollama' | 'copy-prompt';
const MODAL_TABS: ModalTab[] = ['openrouter', 'ollama', 'copy-prompt'];

export const AiDrawerModal: React.FC<AiDrawerModalProps> = ({
  settings,
  sourceText,
  sourceTitle,
  onSaveSettings,
  onRunAiGeneration,
  onImportExternalJson,
  onClose,
}) => {
  const [tab, setTab] = useState<ModalTab>(settings.provider === 'ollama' ? 'ollama' : 'openrouter');
  const [draft, setDraft] = useState<AiSettings>(settings);
  const [models, setModels] = useState<OpenRouterModelOption[]>(BUILTIN_FREE_MODELS);
  const [modelsStatus, setModelsStatus] = useState<string | null>(null);
  const [loadingModels, setLoadingModels] = useState(false);

  const [copyStatus, setCopyStatus] = useState<string | null>(null);
  const [pastedJson, setPastedJson] = useState('');
  const [pasteError, setPasteError] = useState<string | null>(null);

  const panelRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    closeBtnRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key === 'Tab' && panelRef.current) {
        const focusables = panelRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0]!;
        const last = focusables[focusables.length - 1]!;
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      previousFocus?.focus();
    };
  }, [onClose]);

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const idx = MODAL_TABS.indexOf(tab);
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setTab(MODAL_TABS[(idx + 1) % MODAL_TABS.length]!);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setTab(MODAL_TABS[(idx - 1 + MODAL_TABS.length) % MODAL_TABS.length]!);
    }
  };

  const handleRefreshModels = async () => {
    setLoadingModels(true);
    setModelsStatus(null);
    try {
      const liveList = await fetchLiveFreeOpenRouterModels();
      setModels(liveList);
      setModelsStatus(`${liveList.length} ücretsiz model listelendi.`);
    } catch (err) {
      setModelsStatus(err instanceof Error ? err.message : 'Model listesi yenilenemedi.');
    } finally {
      setLoadingModels(false);
    }
  };

  const handleCopyPrompt = async () => {
    if (!sourceText.trim()) {
      setCopyStatus('Önce sol panelden bir ders notu girin veya PDF metni çıkarın.');
      return;
    }
    const promptText = buildCopyablePrompt(sourceText, {
      title: sourceTitle,
      cardCount: draft.targetCards,
      questionCount: draft.targetQuestions,
    });
    try {
      await navigator.clipboard.writeText(promptText);
      setCopyStatus('İstem ve ders metni panoya kopyalandı. Dış AI aracından aldığınız JSON çıktısını aşağıya yapıştırın.');
    } catch {
      setCopyStatus('Pano erişimi engellendi. Tarayıcı izinlerini kontrol edip tekrar deneyin.');
    }
  };

  const handleParsePastedJson = () => {
    setPasteError(null);
    try {
      const parsed = parseAiStudyResponse(pastedJson);
      onImportExternalJson(parsed);
      onClose();
    } catch (err) {
      setPasteError(err instanceof Error ? err.message : 'JSON ayrıştırılamadı.');
    }
  };

  const saveAndRun = (provider: 'openrouter' | 'ollama') => {
    const next: AiSettings = { ...draft, provider };
    onSaveSettings(next);
    onRunAiGeneration(next);
    onClose();
  };

  const saveOnly = () => {
    const next: AiSettings = {
      ...draft,
      provider: tab === 'ollama' ? 'ollama' : 'openrouter',
    };
    onSaveSettings(next);
    onClose();
  };

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        className="modal-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ai-modal-title"
      >
        <div className="modal-header">
          <h2 id="ai-modal-title" className="modal-title">
            İsteğe bağlı AI üretici ve istem köprüsü
          </h2>
          <button
            ref={closeBtnRef}
            type="button"
            className="btn btn-sm"
            aria-label="AI penceresini kapat"
            onClick={onClose}
          >
            <CloseIcon size={15} />
          </button>
        </div>

        <div
          className="mode-tabs"
          role="tablist"
          aria-label="AI bağlantı yöntemi"
          onKeyDown={handleTabKeyDown}
        >
          <button
            type="button"
            role="tab"
            className="mode-tab"
            aria-selected={tab === 'openrouter'}
            onClick={() => setTab('openrouter')}
          >
            OpenRouter (Ücretsiz)
          </button>
          <button
            type="button"
            role="tab"
            className="mode-tab"
            aria-selected={tab === 'ollama'}
            onClick={() => setTab('ollama')}
          >
            Yerel Ollama
          </button>
          <button
            type="button"
            role="tab"
            className="mode-tab"
            aria-selected={tab === 'copy-prompt'}
            onClick={() => setTab('copy-prompt')}
          >
            Kopyalanabilir istem
          </button>
        </div>

        {tab === 'openrouter' && (
          <div className="stack-md" role="tabpanel">
            <div className="notice-banner notice-warn" style={{ marginBottom: 0 }}>
              <span>
                API anahtarınız yalnızca bu tarayıcıdaki <code translate="no">localStorage</code> alanında tutulur.
                Ücretsiz (<code translate="no">:free</code>) modellerde OpenRouter gizlilik ayarının
                (<code translate="no">openrouter.ai/settings/privacy</code>) uygun olması gerekir; kişisel veri
                içeren belgelerde çevrimdışı motoru veya yerel Ollama modunu kullanın.
              </span>
            </div>

            <label className="field-label" htmlFor="or-api-key">
              OpenRouter API anahtarı
              <input
                id="or-api-key"
                name="openrouter_api_key"
                type="password"
                className="text-input"
                autoComplete="off"
                spellCheck={false}
                placeholder="sk-or-v1-…"
                value={draft.openRouterApiKey}
                onChange={(e) => setDraft({ ...draft, openRouterApiKey: e.target.value })}
              />
            </label>

            <div className="stack-sm">
              <div className="section-head">
                <label className="field-label" htmlFor="or-model-select">
                  Ücretsiz model seçimi
                </label>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={handleRefreshModels}
                  disabled={loadingModels}
                >
                  {loadingModels ? 'Yenileniyor…' : 'Ücretsiz modelleri yenile'}
                </button>
              </div>
              <select
                id="or-model-select"
                name="openrouter_model"
                className="select-control"
                value={draft.openRouterModel}
                onChange={(e) => setDraft({ ...draft, openRouterModel: e.target.value })}
              >
                {models.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label} ({m.note})
                  </option>
                ))}
              </select>
              {modelsStatus && <p className="dropzone-hint">{modelsStatus}</p>}
            </div>

            <label className="field-label" htmlFor="or-custom-model">
              Özel model ID (doldurulursa üstteki seçimin yerine kullanılır)
              <input
                id="or-custom-model"
                name="custom_model_id"
                type="text"
                className="text-input"
                autoComplete="off"
                spellCheck={false}
                placeholder="google/gemma-4-31b-it:free"
                value={draft.customModelId}
                onChange={(e) => setDraft({ ...draft, customModelId: e.target.value })}
              />
            </label>

            <div className="action-row">
              <label className="field-label" htmlFor="ai-card-count">
                Hedef bilgi kartı sayısı
                <input
                  id="ai-card-count"
                  name="target_cards"
                  type="number"
                  inputMode="numeric"
                  className="text-input"
                  min={4}
                  max={40}
                  value={draft.targetCards}
                  onChange={(e) =>
                    setDraft({ ...draft, targetCards: Math.max(4, Math.min(40, Number(e.target.value) || 12)) })
                  }
                />
              </label>
              <label className="field-label" htmlFor="ai-quiz-count">
                Hedef test sorusu sayısı
                <input
                  id="ai-quiz-count"
                  name="target_questions"
                  type="number"
                  inputMode="numeric"
                  className="text-input"
                  min={2}
                  max={20}
                  value={draft.targetQuestions}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      targetQuestions: Math.max(2, Math.min(20, Number(e.target.value) || 6)),
                    })
                  }
                />
              </label>
            </div>

            <div className="inline-row">
              <button
                type="button"
                className="btn btn-primary"
                disabled={!sourceText.trim()}
                onClick={() => saveAndRun('openrouter')}
              >
                Kaydet ve OpenRouter ile üret
              </button>
              <button type="button" className="btn" onClick={saveOnly}>
                Ayarları kaydet
              </button>
            </div>
          </div>
        )}

        {tab === 'ollama' && (
          <div className="stack-md" role="tabpanel">
            <div className="notice-banner" style={{ marginBottom: 0 }}>
              <span>
                Bilgisayarınızda çalışan Ollama sunucusuyla notlarınız cihazınızdan çıkmadan işlenir.
                Tarayıcı erişimi için Ollama&apos;yı <code translate="no">OLLAMA_ORIGINS=&quot;*&quot;</code>{' '}
                ayarıyla başlatın.
              </span>
            </div>

            <label className="field-label" htmlFor="ollama-url">
              Yerel Ollama adresi
              <input
                id="ollama-url"
                name="ollama_url"
                type="url"
                className="text-input"
                autoComplete="off"
                spellCheck={false}
                placeholder="http://localhost:11434"
                value={draft.ollamaBaseUrl}
                onChange={(e) => setDraft({ ...draft, ollamaBaseUrl: e.target.value })}
              />
            </label>

            <label className="field-label" htmlFor="ollama-model">
              Model adı
              <input
                id="ollama-model"
                name="ollama_model"
                type="text"
                className="text-input"
                autoComplete="off"
                spellCheck={false}
                placeholder="gemma3:4b"
                value={draft.ollamaModel}
                onChange={(e) => setDraft({ ...draft, ollamaModel: e.target.value })}
              />
            </label>

            <div className="inline-row">
              <button
                type="button"
                className="btn btn-primary"
                disabled={!sourceText.trim()}
                onClick={() => saveAndRun('ollama')}
              >
                Kaydet ve Ollama ile üret
              </button>
              <button type="button" className="btn" onClick={saveOnly}>
                Ayarları kaydet
              </button>
            </div>
          </div>
        )}

        {tab === 'copy-prompt' && (
          <div className="stack-md" role="tabpanel">
            <p style={{ margin: 0, fontSize: '0.88rem' }}>
              API anahtarı girmeden çalışmak için seçili ders metnini ve JSON şemasını tek tıkla kopyalayın.
              Herhangi bir sohbet aracından aldığınız JSON çıktısını aşağıya yapıştırıp desteye dönüştürün.
            </p>

            <div className="inline-row">
              <button type="button" className="btn btn-primary" onClick={handleCopyPrompt}>
                İstemi ve metni panoya kopyala
              </button>
            </div>

            {copyStatus && (
              <div className="notice-banner notice-ok" role="status" style={{ marginBottom: 0 }}>
                <span>{copyStatus}</span>
              </div>
            )}

            <label className="field-label" htmlFor="external-json-input">
              Dış AI&apos;dan gelen JSON yanıtı
              <textarea
                id="external-json-input"
                name="external_ai_json"
                className="textarea-control"
                spellCheck={false}
                placeholder='{"title": "…", "summary": {…}, "cards": […], "questions": […]}'
                value={pastedJson}
                aria-invalid={Boolean(pasteError)}
                aria-describedby={pasteError ? 'external-json-error' : undefined}
                onChange={(e) => setPastedJson(e.target.value)}
              />
            </label>

            {pasteError && (
              <div id="external-json-error" className="notice-banner notice-err" role="alert" style={{ marginBottom: 0 }}>
                <span>{pasteError}</span>
              </div>
            )}

            <div className="inline-row">
              <button
                type="button"
                className="btn btn-primary"
                disabled={!pastedJson.trim()}
                onClick={handleParsePastedJson}
              >
                JSON yanıtını desteye çevir
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AiDrawerModal;
