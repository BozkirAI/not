import React, { useEffect, useRef, useState } from 'react';
import {
  exportAnkiTsv,
  exportBackupJson,
  exportDeckMarkdown,
  parseBackupJson,
  slugifyFilename,
  triggerTextDownload,
  type ImportStrategy,
} from '../lib/exporters';
import type { StudyDeck } from '../types/study';
import { CloseIcon, DownloadIcon, PrinterIcon } from './Icons';

interface ExportModalProps {
  decks: StudyDeck[];
  activeDeck: StudyDeck | null;
  onImportDecks: (imported: StudyDeck[], strategy: ImportStrategy) => void;
  onOpenWorksheet: () => void;
  onClose: () => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  decks,
  activeDeck,
  onImportDecks,
  onOpenWorksheet,
  onClose,
}) => {
  const [strategy, setStrategy] = useState<ImportStrategy>('merge');
  const [statusMessage, setStatusMessage] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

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

  const handleDownloadBackup = () => {
    const json = exportBackupJson(decks);
    const stamp = new Date().toISOString().slice(0, 10);
    triggerTextDownload(`bozkiredu-not-yedek-${stamp}.json`, json, 'application/json;charset=utf-8');
    setStatusMessage({ kind: 'ok', text: `${decks.length} deste JSON yedeği olarak indirildi.` });
  };

  const handleDownloadAnki = () => {
    if (!activeDeck) return;
    const tsv = exportAnkiTsv(activeDeck);
    triggerTextDownload(
      `${slugifyFilename(activeDeck.title)}-anki.tsv`,
      tsv,
      'text/tab-separated-values;charset=utf-8'
    );
    setStatusMessage({
      kind: 'ok',
      text: `${activeDeck.cards.length} kart Anki uyumlu TSV dosyası olarak indirildi.`,
    });
  };

  const handleDownloadMd = () => {
    if (!activeDeck) return;
    const md = exportDeckMarkdown(activeDeck);
    triggerTextDownload(
      `${slugifyFilename(activeDeck.title)}.md`,
      md,
      'text/markdown;charset=utf-8'
    );
    setStatusMessage({ kind: 'ok', text: 'Ders özeti Markdown (.md) olarak indirildi.' });
  };

  const handleFileImport = async (file: File) => {
    setStatusMessage(null);
    try {
      const content = await file.text();
      const imported = parseBackupJson(content);
      onImportDecks(imported, strategy);
      setStatusMessage({
        kind: 'ok',
        text:
          strategy === 'overwrite'
            ? `${imported.length} deste mevcut verilerin üzerine yazılarak yüklendi.`
            : `${imported.length} deste mevcut destelerinizle birleştirildi.`,
      });
    } catch (err) {
      setStatusMessage({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Yedek dosyası okunamadı.',
      });
    }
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
        aria-labelledby="export-modal-title"
      >
        <div className="modal-header">
          <h2 id="export-modal-title" className="modal-title">
            Dışa aktarma ve yedekleme
          </h2>
          <button
            ref={closeBtnRef}
            type="button"
            className="btn btn-sm"
            aria-label="Yedekleme penceresini kapat"
            onClick={onClose}
          >
            <CloseIcon size={15} />
          </button>
        </div>

        <div className="stack-sm">
          <h3 className="panel-heading">Dışa aktar</h3>
          <div className="inline-row">
            <button
              type="button"
              className="btn btn-primary btn-icon-lead"
              onClick={handleDownloadBackup}
              disabled={decks.length === 0}
            >
              <DownloadIcon size={14} />
              <span>BozkırEdu Not yedeği (.json)</span>
            </button>
            <button
              type="button"
              className="btn btn-icon-lead"
              onClick={handleDownloadAnki}
              disabled={!activeDeck || activeDeck.cards.length === 0}
            >
              <DownloadIcon size={14} />
              <span>Anki kartları (.tsv)</span>
            </button>
            <button
              type="button"
              className="btn btn-icon-lead"
              onClick={handleDownloadMd}
              disabled={!activeDeck}
            >
              <DownloadIcon size={14} />
              <span>Ders özeti (.md)</span>
            </button>
            <button
              type="button"
              className="btn btn-icon-lead"
              onClick={() => {
                onClose();
                onOpenWorksheet();
              }}
              disabled={!activeDeck}
            >
              <PrinterIcon size={14} />
              <span>A4 Çalışma Kâğıdı</span>
            </button>
          </div>
          <p className="dropzone-hint">
            Anki (.tsv) dosyası sekme ayırıcı ve etiket sütunu başlıklarıyla hazır iner; Anki içe aktarma
            ekranında doğrudan seçebilirsiniz.
          </p>
        </div>

        <div className="stack-sm" style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '1rem' }}>
          <h3 className="panel-heading">JSON yedeği içe aktar</h3>
          <fieldset style={{ border: 0, padding: 0, margin: 0 }} className="stack-sm">
            <legend className="sr-only">İçe aktarma yöntemi</legend>
            <label className="inline-row" style={{ fontSize: '0.88rem', cursor: 'pointer', minHeight: '36px' }}>
              <input
                type="radio"
                name="import-strategy"
                value="merge"
                checked={strategy === 'merge'}
                onChange={() => setStrategy('merge')}
              />
              <span>Birleştir (mevcut desteler korunur, aynı kimlikte yeni olan güncellenir)</span>
            </label>
            <label className="inline-row" style={{ fontSize: '0.88rem', cursor: 'pointer', minHeight: '36px' }}>
              <input
                type="radio"
                name="import-strategy"
                value="overwrite"
                checked={strategy === 'overwrite'}
                onChange={() => setStrategy('overwrite')}
              />
              <span>Üzerine yaz (cihazdaki tüm desteler silinip yedektekiler yüklenir)</span>
            </label>
          </fieldset>

          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleFileImport(file);
              e.target.value = '';
            }}
          />
          <div>
            <button type="button" className="btn" onClick={() => fileRef.current?.click()}>
              JSON yedek dosyası seç
            </button>
          </div>
        </div>

        {statusMessage && (
          <div
            className={`notice-banner ${statusMessage.kind === 'ok' ? 'notice-ok' : 'notice-err'}`}
            role="status"
            aria-live="polite"
            style={{ marginBottom: 0 }}
          >
            <span>{statusMessage.text}</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default ExportModal;
