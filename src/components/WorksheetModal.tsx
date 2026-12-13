import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  buildWorksheetModel,
  DEFAULT_WORKSHEET_OPTIONS,
  type WorksheetOptions,
} from '../lib/worksheet';
import type { StudyDeck } from '../types/study';
import { CloseIcon, PrinterIcon } from './Icons';

interface WorksheetModalProps {
  deck: StudyDeck;
  onClose: () => void;
}

export const WorksheetModal: React.FC<WorksheetModalProps> = ({ deck, onClose }) => {
  const [options, setOptions] = useState<WorksheetOptions>(DEFAULT_WORKSHEET_OPTIONS);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  const model = useMemo(() => buildWorksheetModel(deck, options), [deck, options]);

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
          'button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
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

  const toggleOption = (key: keyof Pick<
    WorksheetOptions,
    'includeSummary' | 'includeCloze' | 'includeQuiz' | 'includeAnswerKey' | 'includeStudentHeader'
  >) => {
    setOptions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const hasContent =
    model.sections.length > 0 || model.clozeItems.length > 0 || model.quizItems.length > 0;

  const sheetBody = (
    <div className="a4-sheet">
      <header className="a4-header">
        <div>
          <span className="a4-brand" translate="no">
            BozkırEdu Not · A4 Çalışma Kâğıdı
          </span>
          <h1 className="a4-title">{model.title}</h1>
          <p className="a4-meta">
            Kaynak: {model.sourceName} · {model.dateLabel}
          </p>
        </div>
      </header>

      {options.includeStudentHeader && (
        <div className="a4-student-grid">
          <div className="a4-student-field">Ad Soyad: ___________________________</div>
          <div className="a4-student-field">Sınıf / No: __________________</div>
          <div className="a4-student-field">Puan: ________</div>
        </div>
      )}

      {options.includeSummary && model.sections.length > 0 && (
        <section className="a4-section">
          <h2 className="a4-section-title">1. Konu Özeti ve Anahtar Kavramlar</h2>
          {model.keyConcepts.length > 0 && (
            <p className="a4-concepts">
              <strong>Anahtar kavramlar:</strong> {model.keyConcepts.join(', ')}
            </p>
          )}
          {model.sections.map((sec) => (
            <div key={sec.id} className="a4-subsection">
              <h3 className="a4-subsection-title">{sec.heading}</h3>
              <ul className="a4-bullets">
                {sec.bullets.map((bullet, idx) => (
                  <li key={`${sec.id}-${idx}`}>{bullet}</li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      )}

      {options.includeCloze && model.clozeItems.length > 0 && (
        <section className="a4-section">
          <h2 className="a4-section-title">2. Boşluk Doldurma ve Kavram Soruları</h2>
          <ol className="a4-question-list">
            {model.clozeItems.map((item) => (
              <li key={item.number} className="a4-question-item">
                <p className="a4-q-text">{item.prompt}</p>
                <div className="a4-answer-line" aria-hidden="true" />
              </li>
            ))}
          </ol>
        </section>
      )}

      {options.includeQuiz && model.quizItems.length > 0 && (
        <section className="a4-section">
          <h2 className="a4-section-title">3. Çoktan Seçmeli Değerlendirme Testi</h2>
          <ol className="a4-question-list">
            {model.quizItems.map((item) => (
              <li key={item.number} className="a4-question-item">
                <p className="a4-q-text">{item.question}</p>
                <ul className="a4-options-grid">
                  {item.options.map((opt) => (
                    <li key={opt.letter}>
                      <strong>{opt.letter})</strong> {opt.text}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </section>
      )}

      {options.includeAnswerKey && (model.clozeItems.length > 0 || model.quizItems.length > 0) && (
        <section className="a4-section a4-answer-key">
          <h2 className="a4-section-title">Cevap Anahtarı</h2>

          {model.clozeItems.length > 0 && (
            <div className="a4-subsection">
              <h3 className="a4-subsection-title">Kavram ve Boşluk Doldurma Yanıtları</h3>
              <ol className="a4-key-list">
                {model.clozeItems.map((item) => (
                  <li key={item.number}>{item.answer}</li>
                ))}
              </ol>
            </div>
          )}

          {model.quizItems.length > 0 && (
            <div className="a4-subsection">
              <h3 className="a4-subsection-title">Çoktan Seçmeli Test Yanıtları</h3>
              <div className="a4-quiz-key-grid">
                {model.quizItems.map((item) => (
                  <div key={item.number} className="a4-quiz-key-item">
                    <strong>
                      {item.number}. {item.correctLetter}
                    </strong>{' '}
                    <span>{item.explanation}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      <footer className="a4-footer">
        <span translate="no">not.bozkiredu.org · BozkırEdu Not</span>
        <span>Ücretsiz, reklamsız ve çevrimdışı çalışma kâğıdı</span>
      </footer>
    </div>
  );

  return (
    <>
      <div
        className="modal-backdrop"
        role="presentation"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div
          ref={panelRef}
          className="modal-panel modal-panel-wide"
          role="dialog"
          aria-modal="true"
          aria-labelledby="worksheet-modal-title"
        >
          <div className="modal-header">
            <h2 id="worksheet-modal-title" className="modal-title">
              Cevap anahtarlı A4 çalışma kâğıdı
            </h2>
            <button
              ref={closeBtnRef}
              type="button"
              className="btn btn-sm"
              aria-label="Çalışma kâğıdı penceresini kapat"
              onClick={onClose}
            >
              <CloseIcon size={15} />
            </button>
          </div>

          <div className="worksheet-controls" role="group" aria-label="Çalışma kâğıdı bölümleri">
            <label className="worksheet-check">
              <input
                type="checkbox"
                checked={options.includeStudentHeader}
                onChange={() => toggleOption('includeStudentHeader')}
              />
              <span>Öğrenci bilgi satırı</span>
            </label>
            <label className="worksheet-check">
              <input
                type="checkbox"
                checked={options.includeSummary}
                onChange={() => toggleOption('includeSummary')}
              />
              <span>Konu özeti</span>
            </label>
            <label className="worksheet-check">
              <input
                type="checkbox"
                checked={options.includeCloze}
                onChange={() => toggleOption('includeCloze')}
              />
              <span>Boşluk doldurma ({deck.cards.length})</span>
            </label>
            <label className="worksheet-check">
              <input
                type="checkbox"
                checked={options.includeQuiz}
                onChange={() => toggleOption('includeQuiz')}
              />
              <span>Çoktan seçmeli ({deck.questions.length})</span>
            </label>
            <label className="worksheet-check">
              <input
                type="checkbox"
                checked={options.includeAnswerKey}
                onChange={() => toggleOption('includeAnswerKey')}
              />
              <span>Ayrı sayfada cevap anahtarı</span>
            </label>
          </div>

          <div className="inline-row">
            <button
              type="button"
              className="btn btn-primary btn-icon-lead"
              disabled={!hasContent}
              onClick={() => window.print()}
            >
              <PrinterIcon size={15} />
              <span>A4 Yazdır / PDF Kaydet</span>
            </button>
            <span className="dropzone-hint">
              Yazdırma penceresinde &quot;PDF olarak kaydet&quot; seçerek temiz A4 çıktı alabilirsiniz.
            </span>
          </div>

          <div className="worksheet-preview-frame" aria-label="A4 sayfa önizlemesi">
            {hasContent ? (
              sheetBody
            ) : (
              <div className="empty-box">
                <p>Yazdırmak için yukarıdan en az bir bölüm seçin.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {typeof document !== 'undefined' &&
        createPortal(
          <div className="print-sheet-root" aria-hidden="true">
            {sheetBody}
          </div>,
          document.body
        )}
    </>
  );
};

export default WorksheetModal;
