import React, { useRef, useState } from 'react';
import { SAMPLE_LESSON_METAS, type SampleLessonMeta } from '../data/sampleMeta';
import type { StudyDeck } from '../types/study';
import { SparkIcon, TrashIcon, UploadIcon } from './Icons';

interface PendingPdfState {
  file: File;
  fileName: string;
  totalPages: number;
  fromPage: number;
  toPage: number;
}

interface SourcePanelProps {
  titleInput: string;
  onTitleChange: (value: string) => void;
  sourceText: string;
  onSourceTextChange: (value: string) => void;
  sourceName: string;
  pendingPdf: PendingPdfState | null;
  pdfBusyMessage: string | null;
  aiBusyMessage: string | null;
  onFileSelected: (file: File) => void;
  onPdfRangeChange: (fromPage: number, toPage: number) => void;
  onExtractPdfRange: () => void;
  onClearPdf: () => void;
  onLoadSample: (sample: SampleLessonMeta) => void;
  onGenerateOffline: () => void;
  onGenerateWithAi: () => void;
  decks: StudyDeck[];
  activeDeckId: string | null;
  onSelectDeck: (deckId: string) => void;
  onDeleteDeck: (deckId: string) => void;
  hiddenOnMobile: boolean;
}

export const SourcePanel: React.FC<SourcePanelProps> = ({
  titleInput,
  onTitleChange,
  sourceText,
  onSourceTextChange,
  sourceName,
  pendingPdf,
  pdfBusyMessage,
  aiBusyMessage,
  onFileSelected,
  onPdfRangeChange,
  onExtractPdfRange,
  onClearPdf,
  onLoadSample,
  onGenerateOffline,
  onGenerateWithAi,
  decks,
  activeDeckId,
  onSelectDeck,
  onDeleteDeck,
  hiddenOnMobile,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const charCount = sourceText.length;
  const estPages = Math.max(1, Math.ceil(charCount / 1800));
  const wordCount = sourceText.trim() ? sourceText.trim().split(/\s+/).length : 0;
  const isBusy = Boolean(pdfBusyMessage || aiBusyMessage);

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onFileSelected(file);
  };

  return (
    <aside
      className={`source-pane ${hiddenOnMobile ? 'hide-on-mobile' : ''}`}
      aria-label="Kaynak not girişi ve kayıtlı desteler"
    >
      <div className="stack-sm">
        <div className="section-head">
          <h2 className="panel-heading">Ders kaynağı</h2>
          <span className="tag-pill">Sunucusuz</span>
        </div>

        <div
          className={`dropzone ${isDragging ? 'dropzone-dragging' : ''}`}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
        >
          <UploadIcon size={20} />
          <p className="dropzone-hint">
            PDF, Word (.docx), PowerPoint (.pptx), .md veya .txt bırakın. Dosya yalnızca bu cihazda okunur.
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,.pptx,.md,.txt,text/plain,text/markdown,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.presentationml.presentation"
            className="sr-only"
            id="note-file-input"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onFileSelected(file);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            className="btn btn-sm"
            disabled={isBusy}
            onClick={() => fileInputRef.current?.click()}
          >
            Dosya seç (PDF / DOCX / PPTX / MD)
          </button>
        </div>

        {pdfBusyMessage && (
          <div className="notice-banner" role="status" aria-live="polite">
            <span>{pdfBusyMessage}</span>
          </div>
        )}

        {pendingPdf && (
          <div className="pdf-box">
            <div className="pdf-meta-row">
              <strong>{pendingPdf.fileName}</strong>
              <span>{pendingPdf.totalPages} sayfa</span>
            </div>
            <div className="pdf-range-grid">
              <label className="field-label" htmlFor="pdf-from">
                Başlangıç
                <input
                  id="pdf-from"
                  type="number"
                  className="text-input"
                  min={1}
                  max={pendingPdf.totalPages}
                  value={pendingPdf.fromPage}
                  onChange={(e) => {
                    const nextFrom = Math.max(1, Math.min(pendingPdf.totalPages, Number(e.target.value) || 1));
                    onPdfRangeChange(nextFrom, Math.max(nextFrom, pendingPdf.toPage));
                  }}
                />
              </label>
              <label className="field-label" htmlFor="pdf-to">
                Bitiş
                <input
                  id="pdf-to"
                  type="number"
                  className="text-input"
                  min={pendingPdf.fromPage}
                  max={pendingPdf.totalPages}
                  value={pendingPdf.toPage}
                  onChange={(e) => {
                    const nextTo = Math.max(
                      pendingPdf.fromPage,
                      Math.min(pendingPdf.totalPages, Number(e.target.value) || pendingPdf.totalPages)
                    );
                    onPdfRangeChange(pendingPdf.fromPage, nextTo);
                  }}
                />
              </label>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={isBusy}
                onClick={onExtractPdfRange}
              >
                Metni çıkar
              </button>
            </div>
            <button type="button" className="btn btn-sm" onClick={onClearPdf}>
              PDF seçimini kaldır
            </button>
          </div>
        )}
      </div>

      <div className="stack-sm">
        <span className="field-label">Hazır Türkçe ders notları</span>
        <div className="sample-list">
          {SAMPLE_LESSON_METAS.map((sample) => (
            <button
              key={sample.id}
              type="button"
              className="chip-btn"
              onClick={() => onLoadSample(sample)}
              disabled={isBusy}
            >
              {sample.shortLabel}
            </button>
          ))}
        </div>
      </div>

      <div className="stack-sm">
        <label className="field-label" htmlFor="deck-title-input">
          Deste başlığı
          <input
            id="deck-title-input"
            name="deck_title"
            type="text"
            autoComplete="off"
            className="text-input"
            placeholder="9. Sınıf Hücre ve Organeller…"
            value={titleInput}
            onChange={(e) => onTitleChange(e.target.value)}
          />
        </label>

        <label className="field-label" htmlFor="source-textarea">
          Not metni ({sourceName || 'elle giriş'})
          <textarea
            id="source-textarea"
            name="source_text"
            className="textarea-control"
            placeholder="Ders notunuzu buraya yapıştırın veya yukarıdan PDF / Markdown yükleyin…"
            value={sourceText}
            onChange={(e) => onSourceTextChange(e.target.value)}
          />
        </label>

        <div className="stats-row" aria-live="polite">
          <span>{charCount.toLocaleString('tr-TR')} karakter</span>
          <span>{wordCount.toLocaleString('tr-TR')} sözcük</span>
          <span>~{estPages} sayfa</span>
        </div>

        <div className="action-row">
          <button
            type="button"
            className="btn btn-primary"
            disabled={isBusy || sourceText.trim().length < 20}
            onClick={onGenerateOffline}
          >
            Çevrimdışı üret
          </button>
          <button
            type="button"
            className="btn btn-icon-lead"
            disabled={isBusy || sourceText.trim().length < 20}
            onClick={onGenerateWithAi}
          >
            <SparkIcon size={14} />
            <span>{aiBusyMessage ? 'Üretiliyor…' : 'AI ile üret'}</span>
          </button>
        </div>

        {aiBusyMessage && (
          <div className="notice-banner" role="status" aria-live="polite">
            <span>{aiBusyMessage}</span>
          </div>
        )}
      </div>

      <div className="stack-sm">
        <div className="section-head">
          <h2 className="panel-heading">Kayıtlı desteler ({decks.length})</h2>
        </div>

        {decks.length === 0 ? (
          <p className="dropzone-hint">Henüz kayıtlı deste yok. Bir örnek seçin veya metin yapıştırın.</p>
        ) : (
          <ul className="deck-list">
            {decks.map((deck) => {
              const isActive = deck.id === activeDeckId;
              const isConfirming = confirmDeleteId === deck.id;

              return (
                <li key={deck.id} className={`deck-item ${isActive ? 'deck-item-active' : ''}`}>
                  <button
                    type="button"
                    className="deck-select-btn"
                    aria-current={isActive ? 'true' : undefined}
                    onClick={() => onSelectDeck(deck.id)}
                  >
                    <span className="deck-item-title">{deck.title}</span>
                    <span className="deck-item-meta">
                      {deck.cards.length} kart, {deck.questions.length} soru
                    </span>
                  </button>

                  {isConfirming ? (
                    <div className="inline-row" style={{ padding: '0 0.4rem' }}>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => {
                          onDeleteDeck(deck.id);
                          setConfirmDeleteId(null);
                        }}
                      >
                        Sil
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => setConfirmDeleteId(null)}
                      >
                        Vazgeç
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="deck-delete-btn"
                      aria-label={`${deck.title} destesini sil`}
                      onClick={() => setConfirmDeleteId(deck.id)}
                    >
                      <TrashIcon size={14} />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </aside>
  );
};
